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

  it("opens with flashcards and rotates games in runs of 2 to 3", () => {
    for (let s = 1; s < 30; s++) {
      const segs = buildMix(words, seeded(s));
      expect(segs[0].kind).toBe("flashcard");
      const total = segs.reduce((n, g) => n + g.steps.length, 0);
      expect(total).toBeGreaterThanOrEqual(12);
      expect(total).toBeLessThanOrEqual(14);
      segs.forEach((g, i) => {
        if (i > 0) expect(g.kind).not.toBe(segs[i - 1].kind);
        if (g.kind === "speed-match") expect(g.steps).toHaveLength(1);
        else if (i < segs.length - 1) expect([2, 3]).toContain(g.steps.length);
      });
      expect(new Set(segs.map((g) => g.kind)).size).toBe(5);
    }
  });

  it("gives the listening game four different options including the answer", () => {
    const segs = buildMix(words, seeded(7));
    for (const g of segs)
      for (const st of g.steps)
        if (st.kind === "audio-sniper") {
          expect(st.options).toHaveLength(4);
          expect(new Set(st.options.map((o) => o.id)).size).toBe(4);
          expect(st.options.some((o) => o.id === st.word.id)).toBe(true);
        }
  });

  it("leaves out games a small deck can't feed", () => {
    const few = [word(1, false), word(2, false), word(3, false)];
    expect(mixKinds(few)).toEqual(["flashcard", "dictation"]);
    const segs = buildMix(few, seeded(3));
    expect(segs.every((g) => g.kind === "flashcard" || g.kind === "dictation")).toBe(true);
    expect(buildMix([], seeded(1))).toEqual([]);
  });
});
