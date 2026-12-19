"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/shared/supabase/server";
import { completeMatchingTask } from "@/features/plan/lib/plan-data";

const ActivitySchema = z.object({
  activity: z.enum(["flashcard", "speed_match", "audio_sniper", "context_cloze", "video_watch", "dictation", "ai_session", "mix", "shadowing"]),
  score: z.number().int().min(0).max(1000),
  total: z.number().int().min(0).max(1000),
  refId: z.string().max(100).optional(),
});

export type ActivityInput = z.infer<typeof ActivitySchema>;

export type ActivityResult = {
  xp_earned: number;
  coins_earned: number;
  xp: number;
  coins: number;
  streak_days: number;
  streak_increased: boolean;
  level: number;
  leveled_up: boolean;
  today_xp: number;
};

/** Reports a finished activity. The database decides the reward. */
export async function recordActivity(input: ActivityInput): Promise<{ ok: true; data: ActivityResult } | { ok: false; error: string }> {
  const parsed = ActivitySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Dữ liệu không hợp lệ" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("record_activity", {
    p_activity: parsed.data.activity,
    p_score: parsed.data.score,
    p_total: parsed.data.total,
    p_ref_id: parsed.data.refId,
  });
  if (error) return { ok: false, error: error.message };
  // Tick off the matching task in the learner's plan, if any. A failure here must not cost the reward.
  await completeMatchingTask(supabase, parsed.data.activity, parsed.data.refId).catch((e) => console.error("[plan] tick failed", e));
  // XP, streak, quests and the leaderboard show on many tabs: drop every cached page.
  revalidatePath("/", "layout");
  return { ok: true, data: data as unknown as ActivityResult };
}
