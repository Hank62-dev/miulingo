import { findWordInSentence, type Vocab } from "./vocab";

/** The five games the mixed mode draws from. */
export type MixKind = "flashcard" | "speed-match" | "audio-sniper" | "cloze" | "dictation";

export type MixStep =
  | { kind: "flashcard"; word: Vocab }
  | { kind: "audio-sniper"; word: Vocab; options: Vocab[] }
  | { kind: "cloze"; word: Vocab; answer: string; before: string; after: string }
  | { kind: "dictation"; word: Vocab }
  | { kind: "speed-match"; pairs: Vocab[] };

/** About this many questions in one session. */
export const MIX_QUESTIONS = 12;
const MATCH_PAIRS = 4;
/** A matching board takes as long as several questions, so a session has few of them. */
const MAX_BOARDS = 2;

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
 * Which game each question is: every game at least once, the rest drawn at random, in an order nobody
 * can guess. The same game never comes twice in a row, which is what keeps it feeling mixed.
 */
export function mixOrder(kinds: MixKind[], questions: number, random: () => number): MixKind[] {
  const left = new Map(kinds.map((k) => [k, 1]));
  const cap = (k: MixKind) => (k === "speed-match" ? MAX_BOARDS : Math.min(Math.ceil(questions / 2), Math.ceil(questions / kinds.length) + 1));
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)];
  for (let n = kinds.length; n < questions; n++) {
    const k = pick(kinds.filter((x) => left.get(x)! < cap(x)));
    left.set(k, left.get(k)! + 1);
  }
  const order: MixKind[] = [];
  for (let n = Math.max(questions, kinds.length); n > 0; n--) {
    const open = kinds.filter((k) => left.get(k)! > 0 && k !== order.at(-1));
    // A game that fills over half of what is left has to go now, or it would end up next to itself.
    const k = open.find((x) => left.get(x)! * 2 > n) ?? pick(open.flatMap((x) => Array<MixKind>(left.get(x)!).fill(x)));
    order.push(k);
    left.set(k, left.get(k)! - 1);
  }
  return order;
}

/**
 * Plans a mixed session: each question comes from a random game. A matching board counts as one question.
 * Words go round in a shuffled cycle, so each word turns up in several games.
 */
export function buildMix(words: Vocab[], random: () => number = Math.random, questions = MIX_QUESTIONS): MixStep[] {
  if (!words.length) return [];
  let pool: Vocab[] = [];
  let last: string | undefined;
  const nextWord = (ok: (w: Vocab) => boolean = () => true) => {
    if (!pool.some(ok)) pool.push(...shuffled(words.filter((w) => !pool.includes(w)), random));
    const fits = pool.filter(ok);
    const word = fits.find((w) => w.id !== last) ?? fits[0];
    pool = pool.filter((w) => w !== word);
    last = word.id;
    return word;
  };

  return mixOrder(mixKinds(words), questions, random).map((kind): MixStep => {
    if (kind === "speed-match") {
      const pairs = shuffled(words, random).slice(0, MATCH_PAIRS);
      pool = pool.filter((w) => !pairs.includes(w));
      return { kind, pairs };
    }
    if (kind === "cloze") {
      const word = nextWord((w) => Boolean(findWordInSentence(w.word, w.example_en ?? "")));
      const sentence = word.example_en ?? "";
      const answer = findWordInSentence(word.word, sentence)!;
      const at = sentence.indexOf(answer);
      return { kind, word, answer, before: sentence.slice(0, at), after: sentence.slice(at + answer.length) };
    }
    const word = nextWord();
    if (kind !== "audio-sniper") return { kind, word };
    const others = shuffled(words.filter((w) => w.id !== word.id), random).slice(0, 3);
    return { kind, word, options: shuffled([word, ...others], random) };
  });
}
