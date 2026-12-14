import { describe, expect, it } from "vitest";
import { findWordInSentence } from "./vocab";
import decks from "../../../../supabase/seed/decks.json";

describe("findWordInSentence", () => {
  it.each([
    ["egg", "She boiled two eggs for breakfast.", "eggs"],
    ["carrot", "Rabbits love to eat carrots.", "carrots"],
    ["banana", "Bananas are a healthy snack.", "Bananas"],
    ["negotiate", "She negotiated a better contract.", "negotiated"],
    ["firefighter", "The firefighters saved the family.", "firefighters"],
    ["cat", "My cat sleeps on the sofa all day.", "cat"],
    ["map", "Can you show me on the map?", "map"],
  ])("%s in %s", (word, sentence, expected) => {
    expect(findWordInSentence(word, sentence)).toBe(expected);
  });

  it("returns null when the word is missing", () => {
    expect(findWordInSentence("snow", "It is sunny.")).toBeNull();
  });
});


describe("seed decks", () => {
  const words = (decks as { words: string[][] }[]).flatMap((d) => d.words);
  it.each(words.map((w) => [w[0], w[4]]))("example for %s contains the word", (word, sentence) => {
    expect(findWordInSentence(word, sentence)).not.toBeNull();
  });
});
