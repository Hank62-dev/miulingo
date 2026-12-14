import "server-only";
import type { createClient } from "@/shared/supabase/server";

type Db = Awaited<ReturnType<typeof createClient>>;

/** Counts one AI turn against the learner's daily limit; returns an error message if none are left. */
export async function spendAiTurn(supabase: Db) {
  const limit = Number(process.env.AI_DAILY_LIMIT) || 150;
  const { error } = await supabase.rpc("consume_ai_quota", { p_daily_limit: limit });
  if (!error) return null;
  return error.code === "P0429" ? `Bạn đã dùng hết ${limit} lượt AI hôm nay. Quay lại vào ngày mai nhé!` : "Không kiểm tra được lượt dùng AI.";
}
