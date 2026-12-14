import { describe, expect, it } from "vitest";
import { CEFR, nextLevel, overallLevel, appLevel, pickQuestion, scoreAnswers, shuffledOptions, skillLevel, SKILLS, PER_SKILL } from "./placement";
import { PLACEMENT_BANK } from "./placement-bank";

describe("placement bank", () => {
  it("has four questions per level for every part, with unique ids and options", () => {
    for (const skill of SKILLS) for (const level of CEFR) expect(PLACEMENT_BANK.filter((q) => q.skill === skill && q.level === level)).toHaveLength(4);
    expect(new Set(PLACEMENT_BANK.map((q) => q.id)).size).toBe(PLACEMENT_BANK.length);
    for (const q of PLACEMENT_BANK) expect(new Set(q.options).size).toBe(4);
    for (const q of PLACEMENT_BANK.filter((x) => x.skill === "listening")) expect(q.audio).toBeTruthy();
    for (const q of PLACEMENT_BANK.filter((x) => x.skill === "vocab")) expect(q.prompt.includes(q.word!)).toBe(true);
  });
});

describe("staircase", () => {
  it("moves one level and stays within A1–C1", () => {
    expect(nextLevel("A2", true)).toBe("B1");
    expect(nextLevel("A2", false)).toBe("A1");
    expect(nextLevel("A1", false)).toBe("A1");
    expect(nextLevel("C1", true)).toBe("C1");
  });

  it("falls back to the nearest level, lower first, when a level runs out", () => {
    const used = new Set(PLACEMENT_BANK.filter((q) => q.skill === "grammar" && q.level === "B1").map((q) => q.id));
    expect(pickQuestion(PLACEMENT_BANK, "grammar", "B1", used)?.level).toBe("A2");
  });
});

describe("skillLevel", () => {
  it("is the highest level answered right more often than wrong", () => {
    expect(skillLevel([
      { level: "A2", right: true },
      { level: "B1", right: true },
      { level: "B2", right: false },
      { level: "B1", right: true },
      { level: "B2", right: false },
      { level: "B1", right: false },
    ])).toBe("B1");
  });

  it("drops one level when every level is a tie, and is A1 with nothing right", () => {
    expect(skillLevel([{ level: "B1", right: true }, { level: "B2", right: false }, { level: "B1", right: false }])).toBe("A2");
    expect(skillLevel([{ level: "A2", right: false }, { level: "A1", right: false }])).toBe("A1");
  });
});

describe("overall and app level", () => {
  it("rounds the mean down", () => {
    expect(overallLevel(["B1", "B1", "A2"])).toBe("A2");
    expect(overallLevel(["B1", "B2", "B1"])).toBe("B1");
    expect(overallLevel(["C1", "C1", "C1", "C1"])).toBe("C1");
  });

  it("maps onto the app's levels", () => {
    expect(appLevel("A2")).toBe("Beginner");
    expect(appLevel("B2")).toBe("Intermediate");
    expect(appLevel("C1")).toBe("Advanced");
  });
});

describe("scoreAnswers", () => {
  it("re-scores from ids, ignoring unknown, repeated and extra answers", () => {
    const grammar = PLACEMENT_BANK.filter((q) => q.skill === "grammar").slice(0, PER_SKILL + 2);
    const answers = [
      { id: "nope", choice: "x" },
      ...grammar.map((q) => ({ id: q.id, choice: q.options[0] })),
      { id: grammar[0].id, choice: "wrong" },
    ];
    const r = scoreAnswers(PLACEMENT_BANK, answers);
    expect(r.records.grammar).toHaveLength(PER_SKILL);
    expect(r.records.grammar.every((x) => x.right)).toBe(true);
    expect(r.records.vocab).toHaveLength(0);
    expect(r.levels.vocab).toBe("A1");
  });

  it("counts a skipped question as wrong", () => {
    const q = PLACEMENT_BANK[0];
    expect(scoreAnswers(PLACEMENT_BANK, [{ id: q.id, choice: null }]).records.vocab[0].right).toBe(false);
  });
});

describe("shuffledOptions", () => {
  it("keeps every option, is stable, and does not always lead with the answer", () => {
    const q = PLACEMENT_BANK[5];
    expect(shuffledOptions(q).sort()).toEqual([...q.options].sort());
    expect(shuffledOptions(q)).toEqual(shuffledOptions(q));
    const leads = PLACEMENT_BANK.filter((x) => shuffledOptions(x)[0] === x.options[0]).length;
    expect(leads).toBeLessThan(PLACEMENT_BANK.length / 2);
  });
});
