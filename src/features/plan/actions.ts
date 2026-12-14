"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getUser } from "@/shared/supabase/server";
import { describeGeminiError, hasGemini } from "@/shared/ai/gemini";
import { todayVN } from "@/features/profile/lib/user-stats";
import { draftPlan, loadCatalog, loadSnapshot, reviewWeek, type WeekStats } from "./lib/plan-ai";
import { REVIEW_MINUTES, scheduleWeek, topUpWeek } from "./lib/schedule";
import { addDays, FOCUS, gapItemsOf, KIND_LABEL, PLAN_MINUTES, PLAN_WEEKS, studyDays, type PlanAnalysis, type PlanPrefs, type WeekReview } from "./lib/tasks";
import { completeMatchingTask, getActivePlan, pendingReview } from "./lib/plan-data";
import { spendAiTurn } from "./lib/quota";
import { getLatestPlacement } from "./lib/placement-data";
import { generateDeck, generateDialogue, generateLesson, generateScenario } from "@/features/admin/lib/admin-ai";

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

const PlanInput = z.object({
  goal: z.string().trim().min(3, "Kể mục tiêu của bạn dài hơn một chút nhé.").max(500, "Mục tiêu dài quá, tối đa 500 ký tự."),
  minutes: z.number().refine((n) => (PLAN_MINUTES as readonly number[]).includes(n)),
  weeks: z.number().refine((n) => (PLAN_WEEKS as readonly number[]).includes(n)),
  weekdays: z.array(z.number().int().min(0).max(6)).min(1, "Chọn ít nhất một ngày học trong tuần.").max(7),
  focus: z.array(z.enum(FOCUS.map((f) => f.id) as [PlanPrefs["focus"][number], ...PlanPrefs["focus"]])).max(4),
  level: z.enum(["unknown", "placement", "Beginner", "Intermediate", "Advanced"]),
});

function refresh() {
  revalidatePath("/home");
  revalidatePath("/lo-trinh");
}

/** Reads the learner, asks the AI for a plan and saves it as the one active plan. */
export async function createPlan(input: z.input<typeof PlanInput>): Promise<Result> {
  const parsed = PlanInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Thông tin chưa hợp lệ." };
  if (!hasGemini()) return { ok: false, error: "Miu AI chưa được bật trên máy chủ." };
  const user = await getUser();
  if (!user) return { ok: false, error: "Bạn cần đăng nhập lại." };
  const supabase = await createClient();

  const quotaError = await spendAiTurn(supabase);
  if (quotaError) return { ok: false, error: quotaError };

  const { goal, ...rest } = parsed.data;
  const prefs: PlanPrefs = { ...rest, weekdays: [...new Set(rest.weekdays)] };
  const start = todayVN();
  const days = studyDays(start, prefs.weeks, prefs.weekdays);

  const [catalog, snapshot, placement] = await Promise.all([
    loadCatalog(supabase, user.id),
    loadSnapshot(supabase, user.id),
    prefs.level === "placement" ? getLatestPlacement(user.id) : null,
  ]);
  if (prefs.level === "placement" && !placement) prefs.level = "unknown";
  if (!catalog.length) return { ok: false, error: "App chưa có bài học nào để xếp lộ trình." };
  const reviewTime = prefs.minutes >= 15 ? REVIEW_MINUTES : 0;
  const weekBudget = Math.max(prefs.minutes - reviewTime, 5) * prefs.weekdays.length;

  let draft;
  try {
    draft = await draftPlan({ goal, prefs, catalog, snapshot, weekBudget, placement });
  } catch (e) {
    console.error("[plan] draft failed", e);
    return { ok: false, error: describeGeminiError(e) };
  }
  if (!draft.weeks.some((w) => w.length)) return { ok: false, error: "Miu chưa xếp được bài nào. Thử viết mục tiêu cụ thể hơn nhé." };

  const deckTitle = (ref: string) => catalog.find((c) => c.kind === "deck" && c.ref === ref)?.title ?? ref;
  const tasks = draft.weeks.flatMap((picked, w) => {
    const items = topUpWeek(picked, weekBudget, deckTitle);
    return scheduleWeek({
      week: w + 1,
      days: days[w],
      minutes: prefs.minutes,
      items,
      hasWords: snapshot.wordsLearning + snapshot.wordsMastered > 0,
      hasWeakWords: snapshot.weakWords > 0,
      first: w === 0,
    });
  });

  // One plan at a time: the old one is kept, archived, for the record.
  await supabase.from("learning_plans").update({ status: "archived" }).eq("user_id", user.id).eq("status", "active");
  const { data: plan, error } = await supabase
    .from("learning_plans")
    .insert({
      goal,
      prefs: prefs as never,
      analysis: draft.analysis as never,
      start_date: start,
      end_date: addDays(start, prefs.weeks * 7 - 1),
    })
    .select("id")
    .single();
  if (error || !plan) return { ok: false, error: "Không lưu được lộ trình, thử lại nhé." };
  const { error: taskError } = await supabase.from("plan_tasks").insert(tasks.map((t) => ({ ...t, plan_id: plan.id })));
  if (taskError) {
    await supabase.from("learning_plans").delete().eq("id", plan.id);
    return { ok: false, error: "Không lưu được lịch học, thử lại nhé." };
  }
  refresh();
  return { ok: true };
}

