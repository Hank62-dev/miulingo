"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MISTAKE_GOAL, scheduleMistake } from "@/features/speak/lib/mistakes";
import { createClient, getUser } from "@/shared/supabase/server";
import { getScenario } from "@/features/speak/lib/scenarios-db";
import { ThreadInput } from "@/features/speak/lib/thread";

/** Keeps the conversation of one scenario, so it can be picked up another day. */
export async function saveThread(input: z.input<typeof ThreadInput>) {
  const parsed = ThreadInput.safeParse(input);
  const user = await getUser();
  if (!parsed.success || !user) return { ok: false as const };
  const { scenarioId, items, missionDone } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("speak_threads").upsert({
    user_id: user.id,
    scenario_id: scenarioId,
    items: items as never,
    mission_done: missionDone,
    updated_at: new Date().toISOString(),
  });
  if (error) console.error("[speak] thread not saved", error.message);
  // The browser keeps visited pages for a moment; without this, coming back would show the older thread.
  revalidatePath(`/speak/${scenarioId}`);
  return { ok: !error };
}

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

  // Keep each correction in the learner's "Sổ lỗi sai" to practise later.
  const now = new Date().toISOString();
  const found = parsed.data.messages.flatMap((m) => {
    if (m.role !== "user") return [];
    const fb = Feedback.safeParse(m.feedback);
    if (!fb.success) return [];
    return fb.data.corrections
      .filter((c) => c.wrong.trim() && c.right.trim() && c.wrong.trim() !== c.right.trim())
      .map((c) => ({
        user_id: user.id,
        session_id: data.id,
        scenario_title: scenario.title,
        said: m.en,
        wrong: c.wrong.trim().slice(0, 300),
        right_text: c.right.trim().slice(0, 300),
        explain_vi: c.explain_vi?.slice(0, 500) ?? null,
        practised: 0,
        mastered: false,
        created_at: now,
      }));
  });
  // One row per mistake: the database refuses the same one twice in a single save.
  const mistakes = [...new Map(found.map((m) => [`${m.wrong}\n${m.right_text}`, m])).values()];
  let kept = 0;
  if (mistakes.length) {
    // A mistake made again moves to this session and has to be learned afresh.
    const { error: lost } = await supabase.from("speaking_mistakes").upsert(mistakes, { onConflict: "user_id,wrong,right_text" });
    if (lost) console.error("[speak] mistakes not saved", lost.message);
    else kept = mistakes.length;
  }
  revalidatePath("/speak", "layout");
  return { ok: true as const, id: data.id, mistakes: kept };
}

const Feedback = z.object({
  corrections: z.array(z.object({ wrong: z.string().max(300), right: z.string().max(300), explain_vi: z.string().max(500).optional() })).max(5),
});

/** One try at a speaking mistake. The schedule is worked out here from the stored state, not trusted from the client. */
export async function practiseMistake(id: string, correct: boolean) {
  if (!z.uuid().safeParse(id).success) return { ok: false as const };
  const user = await getUser();
  if (!user) return { ok: false as const };
  const supabase = await createClient();
  const { data: row } = await supabase.from("speaking_mistakes").select("practised, next_review_at").eq("id", id).maybeSingle();
  if (!row) return { ok: false as const };
  const next = scheduleMistake({ practised: row.practised, nextReviewAt: new Date(row.next_review_at) }, correct === true);
  const saved = { practised: next.practised, mastered: next.mastered, next_review_at: next.nextReviewAt.toISOString() };
  const { error } = await supabase.from("speaking_mistakes").update(saved).eq("id", id);
  if (error) return { ok: false as const };
  revalidatePath("/speak/loi-sai");
  return { ok: true as const, ...saved };
}

export async function setMistakeLearned(id: string, mastered: boolean) {
  if (!z.uuid().safeParse(id).success) return { ok: false as const };
  const supabase = await createClient();
  const { error } = await supabase.from("speaking_mistakes").update({ mastered, practised: mastered ? MISTAKE_GOAL : 0, next_review_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/speak/loi-sai");
  return { ok: !error };
}

export async function deleteMistake(id: string) {
  if (!z.uuid().safeParse(id).success) return { ok: false as const };
  const supabase = await createClient();
  const { error } = await supabase.from("speaking_mistakes").delete().eq("id", id);
  revalidatePath("/speak/loi-sai");
  return { ok: !error };
}
