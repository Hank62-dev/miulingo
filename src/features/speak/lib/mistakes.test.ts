import { describe, expect, it } from "vitest";
import { fixedSentence, isFixed, scheduleMistake } from "./mistakes";

const now = new Date("2026-12-19T10:00:00Z");
const due = new Date("2026-12-19T09:00:00Z");
const days = (d: Date) => (d.getTime() - now.getTime()) / 86_400_000;

describe("scheduleMistake", () => {
  it("is learned after three right answers with growing gaps", () => {
    const a = scheduleMistake({ practised: 0, nextReviewAt: due }, true, now);
    expect([a.practised, days(a.nextReviewAt), a.mastered]).toEqual([1, 1, false]);
    const b = scheduleMistake({ practised: 1, nextReviewAt: due }, true, now);
    expect([b.practised, days(b.nextReviewAt), b.mastered]).toEqual([2, 4, false]);
    expect(scheduleMistake({ practised: 2, nextReviewAt: due }, true, now).mastered).toBe(true);
  });
  it("does not count a right answer before it is due", () => {
    const later = new Date("2026-12-21T10:00:00Z");
    expect(scheduleMistake({ practised: 1, nextReviewAt: later }, true, now)).toMatchObject({ practised: 1, nextReviewAt: later, counted: false });
  });
  it("starts over after a wrong answer, due or not", () => {
    const later = new Date("2026-12-21T10:00:00Z");
    const r = scheduleMistake({ practised: 2, nextReviewAt: later }, false, now);
    expect(r.practised).toBe(0);
    expect(r.nextReviewAt.getTime() - now.getTime()).toBe(600_000);
  });
});

describe("fixing a mistake", () => {
  const m = { said: "Yesterday I go to school.", wrong: "go", right_text: "went" };
  it("accepts the fix alone or in the sentence", () => {
    expect(isFixed(m, "Went")).toBe(true);
    expect(isFixed(m, "yesterday i went to school")).toBe(true);
    expect(isFixed(m, "gone")).toBe(false);
    expect(fixedSentence(m)).toBe("Yesterday I went to school.");
  });
});
