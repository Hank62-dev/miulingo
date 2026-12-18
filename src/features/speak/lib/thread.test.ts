import { describe, expect, it } from "vitest";
import { averageScore, forSaving, linesOf, MAX_ITEMS, openLines, readItems, ThreadInput, type ThreadItem } from "./thread";

const fb = (score: number) => ({ score, corrections: [], better: "", tip_vi: "" });
const msg = (id: string, role: "ai" | "user", score?: number): ThreadItem => ({ kind: "msg", id, at: 1, role, en: id, ...(score === undefined ? {} : { feedback: fb(score) }) });
const items: ThreadItem[] = [
  msg("a", "ai"),
  msg("b", "user", 50),
  { kind: "done", id: "d", at: 2, score: 50 },
  { kind: "call", id: "c", at: 3, secs: 60, score: 90, turns: [{ role: "user", en: "in call", feedback: fb(90) }] },
  msg("e", "user", 80),
];

describe("thread", () => {
  it("reads what was said across messages and calls", () => {
    expect(linesOf(items).map((l) => l.en)).toEqual(["a", "b", "in call", "e"]);
  });
  it("sums up only chat lines since the last summary", () => {
    expect(openLines(items).map((l) => l.id)).toEqual(["e"]);
    expect(averageScore(openLines(items))).toBe(80);
    expect(averageScore([])).toBeNull();
  });
  it("saves within the limits and without on-screen flags", () => {
    const long = Array.from({ length: MAX_ITEMS + 5 }, (_, i): ThreadItem => ({ kind: "msg", id: String(i), at: i, role: "user", en: "x".repeat(900), checking: true }));
    const saved = forSaving(long);
    expect(saved[0]).not.toHaveProperty("checking");
    expect(ThreadInput.safeParse({ scenarioId: "cafe", items: saved, missionDone: [] }).success).toBe(true);
  });
  it("drops stored items it cannot read", () => {
    expect(readItems([items[0], { kind: "msg" }, 3])).toHaveLength(1);
    expect(readItems(null)).toEqual([]);
  });
});
