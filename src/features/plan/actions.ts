"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getUser } from "@/shared/supabase/server";
import { describeGeminiError, hasGemini } from "@/shared/ai/gemini";
import { todayVN } from "@/features/profile/lib/user-stats";
import { draftPlan, loadCatalog, loadSnapshot } from "./lib/plan-ai";
import { REVIEW_MINUTES, scheduleWeek, topUpWeek } from "./lib/schedule";
import { addDays, FOCUS, PLAN_MINUTES, PLAN_WEEKS, studyDays, type PlanPrefs } from "./lib/tasks";
import { completeMatchingTask } from "./lib/plan-data";

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

const PlanInput = z.object({
  goal: z.string().trim().min(3, "Kể mục tiêu của bạn dài hơn một chút nhé.").max(500, "Mục tiêu dài quá, tối đa 500 ký tự."),
  minutes: z.number().refine((n) => (PLAN_MINUTES as readonly number[]).includes(n)),
  weeks: z.number().refine((n) => (PLAN_WEEKS as readonly number[]).includes(n)),
  weekdays: z.array(z.number().int().min(0).max(6)).min(1, "Chọn ít nhất một ngày học trong tuần.").max(7),
  focus: z.array(z.enum(FOCUS.map((f) => f.id) as [PlanPrefs["focus"][number], ...PlanPrefs["focus"]])).max(4),
  level: z.enum(["unknown", "Beginner", "Intermediate", "Advanced"]),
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

  const limit = Number(process.env.AI_DAILY_LIMIT) || 60;
  const quota = await supabase.rpc("consume_ai_quota", { p_daily_limit: limit });
  if (quota.error) {
    return { ok: false, error: quota.error.code === "P0429" ? `Bạn đã dùng hết ${limit} lượt AI hôm nay. Quay lại vào ngày mai nhé!` : "Không kiểm tra được lượt dùng AI." };
  }

  const { goal, ...rest } = parsed.data;
  const prefs: PlanPrefs = { ...rest, weekdays: [...new Set(rest.weekdays)] };
  const start = todayVN();
  const days = studyDays(start, prefs.weeks, prefs.weekdays);

  const [catalog, snapshot] = await Promise.all([loadCatalog(supabase, user.id), loadSnapshot(supabase, user.id)]);
  if (!catalog.length) return { ok: false, error: "App chưa có bài học nào để xếp lộ trình." };
  const reviewTime = prefs.minutes >= 15 ? REVIEW_MINUTES : 0;
  const weekBudget = Math.max(prefs.minutes - reviewTime, 5) * prefs.weekdays.length;

  let draft;
  try {
    draft = await draftPlan({ goal, prefs, catalog, snapshot, weekBudget });
  } catch (e) {
    console.error("[plan] draft failed", e);
    return { ok: false, error: describeGeminiError(e) };
  }
  if (!draft.weeks.some((w) => w.length)) return { ok: false, error: "Miu chưa xếp được bài nào. Thử viết mục tiêu cụ thể hơn nhé." };

  const deckTitle = (ref: string) => catalog.find((c) => c.kind === "deck" && c.ref === ref)?.title ?? ref;
  const tasks = draft.weeks.flatMap((picked, w) => {
    const items = topUpWeek(picked, weekBudget, deckTitle);
    return
    scheduleWeek({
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