/** Ticks a task on or off by hand. */
export async function setTaskDone(id: string, done: boolean): Promise<Result> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Việc không hợp lệ." };
  const supabase = await createClient();
  const { error } = await supabase.from("plan_tasks").update({ done_at: done ? new Date().toISOString() : null }).eq("id", id);
  if (error) return { ok: false, error: "Không cập nhật được, thử lại nhé." };
  refresh();
  return { ok: true };
}

/** Puts the current plan away so a new one can be made. */
export async function archivePlan(): Promise<Result> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Bạn cần đăng nhập lại." };
  const supabase = await createClient();
  const { error } = await supabase.from("learning_plans").update({ status: "archived" }).eq("user_id", user.id).eq("status", "active");
  if (error) return { ok: false, error: "Không cất được lộ trình, thử lại nhé." };
  refresh();
  return { ok: true };
}

/** "Học xong" on a lesson page: lessons have no game to finish. */
export async function finishLesson(slug: string): Promise<Result> {
  if (!z.string().min(1).max(100).safeParse(slug).success) return { ok: false, error: "Bài không hợp lệ." };
  const supabase = await createClient();
  await completeMatchingTask(supabase, "lesson", slug);
  refresh();
  return { ok: true };
}

/**
 * Miu's look back on a finished week: what got done, how speaking went, then a re-plan of the
 * days left in the next week. Tasks the learner already did, or that were moved over from missed
 * days, are kept.
 */
export async function reviewPlanWeek(week: number): Promise<Result> {
  if (!hasGemini()) return { ok: false, error: "Miu AI chưa được bật trên máy chủ." };
  const user = await getUser();
  if (!user) return { ok: false, error: "Bạn cần đăng nhập lại." };
  const plan = await getActivePlan(user.id);
  if (!plan) return { ok: false, error: "Bạn chưa có lộ trình nào." };
  if (pendingReview(plan) !== week) return { ok: false, error: "Tuần này chưa xong hoặc đã được xem lại rồi." };
  const supabase = await createClient();
  const quotaError = await spendAiTurn(supabase);
  if (quotaError) return { ok: false, error: quotaError };

  const { prefs, analysis } = plan;
  const today = todayVN();
  const from = `${addDays(plan.start_date, (week - 1) * 7)}T00:00:00+07:00`;
  const to = `${addDays(plan.start_date, week * 7)}T00:00:00+07:00`;
  const weekTasks = plan.tasks.filter((t) => t.week === week);
  const done = weekTasks.filter((t) => t.done_at).length;

  const [catalog, snapshot, sessions, xp] = await Promise.all([
    loadCatalog(supabase, user.id),
    loadSnapshot(supabase, user.id),
    supabase.from("ai_sessions").select("overall_score").eq("user_id", user.id).gte("created_at", from).lt("created_at", to),
    supabase.from("activity_log").select("xp_earned").eq("user_id", user.id).gte("created_at", from).lt("created_at", to),
  ]);
  const scores = (sessions.data ?? []).map((r) => r.overall_score).filter((n): n is number => typeof n === "number");
  const kinds = [...new Set(weekTasks.map((t) => t.kind))];
  const stats: WeekStats = {
    week,
    done,
    total: weekTasks.length,
    byKind: kinds.map((k) => `${KIND_LABEL[k]} ${weekTasks.filter((t) => t.kind === k && t.done_at).length}/${weekTasks.filter((t) => t.kind === k).length}`),
    missed: weekTasks.filter((t) => !t.done_at && t.kind !== "review").map((t) => t.title).slice(0, 8),
    speakSessions: (sessions.data ?? []).length,
    speakAvg: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    xp: (xp.data ?? []).reduce((sum, r) => sum + r.xp_earned, 0),
  };

  // The rest of next week, from today on, is what can still change.
  const nextN = week + 1;
  const nextDays = nextN <= prefs.weeks ? studyDays(plan.start_date, prefs.weeks, prefs.weekdays)[nextN - 1].filter((d) => d >= today) : [];
  const replaceable = plan.tasks.filter((t) => t.week === nextN && nextDays.includes(t.day) && !t.done_at && !t.moved_from);
  const reviewTime = prefs.minutes >= 15 ? REVIEW_MINUTES : 0;
  const next = nextDays.length
    ? {
        week: nextN,
        theme: analysis.weeks[nextN - 1]?.theme ?? `Tuần ${nextN}`,
        goal: analysis.weeks[nextN - 1]?.goal ?? "",
        planned: replaceable.filter((t) => t.kind !== "review" && t.kind !== "weak").map((t) => t.title),
        budget: Math.max(prefs.minutes - reviewTime, 5) * nextDays.length,
      }
    : null;
  const used = [...new Set(plan.tasks.filter((t) => t.ref).map((t) => `${t.kind}:${t.ref}${t.mode ? `:${t.mode}` : ""}`))];

  let r;
  try {
    r = await reviewWeek({ goal: plan.goal, prefs, stats, snapshot, catalog, next, used });
  } catch (e) {
    console.error("[plan] review failed", e);
    return { ok: false, error: describeGeminiError(e) };
  }

  let adjusted = false;
  if (next && r.next && r.next.items.length) {
    const deckTitle = (ref: string) => catalog.find((c) => c.kind === "deck" && c.ref === ref)?.title ?? ref;
    const fresh = scheduleWeek({
      week: nextN,
      days: nextDays,
      minutes: prefs.minutes,
      items: topUpWeek(r.next.items, next.budget, deckTitle),
      hasWords: true,
      hasWeakWords: snapshot.weakWords > 0,
      first: false,
    });
    // New tasks go after whatever stays on each day.
    const kept = new Map<string, number>();
    for (const t of plan.tasks) if (nextDays.includes(t.day) && !replaceable.includes(t)) kept.set(t.day, Math.max(kept.get(t.day) ?? 0, t.position + 1));
    const rows = fresh.map((t) => ({ ...t, position: t.position + (kept.get(t.day) ?? 0), plan_id: plan.id }));
    const { error } = await supabase.from("plan_tasks").insert(rows);
    if (!error) {
      if (replaceable.length) await supabase.from("plan_tasks").delete().in("id", replaceable.map((t) => t.id));
      adjusted = true;
    }
  }

  const review: WeekReview = { summary: r.summary, wins: r.wins, focus: r.focus, done, total: weekTasks.length, adjusted, at: new Date().toISOString() };
  const weeks = [...analysis.weeks];
  if (adjusted && r.next) weeks[nextN - 1] = { theme: r.next.theme, goal: r.next.goal };
  const nextAnalysis: PlanAnalysis = { ...analysis, weeks, reviews: { ...analysis.reviews, [week]: review } };
  const { error } = await supabase.from("learning_plans").update({ analysis: nextAnalysis as never }).eq("id", plan.id);
  if (error) return { ok: false, error: "Không lưu được nhận xét tuần, thử lại nhé." };
  refresh();
  return { ok: true };
}

