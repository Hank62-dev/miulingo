import "server-only";
import { cache } from "react";
import { createClient } from "@/shared/supabase/server";
import type { Cefr, PlacementResult } from "./placement";

/** The learner's placement results, newest first. */
export const getPlacements = cache(async (userId: string, limit = 6): Promise<PlacementResult[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("placement_results")
    .select("id, vocab, grammar, listening, speaking, overall, details, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((r) => ({
    id: r.id,
    vocab: r.vocab as Cefr,
    grammar: r.grammar as Cefr,
    listening: r.listening as Cefr,
    speaking: (r.speaking as Cefr | null) ?? null,
    overall: r.overall as Cefr,
    comment: typeof (r.details as { comment?: unknown })?.comment === "string" ? ((r.details as { comment: string }).comment) : null,
    created_at: r.created_at,
  }));
});

export async function getLatestPlacement(userId: string) {
  return (await getPlacements(userId, 1))[0] ?? null;
}
