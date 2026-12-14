import { findWordInSentence, type Vocab } from "./vocab";

/** The five games the mixed mode rotates through. */
export type MixKind = "flashcard" | "speed-match" | "audio-sniper" | "cloze" | "dictation";

export type MixStep =
  | { kind: "flashcard"; word: Vocab }
  | { kind: "audio-sniper"; word: Vocab; options: Vocab[] }
  | { kind: "cloze"; word: Vocab; answer: string; before: string; after: string }
  | { kind: "dictation"; word: Vocab }
  | { kind: "speed-match"; pairs: Vocab[] };

export type MixSegment = { kind: MixKind; steps: MixStep[] };

/** About this many questions in one session. */
export const MIX_QUESTIONS = 12;
const MATCH_PAIRS = 4;

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The games a deck can feed: matching and listening need four words, the cloze needs example sentences. */
export function mixKinds(words: Vocab[]): MixKind[] {
  const kinds: MixKind[] = ["flashcard", "dictation"];
  if (words.length >= 4) kinds.push("audio-sniper", "speed-match");
  if (words.filter((w) => findWordInSentence(w.word, w.example_en ?? "")).length >= 2) kinds.push("cloze");
  return kinds;
}

/**
 * Plans a mixed session: the flashcard opens (see the word first), then the other games take
 * turns, 2 to 3 questions each, never the same game twice in a row. A matching board counts as
 * one question. Words go round in a shuffled cycle, so each word turns up in several games.
 */
export function buildMix(words: Vocab[], random: () => number = Math.random, questions = MIX_QUESTIONS): MixSegment[] {
  if (!words.length) return [];
  const kinds = mixKinds(words);
  let pool: Vocab[] = [];
  const nextWord = (ok: (w: Vocab) => boolean = () => true) => {
    for (let tries = 0; tries < words.length * 2; tries++) {
      if (!pool.length) pool = shuffled(words, random);
      const w = pool.shift()!;
      if (ok(w)) return w;
      pool.push(w);
    }
    return null;
  };

  // The first round plays every game once, so a session always meets all of them.
  const order: MixKind[] = ["flashcard", ...shuffled(kinds.filter((k) => k !== "flashcard"), random)];
  let count = 0;
  const segments: MixSegment[] = [];
  let firstRound = order.length;
  while (count < questions || firstRound > 0) {
    if (!order.length) {
      const last = segments.at(-1)?.kind;
      let round = shuffled(kinds, random);
      if (round[0] === last && round.length > 1) round = [...round.slice(1), round[0]];
      order.push(...round);
    }
    const kind = order.shift()!;
    firstRound--;
    if (kind === segments.at(-1)?.kind) continue;
    const want = kind === "speed-match" ? 1 : Math.max(2 + Math.floor(random() * 2) - (firstRound > 0 ? 0 : Math.max(0, count + 3 - questions)), 2);
    const steps: MixStep[] = [];
    for (let i = 0; i < want; i++) {
      if (kind === "speed-match") {
        const pairs = shuffled(words, random).slice(0, MATCH_PAIRS);
        steps.push({ kind, pairs });
        pairs.forEach((p) => (pool = pool.filter((w) => w.id !== p.id)));
      } else if (kind === "cloze") {
        const word = nextWord((w) => Boolean(findWordInSentence(w.word, w.example_en ?? "")));
        if (!word) break;
        const sentence = word.example_en ?? "";
        const answer = findWordInSentence(word.word, sentence)!;
        const at = sentence.indexOf(answer);
        steps.push({ kind, word, answer, before: sentence.slice(0, at), after: sentence.slice(at + answer.length) });
      } else if (kind === "audio-sniper") {
        const word = nextWord()!;
        const others = shuffled(words.filter((w) => w.id !== word.id), random).slice(0, 3);
        steps.push({ kind, word, options: shuffled([word, ...others], random) });
      } else {
        steps.push({ kind, word: nextWord()! });
      }
    }
    if (!steps.length) continue;
    segments.push({ kind, steps });
    count += steps.length;
  }
  return segments;
}
