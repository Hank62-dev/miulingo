import { describe, expect, it } from "vitest";
import { extraWords, interleave, lineWords } from "./items";

describe("interleave", () => {
  it("spreads the kinds and keeps the order inside each kind", () => {
    const of = (kind: string, count: number) => Array.from({ length: count }, (_, n) => ({ kind, n }));
    const out = interleave([...of("word", 6), ...of("say", 2), ...of("listen", 2)]);
    expect(out).toHaveLength(10);
    expect(out.filter((i) => i.kind === "word").map((i) => i.n)).toEqual([0, 1, 2, 3, 4, 5]);
    const says = out.flatMap((x, i) => (x.kind === "say" ? [i] : []));
    expect(says[1] - says[0]).toBeGreaterThan(3);
    expect(out[0].kind).toBe("word");
  });
  it("copes with one kind or none", () => {
    expect(interleave([{ kind: "a" }])).toHaveLength(1);
    expect(interleave([])).toEqual([]);
  });
});

describe("listening tiles", () => {
  it("drops punctuation but keeps contractions", () => {
    expect(lineWords("Oh no! I can't, really.")).toEqual(["Oh", "no", "I", "can't", "really"]);
  });
  it("never offers a word of the line itself as a wrong tile", () => {
    const extra = extraWords("I like green tea.", ["Green apples taste good", "I like it"], 5);
    expect(extra.sort()).toEqual(["apples", "good", "taste"]);
  });
});
