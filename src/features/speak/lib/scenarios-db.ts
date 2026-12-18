import "server-only";
import { cache } from "react";
import { createClient } from "@/shared/supabase/server";
import type { Tables } from "@/shared/supabase/database.types";
import type { Scenario } from "./scenarios";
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
  const { data } = await supabase.from("scenarios").select("*").eq("id", id).maybeSingle();
  return data ? toScenario(data) : null;
});

/** The signed-in learner's conversation in a scenario; empty if they have not started one. */
export async function getThread(scenarioId: string): Promise<Thread> {
  const supabase = await createClient();
  const { data } = await supabase.from("speak_threads").select("items, mission_done").eq("scenario_id", scenarioId).maybeSingle();
  return { items: readItems(data?.items), missionDone: data?.mission_done ?? [] };
}
