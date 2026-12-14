import { addDays, studyDays, type PlanTask } from "./tasks";

export type Move = { id: string; day: string; week: number; position: number; moved_from: string };

/** Week number (1-based) of a calendar day in a plan that starts on `start`. */
export function weekOf(start: string, day: string) {
  const ms = Date.parse(`${day}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`);
  return Math.floor(ms / 86_400_000 / 7) + 1;
}

/** The plan's study days from `today` to its end. */
export function upcomingDays(start: string, weeks: number, weekdays: number[], today: string) {
  return studyDays(start, weeks, weekdays).flat().filter((d) => d >= today);
}

/**
 * Moves what the learner missed onto the next study days so nothing stays overdue.
 *
 * Missed reviews and weak-word rounds are dropped: every day has its own. Other tasks keep their
 * order and each goes to the lightest of the next three study days, so a missed day doesn't pile
 * onto one. A task remembers the day it was first due.
 */
export function rollOver(opts: { tasks: PlanTask[]; today: string; upcoming: string[]; start: string; weeks: number }) {
  const { tasks, today, upcoming, start, weeks } = opts;
  const overdue = tasks.filter((t) => t.day < today && !t.done_at);
  const drops = overdue.filter((t) => t.kind === "review" || t.kind === "weak").map((t) => t.id);
  const moves: Move[] = [];
  const targets = upcoming.slice(0, 3);
  if (!targets.length) return { moves, drops };

  const load = new Map(targets.map((d) => [d, 0]));
  const next = new Map(targets.map((d) => [d, 0]));
  for (const t of tasks) {
    if (!load.has(t.day)) continue;
    load.set(t.day, load.get(t.day)! + (t.done_at ? 0 : t.minutes));
    next.set(t.day, Math.max(next.get(t.day)!, t.position + 1));
  }
  for (const t of overdue) {
    if (t.kind === "review" || t.kind === "weak") continue;
    const day = targets.reduce((best, d) => (load.get(d)! < load.get(best)! ? d : best), targets[0]);
    moves.push({ id: t.id, day, week: Math.min(weekOf(start, day), weeks), position: next.get(day)!, moved_from: t.moved_from ?? t.day });
    load.set(day, load.get(day)! + t.minutes);
    next.set(day, next.get(day)! + 1);
  }
  return { moves, drops };
}

/**
 * The first finished week that Miu hasn't looked back on yet: its last study day has come and
 * there is no review for it. Null when there is nothing to review.
 */
export function weekToReview(opts: { start: string; weeks: number; weekdays: number[]; today: string; reviewed: string[] }) {
  const days = studyDays(opts.start, opts.weeks, opts.weekdays);
  for (let n = 1; n <= opts.weeks; n++) {
    const last = days[n - 1].at(-1) ?? addDays(opts.start, n * 7 - 1);
    if (opts.today < last) return null;
    if (!opts.reviewed.includes(String(n))) return n;
  }
  return null;
}
