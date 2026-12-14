import "server-only";
import { cache } from "react";
import { createClient } from "@/shared/supabase/server";
import { todayVN } from "@/features/profile/lib/user-stats";
import { GAME_MODES } from "@/features/vocab/lib/vocab";
import { kindsForActivity, type PlanAnalysis, type PlanPrefs, type PlanTask } from "./tasks";
import { rollOver, upcomingDays, weekToReview } from "./rollover";

type Db = Awaited<ReturnType<typeof createClient>>;

export type Plan = {
  id: string;
  goal: string;
  prefs: PlanPrefs;
  analysis: PlanAnalysis;
  start_date: string;
  end_date: string;
  tasks: PlanTask[];
};

const TASK_COLUMNS = "id, day, week, position, kind, ref, mode, title, note, minutes, done_at, moved_from";

/** The learner's current plan with every task, or null. */
export const getActivePlan = cache(async (userId: string): Promise<Plan | null> => {
  const supabase = await createClient();
  const { data: plan } = await supabase
    .from("learning_plans")
    .select("id, goal, prefs, analysis, start_date, end_date")
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();
  if (!plan) return null;
  const prefs = plan.prefs as unknown as PlanPrefs;
  const load = async () => {
    const { data } = await supabase.from("plan_tasks").select(TASK_COLUMNS).eq("plan_id", plan.id).order("day").order("position");
    return (data ?? []) as PlanTask[];
  };
  let tasks = await load();

  // Nothing stays overdue: missed tasks move onto the next study days each time the plan is read.
  const today = todayVN();
  const { moves, drops } = rollOver({
    tasks,
    today,
    upcoming: upcomingDays(plan.start_date, prefs.weeks, prefs.weekdays, today),
    start: plan.start_date,
    weeks: prefs.weeks,
  });
  if (moves.length || drops.length) {
    await Promise.all([
      drops.length ? supabase.from("plan_tasks").delete().in("id", drops) : null,
      ...moves.map(({ id, ...m }) => supabase.from("plan_tasks").update(m).eq("id", id)),
    ]);
    tasks = await load();
  }

  return { ...plan, prefs, analysis: plan.analysis as unknown as PlanAnalysis, tasks };
});

/** The finished week waiting for Miu's look back, if any. */
export function pendingReview(plan: Plan, today = todayVN()) {
  return weekToReview({
    start: plan.start_date,
    weeks: plan.prefs.weeks,
    weekdays: plan.prefs.weekdays,
    today,
    reviewed: Object.keys(plan.analysis.reviews ?? {}),
  });
}

export type TodayPlan =
  | { state: "none" }
  | { state: "ended"; goal: string }
  | {
      state: "active";
      goal: string;
      today: string;
      tasks: PlanTask[];
      /** Unfinished tasks from earlier days, oldest first. */
      behind: PlanTask[];
      nextDay: string | null;
      weekTheme: string | null;
      /** A finished week Miu can look back on. */
      reviewWeek: number | null;
      done: number;
      total: number;
    };

/** What the home page shows at the top: today's tasks and anything left from before. */
export async function getTodayPlan(userId: string): Promise<TodayPlan> {
  const plan = await getActivePlan(userId);
  if (!plan) return { state: "none" };
  const today = todayVN();
  const done = plan.tasks.filter((t) => t.done_at).length;
  const reviewWeek = pendingReview(plan, today);
  if (today > plan.end_date && done === plan.tasks.length && !reviewWeek) return { state: "ended", goal: plan.goal };
  const tasks = plan.tasks.filter((t) => t.day === today);
  const behind = plan.tasks.filter((t) => t.day < today && !t.done_at).slice(0, 6);
  const nextDay = plan.tasks.find((t) => t.day > today)?.day ?? null;
  const week = (tasks[0] ?? plan.tasks.find((t) => t.day > today))?.week;
  return {
    state: "active",
    goal: plan.goal,
    today,
    tasks,
    behind,
    nextDay,
    weekTheme: week ? (plan.analysis.weeks?.[week - 1]?.theme ?? null) : null,
    reviewWeek,
    done,
    total: plan.tasks.length,
  };
}

/**
 * Ticks off the plan task that a finished activity stands for: the earliest one still open, so
 * doing something early or late both count. A deck task needs its own game mode.
 */
export async function completeMatchingTask(supabase: Db, activity: string, refId: string | undefined) {
  const wanted = kindsForActivity(activity, refId);
  if (!wanted.length) return;
  const { data } = await supabase
    .from("plan_tasks")
    .select("id, kind, ref, mode, learning_plans!inner(status)")
    .is("done_at", null)
    .eq("learning_plans.status", "active")
    .in("kind", wanted.map((w) => w.kind))
    .order("day")
    .order("position")
    .limit(30);
  const hit = (data ?? []).find((t) =>
    wanted.some((w) => {
      if (w.kind !== t.kind || (w.ref ?? null) !== (t.ref ?? null)) return false;
      if (t.kind !== "deck") return true;
      return GAME_MODES.find((m) => m.id === t.mode)?.activity === activity;
    }),
  );
  if (hit) await supabase.from("plan_tasks").update({ done_at: new Date().toISOString() }).eq("id", hit.id);
}

/** Whether a lesson is waiting in the plan, so its page can offer "Học xong". */
export async function hasOpenLessonTask(slug: string) {
  const supabase = await createClient();
  const { count } = await supabase
    .from("plan_tasks")
    .select("id, learning_plans!inner(status)", { count: "exact", head: true })
    .is("done_at", null)
    .eq("learning_plans.status", "active")
    .eq("kind", "lesson")
    .eq("ref", slug);
  return (count ?? 0) > 0;
}
