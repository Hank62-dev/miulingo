"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getUser } from "@/lib/supabase/server";
import { getScenario } from "@/lib/scenarios-db";

const Turn = z.object({
  role: z.enum(["ai", "user"]),
  en: z.string().max(800),
  vi: z.string().max(800).optional(),
  feedback: z.unknown().optional(),
});
const Session = z.object({
  scenarioId: z.string().max(40),
  messages: z.array(Turn).min(2).max(60),
  overallScore: z.number().int().min(0).max(100),
});

/** Stores a finished speaking session for the learner's history. */
export async function saveAiSession(input: z.input<typeof Session>) {
  const parsed = Session.safeParse(input);
  const user = await getUser();
  if (!parsed.success || !user) return { ok: false as const };
  const scenario = await getScenario(parsed.data.scenarioId);
  if (!scenario) return { ok: false as const };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ai_sessions")
    .insert({
      user_id: user.id,
      scenario_id: scenario.id,
      scenario_title: scenario.title,
      messages: parsed.data.messages as never,
      overall_score: parsed.data.overallScore,
    })
    .select("id")
    .single();
  if (error) return { ok: false as const };
  revalidatePath("/speak", "layout");
  return { ok: true as const, id: data.id };
}
