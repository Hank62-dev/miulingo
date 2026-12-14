import { GAME_MODES } from "@/features/vocab/lib/vocab";
import type { TaskKind } from "./tasks";

/** One piece of the week's work, as the AI chose it, with its estimated length. */
export type WeekItem = {
  kind: Exclude<TaskKind, "review" | "weak">;
  ref: string;
  mode: string | null;
  title: string;
  note: string | null;
  minutes: number;
};

export type DraftTask = {
  day: string;
  week: number;
  position: number;
  kind: TaskKind;
  ref: string | null;
  mode: string | null;
  title: string;
  note: string | null;
  minutes: number;
};

export const REVIEW_MINUTES = 5;
export const WEAK_MINUTES = 5;

/**
 * Lays one week's items onto its study days, in the AI's order.
 *
 * Every day opens with a short SRS review once there are words to review (from the second study
 * day of the plan, or from the start if the learner already has words). Weak words get one slot a
 * week when the learner has any. The items then fill each day up to the daily minutes; whatever
 * is left goes to the lightest days, so nothing the AI picked is dropped.
 */
export function scheduleWeek(opts: {
  week: number;
  days: string[];
  minutes: number;
  items: WeekItem[];
  /** The learner already has words in SRS, so reviews start on day one. */
  hasWords: boolean;
  hasWeakWords: boolean;
  /** This is the first week of the plan. */
  first: boolean;
}): DraftTask[] {
  const { week, days, minutes, items } = opts;
  if (!days.length) return [];
  const perDay: DraftTask[][] = days.map(() => []);
  const load = days.map(() => 0);
  const put = (i: number, t: Omit<DraftTask, "day" | "week" | "position">) => {
    perDay[i].push({ ...t, day: days[i], week, position: perDay[i].length });
    load[i] += t.minutes;
  };

  days.forEach((_, i) => {
    const wordsYet = opts.hasWords || !opts.first || i > 0;
    if (wordsYet && minutes >= 15) put(i, { kind: "review", ref: null, mode: null, title: "Ôn từ đến hạn", note: null, minutes: REVIEW_MINUTES });
  });
  // Weak words midweek, on the day with the most room.
  if (opts.hasWeakWords && minutes >= 15) {
    const mid = Math.min(Math.floor(days.length / 2), days.length - 1);
    put(mid, { kind: "weak", ref: null, mode: "flashcard", title: "Luyện lại từ yếu", note: null, minutes: WEAK_MINUTES });
  }

  // Spread the items evenly over the week, in order: each day takes about its share.
  const total = items.reduce((sum, it) => sum + it.minutes, 0);
  const share = total / days.length;
  const own = days.map(() => 0);
  let d = 0;
  const left: WeekItem[] = [];
  for (const it of items) {
    // Move on once this day has its share (or is full); a day always takes at least one item.
    while (d < days.length && own[d] > 0 && (own[d] + it.minutes / 2 > share || load[d] + it.minutes > minutes + 3)) d++;
    if (d >= days.length) {
      left.push(it);
      continue;
    }
    put(d, it);
    own[d] += it.minutes;
  }
  for (const it of left) {
    const i = load.indexOf(Math.min(...load));
    put(i, it);
  }
  return perDay.flat();
}

/** Games that practise a deck after its flashcards, in the order they are offered. */
const PRACTICE = ["speed-match", "audio-sniper", "cloze", "dictation"] as const;

/**
 * When the AI picks less than the week has room for, adds practice rounds of the decks studied
 * that week (a different game each time), so every day has enough to do. Never goes past the
 * budget, never repeats a deck's game within the week.
 */
export function topUpWeek(items: WeekItem[], budget: number, deckTitle: (ref: string) => string): WeekItem[] {
  const out = [...items];
  let total = out.reduce((sum, it) => sum + it.minutes, 0);
  const decks = [...new Map(items.filter((it) => it.kind === "deck").map((it) => [it.ref, it.minutes])).entries()];
  const used = new Set(items.filter((it) => it.kind === "deck").map((it) => `${it.ref}:${it.mode}`));
  for (const mode of PRACTICE) {
    for (const [ref, mins] of decks) {
      if (total >= budget * 0.85) return out;
      if (used.has(`${ref}:${mode}`) || total + mins > budget * 1.1) continue;
      used.add(`${ref}:${mode}`);
      const label = GAME_MODES.find((m) => m.id === mode)?.title ?? mode;
      out.push({ kind: "deck", ref, mode, title: `${deckTitle(ref)} · ${label}`, note: "Luyện lại từ đã học trong tuần", minutes: mins });
      total += mins;
    }
  }
  return out;
}

/**
 * Fits extra items (content written for this plan and approved later) into the next few study
 * days, each on the lightest day. Items of the same `group` (a deck's flashcards, then its
 * practice game) land on later days than the one before, when the plan has room.
 */
export function placeExtras(opts: {
  tasks: { day: string; position: number; minutes: number; done_at: string | null }[];
  upcoming: string[];
  weekOf: (day: string) => number;
  items: (WeekItem & { group: string })[];
  /** How many upcoming study days to spread over. */
  span?: number;
}): DraftTask[] {
  const targets = opts.upcoming.slice(0, opts.span ?? 5);
  if (!targets.length) return [];
  const load = new Map(targets.map((d) => [d, 0]));
  const next = new Map(targets.map((d) => [d, 0]));
  for (const t of opts.tasks) {
    if (!load.has(t.day)) continue;
    load.set(t.day, load.get(t.day)! + (t.done_at ? 0 : t.minutes));
    next.set(t.day, Math.max(next.get(t.day)!, t.position + 1));
  }
  const after = new Map<string, number>();
  const out: DraftTask[] = [];
  for (const { group, ...it } of opts.items) {
    const from = Math.min((after.get(group) ?? -1) + 1, targets.length - 1);
    const pool = targets.slice(from);
    const day = pool.reduce((best, d) => (load.get(d)! < load.get(best)! ? d : best), pool[0]);
    out.push({ ...it, day, week: opts.weekOf(day), position: next.get(day)! });
    load.set(day, load.get(day)! + it.minutes);
    next.set(day, next.get(day)! + 1);
    after.set(group, targets.indexOf(day));
  }
  return out;
}
