import { describe, expect, it } from "vitest";
import { buildMix, mixKinds } from "./mix";
import type { Vocab } from "./vocab";

const NAMES = ["apple", "bread", "chair", "dance", "eagle", "fruit", "grape", "house", "igloo", "juice"];
const word = (i: number, example = true): Vocab => ({
  id: `w${i}`,
  word: NAMES[i],
  phonetic: null,
  meaning_vi: `nghĩa ${i}`,
  part_of_speech: "noun",
  example_en: example ? `I like the ${NAMES[i]} a lot.` : null,
  example_vi: null,
  audio_url: null,
  image_url: null,
});

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

describe("buildMix", () => {
  const words = Array.from({ length: 10 }, (_, i) => word(i));

  it("mixes all five games, never the same one twice in a row", () => {
    const orders = new Set<string>();
    const openers = new Set<string>();
    for (let s = 1; s < 60; s++) {
      const kinds = buildMix(words, seeded(s * 7919)).map((q) => q.kind);
      expect(kinds).toHaveLength(12);
      expect(new Set(kinds).size).toBe(5);
      expect(kinds.filter((k) => k === "speed-match").length).toBeLessThanOrEqual(2);
      kinds.forEach((k, i) => expect(k).not.toBe(kinds[i - 1]));
      orders.add(kinds.join());
      openers.add(kinds[0]);
    }
    // No fixed pattern: every session differs, and any game can open it.
    expect(orders.size).toBeGreaterThan(55);
    expect(openers.size).toBe(5);
  });

  it("does not ask the same word twice running", () => {
    for (let s = 1; s < 40; s++) {
      const ids = buildMix(words, seeded(s * 7919)).map((q) => (q.kind === "speed-match" ? null : q.word.id));
      ids.forEach((id, i) => id && expect(id).not.toBe(ids[i - 1]));
    }
  });

  it("gives the listening game four different options including the answer", () => {
    for (const st of buildMix(words, seeded(7)))
      if (st.kind === "audio-sniper") {
        expect(st.options).toHaveLength(4);
        expect(new Set(st.options.map((o) => o.id)).size).toBe(4);
        expect(st.options.some((o) => o.id === st.word.id)).toBe(true);
      }
  });

  it("leaves out games a small deck can't feed", () => {
    const few = [word(1, false), word(2, false), word(3, false)];
    expect(mixKinds(few)).toEqual(["flashcard", "dictation"]);
    const steps = buildMix(few, seeded(3));
    expect(steps).toHaveLength(12);
    expect(steps.every((q) => q.kind === "flashcard" || q.kind === "dictation")).toBe(true);
    expect(buildMix([], seeded(1))).toEqual([]);
    expect(buildMix([word(1)], seeded(1))).toHaveLength(12);
  });
});