/**
 * "Để Miu soạn": the AI writes a draft for one thing the plan needs and the app lacks. The draft
 * waits for an admin; once approved and published it is added to the plan's next study days.
 */
export async function draftGap(index: number): Promise<Result> {
  if (!Number.isInteger(index) || index < 0 || index > 9) return { ok: false, error: "Mục không hợp lệ." };
  if (!hasGemini()) return { ok: false, error: "Miu AI chưa được bật trên máy chủ." };
  const user = await getUser();
  if (!user) return { ok: false, error: "Bạn cần đăng nhập lại." };
  const plan = await getActivePlan(user.id);
  const gap = plan ? gapItemsOf(plan.analysis, plan.prefs.level)[index] : undefined;
  if (!plan || !gap) return { ok: false, error: "Mục này chưa soạn được, hãy làm lộ trình mới nhé." };
  const supabase = await createClient();
  const { data: existing } = await supabase.from("content_drafts").select("id").eq("plan_id", plan.id).eq("gap_index", index).maybeSingle();
  if (existing) return { ok: false, error: "Miu đã soạn mục này rồi." };
  const quotaError = await spendAiTurn(supabase);
  if (quotaError) return { ok: false, error: quotaError };

  let title: string;
  let payload: unknown;
  try {
    if (gap.kind === "deck") {
      const { data: known } = await supabase.from("vocabularies").select("word").limit(2000);
      const [group] = await generateDeck(gap.topic, gap.level, 15, (known ?? []).map((w) => w.word));
      if (!group) throw new Error("empty deck");
      title = group.title;
      payload = group;
    } else if (gap.kind === "lesson") {
      const lesson = await generateLesson(gap.topic, gap.level);
      if (!lesson.body.trim()) throw new Error("empty lesson");
      title = lesson.title;
      payload = { ...lesson, topic: "Giao tiếp" };
    } else if (gap.kind === "speak") {
      const scenario = await generateScenario(gap.topic, gap.level, 3);
      if (!scenario.title || !scenario.mission.length) throw new Error("empty scenario");
      title = scenario.title;
      payload = scenario;
    } else {
      const dialogue = await generateDialogue(gap.topic, gap.level, 10);
      if (dialogue.lines.length < 2) throw new Error("empty dialogue");
      title = dialogue.title;
      payload = { ...dialogue, category: "Đời sống" };
    }
  } catch (e) {
    console.error("[plan] gap draft failed", e);
    return { ok: false, error: describeGeminiError(e) };
  }

  const { error } = await supabase.from("content_drafts").insert({
    plan_id: plan.id,
    gap_index: index,
    gap: gap.text,
    kind: gap.kind,
    level: gap.level,
    title: title.slice(0, 120) || gap.text.slice(0, 120),
    payload: payload as never,
  });
  if (error) return { ok: false, error: error.code === "23505" ? "Miu đã soạn mục này rồi." : "Không lưu được bản nháp, thử lại nhé." };
  refresh();
  revalidatePath("/admin/drafts");
  return { ok: true };
}
