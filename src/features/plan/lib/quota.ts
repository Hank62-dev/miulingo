import "server-only";
import { after } from "next/server";
import type { createClient } from "@/shared/supabase/server";

type Db = Awaited<ReturnType<typeof createClient>>;

/** Tells the admin's security page that someone out of turns asked again, after the answer is sent. */
export function noteQuotaHit(supabase: Db) {
  after(async () => {
    const { error } = await supabase.rpc("note_quota_hit");
    if (error) console.error("[security]", error.message);
  });
}

/** Counts one AI turn against the learner's daily limit; returns an error message if none are left. */
export async function spendAiTurn(supabase: Db) {
  const limit = Number(process.env.AI_DAILY_LIMIT) || 150;
  const { error } = await supabase.rpc("consume_ai_quota", { p_daily_limit: limit });
  if (!error) return null;
  if (error.code === "P0429") noteQuotaHit(supabase);
  return error.code === "P0429" ? `Bạn đã dùng hết ${limit} lượt AI hôm nay. Quay lại vào ngày mai nhé!` : "Không kiểm tra được lượt dùng AI.";
}
