import "server-only";
import { cache } from "react";
import { createClient } from "@/shared/supabase/server";
import { todayVN } from "@/features/profile/lib/user-stats";
import { GAME_MODES } from "@/features/vocab/lib/vocab";
import { kindsForActivity, type PlanAnalysis, type PlanPrefs, type PlanTask } from "./tasks";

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

const TASK_COLUMNS = "id, day, week, position, kind, ref, mode, title, note, minutes, done_at";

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
  const { data: tasks } = await supabase.from("plan_tasks").select(TASK_COLUMNS).eq("plan_id", plan.id).order("day").order("position");
  return {
    ...plan,
    prefs: plan.prefs as unknown as PlanPrefs,
    analysis: plan.analysis as unknown as PlanAnalysis,
    tasks: (tasks ?? []) as PlanTask[],
  };
});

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
      done: number;
      total: number;
    };

/** What the home page shows at the top: today's tasks and anything left from before. */
export async function getTodayPlan(userId: string): Promise<TodayPlan> {
  const plan = await getActivePlan(userId);
  if (!plan) return { state: "none" };
  const today = todayVN();
  const done = plan.tasks.filter((t) => t.done_at).length;
  if (today > plan.end_date && done === plan.tasks.length) return { state: "ended", goal: plan.goal };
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
