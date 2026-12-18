import "server-only";
import { cache } from "react";
import { createClient } from "@/shared/supabase/server";
import type { Tables } from "@/shared/supabase/database.types";
import { appLevel } from "@/features/plan/lib/placement";
import type { Scenario } from "./scenarios";
import { FREE_TALK_ID, freeTalk } from "./scene";
import { readItems, type Thread } from "./thread";

export function toScenario(r: Tables<"scenarios">): Scenario {
  return {
    id: r.id,
    title: r.title,
    emoji: r.emoji,
    level: r.level as Scenario["level"],
    role: r.role,
    setting: r.setting,
    mission: r.mission,
    opening: { en: r.opening_en, vi: r.opening_vi },
  };
}

/** Published scenarios in the admin's order. */
export const listScenarios = cache(async (): Promise<Scenario[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("scenarios").select("*").eq("is_public", true).order("position").order("created_at");
  return (data ?? []).map(toScenario);
});

export const getScenario = cache(async (id: string): Promise<Scenario | null> => {
  const supabase = await createClient();
  if (id === FREE_TALK_ID) {
    // Pitched at the latest placement test; without one, simple English is the safe start.
    const { data } = await supabase.from("placement_results").select("overall").order("created_at", { ascending: false }).limit(1).maybeSingle();
    return freeTalk(data ? (appLevel(data.overall as Parameters<typeof appLevel>[0]) as Scenario["level"]) : "Beginner");
  }
  const { data } = await supabase.from("scenarios").select("*").eq("id", id).maybeSingle();
  return data ? toScenario(data) : null;
});

/** The signed-in learner's conversation in a scenario; empty if they have not started one. */
export async function getThread(scenarioId: string): Promise<Thread> {
  const supabase = await createClient();
  const { data } = await supabase.from("speak_threads").select("items, mission_done").eq("scenario_id", scenarioId).maybeSingle();
  return { items: readItems(data?.items), missionDone: data?.mission_done ?? [] };
}
