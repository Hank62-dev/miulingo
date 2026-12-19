import { describe, expect, it } from "vitest";
import { compareHeard, numberWords } from "./heard";

const missed = (line: string, ...heard: string[]) =>
  compareHeard(line, heard)
    .words.filter((w) => w.state === "miss")
    .map((w) => w.word);

describe("compareHeard", () => {
  it("passes a line said right, whatever the case and punctuation", () => {
    expect(missed("Could I have an iced coffee, please?", "could I have an iced coffee please")).toEqual([]);
  });
  it("shows the word that was left out or said differently", () => {
    expect(missed("She walks to school every day.", "she walk to school day")).toEqual(["walks", "every"]);
  });
  it("treats short and long forms as the same", () => {
    expect(missed("I'm sorry, I can't come.", "I am sorry I cannot come")).toEqual([]);
    expect(missed("I am going to call you.", "I'm gonna call you")).toEqual([]);
    expect(missed("You're late and it's raining.", "your late and its raining")).toEqual([]);
  });
  it("reads numbers, times and money", () => {
    expect(missed("It costs twenty-five dollars.", "it costs $25")).toEqual([]);
    expect(missed("Meet me at seven thirty.", "meet me at 7:30")).toEqual([]);
    expect(missed("I have 3 cats.", "I have three cats")).toEqual([]);
    expect(numberWords(2026)).toBe("twenty twenty six");
    expect(numberWords(2005)).toBe("two thousand five");
  });
  it("forgives words that sound the same", () => {
    expect(missed("They left their bags over there.", "they left there bags over their")).toEqual([]);
  });
  it("leaves a misheard name out of the count", () => {
    const r = compareHeard("Hello, my friend Hieu is here.", ["hello my friend hew is here"]);
    expect([r.correct, r.total]).toEqual([5, 5]);
  });
  it("keeps the best of several transcripts, and repeats do no harm", () => {
    expect(missed("I like tea.", "I like tree", "I like tea")).toEqual([]);
    expect(missed("I like tea.", "I like I like tea")).toEqual([]);
  });
  it("misses everything when nothing was heard", () => {
    expect(compareHeard("I like tea.", [])).toMatchObject({ correct: 0, total: 3 });
  });
});
