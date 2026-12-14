import "server-only";
import { cache } from "react";
import { createClient } from "@/shared/supabase/server";
import { todayVN } from "@/features/profile/lib/user-stats";
import { GAME_MODES } from "@/features/vocab/lib/vocab";
import { kindsForActivity, type GapKind, type PlanAnalysis, type PlanPrefs, type PlanTask } from "./tasks";
import { rollOver, upcomingDays, weekOf, weekToReview } from "./rollover";
import { placeExtras, type WeekItem } from "./schedule";
import { loadCatalog } from "./plan-ai";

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

  // Content written for this plan and approved since: it joins the next study days once public.
  const upcoming = upcomingDays(plan.start_date, prefs.weeks, prefs.weekdays, today);
  if (await addApprovedContent(supabase, userId, plan.id, tasks, upcoming, (d) => Math.min(weekOf(plan.start_date, d), prefs.weeks))) tasks = await load();

  return { ...plan, prefs, analysis: plan.analysis as unknown as PlanAnalysis, tasks };
});

const DRAFT_TO_CATALOG: Record<GapKind, string> = { deck: "deck", lesson: "lesson", speak: "speak", dialogue: "video" };

/** Adds approved, published drafts of this plan to its next study days. True if anything was added. */
async function addApprovedContent(supabase: Db, userId: string, planId: string, tasks: PlanTask[], upcoming: string[], week: (d: string) => number) {
  if (!upcoming.length) return false;
  const { data: ready } = await supabase
    .from("content_drafts")
    .select("id, kind, content_ref")
    .eq("plan_id", planId)
    .eq("status", "approved")
    .is("scheduled_at", null);
  if (!ready?.length) return false;
  // Hidden content is not in the catalogue yet: it waits until an admin publishes it.
  const catalog = new Map((await loadCatalog(supabase, userId)).map((c) => [c.key, c]));
  const items: (WeekItem & { group: string })[] = [];
  const placed: string[] = [];
  const note = "Miu soạn riêng cho mục tiêu của bạn";
  for (const d of ready) {
    const c = catalog.get(`${DRAFT_TO_CATALOG[d.kind as GapKind]}:${d.content_ref}`);
    if (!c) continue;
    placed.push(d.id);
    if (c.kind === "deck") {
      for (const mode of ["flashcard", "speed-match"] as const) {
        const label = GAME_MODES.find((m) => m.id === mode)?.title ?? mode;
        items.push({ kind: "deck", ref: c.ref, mode, title: `${c.title} · ${label}`, note, minutes: c.minutes, group: d.id });
      }
    } else {
      items.push({ kind: c.kind, ref: c.ref, mode: null, title: c.title, note, minutes: c.minutes, group: d.id });
    }
  }
  if (!items.length) return false;
  const rows = placeExtras({ tasks, upcoming, weekOf: week, items });
  const { error } = await supabase.from("plan_tasks").insert(rows.map((r) => ({ ...r, plan_id: planId })));
  if (error) {
    console.error("[plan] could not add approved content", error.message);
    return false;
  }
  await supabase.from("content_drafts").update({ scheduled_at: new Date().toISOString() }).in("id", placed);
  return true;
}

export type DraftStatus = { gapIndex: number; status: "pending" | "approved" | "rejected"; title: string; scheduled: boolean };

/** What became of each gap Miu was asked to write content for. */
export async function getPlanDrafts(planId: string): Promise<DraftStatus[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("content_drafts").select("gap_index, status, title, scheduled_at").eq("plan_id", planId);
  return (data ?? []).map((d) => ({ gapIndex: d.gap_index, status: d.status as DraftStatus["status"], title: d.title, scheduled: Boolean(d.scheduled_at) }));
}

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
      // The mixed mode plays every game, so it covers a deck task of any mode.
      if (activity === "mix") return true;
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
