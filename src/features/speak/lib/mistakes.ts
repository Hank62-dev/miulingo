import { acceptedAnswers, loose } from "./answers";

export type Mistake = {
  id: string;
  scenario_title: string | null;
  said: string | null;
  wrong: string;
  right_text: string;
  explain_vi: string | null;
  practised: number;
  mastered: boolean;
  next_review_at: string;
  created_at: string;
};

export const MISTAKE_COLUMNS = "id, scenario_title, said, wrong, right_text, explain_vi, practised, mastered, next_review_at, created_at" as const;

/** The learner's sentence split around the wrong part, so it can be underlined. */
export function splitSaid(m: Pick<Mistake, "said" | "wrong">) {
  const said = m.said ?? "";
  const at = said.toLowerCase().indexOf(m.wrong.toLowerCase());
  if (at < 0) return null;
  return { before: said.slice(0, at), part: said.slice(at, at + m.wrong.length), after: said.slice(at + m.wrong.length) };
}

/** The learner's sentence with the first accepted fix in place, for reading aloud. */
export function fixedSentence(m: Pick<Mistake, "said" | "wrong" | "right_text">) {
  const s = splitSaid(m);
  const r = acceptedAnswers(m.right_text)[0] ?? m.right_text;
  return s ? `${s.before}${r}${s.after}` : r;
}

const MAX_SAY_WORDS = 16;
const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Something short to say aloud with the fix in it: the learner's corrected sentence, else the fix itself. Null if that is a single word. */
export function sayablePart(m: Pick<Mistake, "said" | "wrong" | "right_text">): string | null {
  const s = splitSaid(m);
  const fix = acceptedAnswers(m.right_text)[0] ?? m.right_text;
  const before = s?.before.split(/(?<=[.!?])\s+/).at(-1) ?? "";
  const after = s?.after.split(/(?<=[.!?])\s+/)[0] ?? "";
  const sentence = `${before}${fix}${after}`.trim();
  return [sentence, fix.trim()].find((t) => wordCount(t) > 1 && wordCount(t) <= MAX_SAY_WORDS) ?? null;
}

/** Whether the typed fix is right: on its own, or put back into the learner's sentence. */
export function isFixed(m: Pick<Mistake, "said" | "wrong" | "right_text">, typed: string) {
  const s = splitSaid(m);
  return acceptedAnswers(m.right_text)
    .flatMap((r) => (s ? [r, `${s.before}${r}${s.after}`] : [r]))
    .map(loose)
    .includes(loose(typed));
}

/** Right this many times, with days in between, and a mistake counts as learned. */
export const MISTAKE_GOAL = 3;
/** Days until the next try after the first and second right answer. */
const GAPS = [1, 4];
const RETRY_MINUTES = 10;

export type MistakeState = { practised: number; nextReviewAt: Date };

/**
 * The next state of a mistake after one try. A right answer only counts once the mistake is due:
 * fixing the same sentence twice in a minute shows short-term memory, not learning.
 */
export function scheduleMistake(state: MistakeState, correct: boolean, now = new Date()): MistakeState & { mastered: boolean; counted: boolean } {
  if (!correct) return { practised: 0, nextReviewAt: new Date(now.getTime() + RETRY_MINUTES * 60_000), mastered: false, counted: true };
  if (state.nextReviewAt > now) return { ...state, mastered: state.practised >= MISTAKE_GOAL, counted: false };
  const practised = state.practised + 1;
  return {
    practised,
    nextReviewAt: new Date(now.getTime() + (GAPS[practised - 1] ?? GAPS[GAPS.length - 1]) * 86_400_000),
    mastered: practised >= MISTAKE_GOAL,
    counted: true,
  };
}
