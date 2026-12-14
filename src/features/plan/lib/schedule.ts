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

  let d = 0;
  const left: WeekItem[] = [];
  for (const it of items) {
    // Move on to the next day once this one is full; a day always takes at least one item.
    while (d < days.length && load[d] > 0 && load[d] + it.minutes > minutes + 3 && perDay[d].some((t) => t.kind !== "review" && t.kind !== "weak")) d++;
    if (d >= days.length) {
      left.push(it);
      continue;
    }
    put(d, it);
  }
  for (const it of left) {
    const i = load.indexOf(Math.min(...load));
    put(i, it);
  }
  return perDay.flat();
}
