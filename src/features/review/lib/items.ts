import type { ReviewCard } from "@/features/vocab/lib/vocab";
import { sayablePart, type Mistake } from "@/features/speak/lib/mistakes";

/** A line from a video, for hearing or saying. */
export type PracticeLine = { en: string; vi?: string; from: string };

/** One step of a session. Everything the learner meets in the app can come back as one of these. */
export type ReviewItem =
  | { kind: "word"; id: string; card: ReviewCard }
  | { kind: "note"; id: string; card: ReviewCard; source: string | null }
  | { kind: "mistake"; id: string; mistake: Mistake }
  | { kind: "listen"; id: string; line: PracticeLine; extra: string[] }
  | { kind: "say"; id: string; line: PracticeLine };

export type ItemKind = ReviewItem["kind"];

/** Mistakes practised right after a talk. More than this feels like a telling-off. */
export const AFTER_TALK = 3;

/** The short lesson after a talk: put each mistake right, then say it aloud. */
export function mistakeLesson(mistakes: Mistake[]): ReviewItem[] {
  return mistakes.slice(0, AFTER_TALK).flatMap((m): ReviewItem[] => {
    const en = sayablePart(m);
    const fix: ReviewItem = { kind: "mistake", id: m.id, mistake: m };
    return en ? [fix, { kind: "say", id: `say-${m.id}`, line: { en, from: m.scenario_title ?? "" } }] : [fix];
  });
}

/**
 * Spreads each kind evenly over the session, so it never turns into a block of one thing.
 * Items of one kind keep their order.
 */
export function interleave<T extends { kind: string }>(items: T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const i of items) groups.set(i.kind, [...(groups.get(i.kind) ?? []), i]);
  return [...groups.values()]
    .sort((a, b) => b.length - a.length)
    .flatMap((g, rank) => g.map((item, i) => ({ item, at: (i + 0.5) / g.length + rank / 1000 })))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.item);
}

const clean = (w: string) => w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9']+$/g, "");

/** The words of a line as tiles, without punctuation. */
export const lineWords = (line: string) => line.split(/\s+/).map(clean).filter(Boolean);

/** Words from other lines that are not in this one, to mix in as wrong tiles. */
export function extraWords(line: string, others: string[], count: number, random: () => number = Math.random): string[] {
  const own = new Set(lineWords(line).map((w) => w.toLowerCase()));
  const pool = [...new Set(others.flatMap(lineWords).map((w) => w.toLowerCase()))].filter((w) => w.length > 2 && !own.has(w));
  const out: string[] = [];
  while (out.length < count && pool.length) out.push(...pool.splice(Math.floor(random() * pool.length), 1));
  return out;
}
