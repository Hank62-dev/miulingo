"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getUser } from "@/shared/supabase/server";
import { describeGeminiError, hasGemini } from "@/shared/ai/gemini";
import { CEFR, overallLevel, scoreAnswers, speakingPrompt, type Cefr, type PlacementResult } from "./lib/placement";
import { PLACEMENT_BANK } from "./lib/placement-bank";
import { assessSpeech, type SpeechAssessment } from "./lib/placement-ai";
import { spendAiTurn } from "./lib/quota";

type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
const AUDIO_TYPES = /^audio\/(webm|ogg|mp4|mpeg|wav|x-wav|aac|mp3)/;
const Level = z.enum(CEFR);

/** The speaking part: one recorded answer, judged by the AI (one AI turn). */
export async function assessSpeaking(form: FormData): Promise<Result<SpeechAssessment>> {
  if (!hasGemini()) return { ok: false, error: "Miu AI chưa được bật trên máy chủ." };
  const user = await getUser();
  if (!user) return { ok: false, error: "Bạn cần đăng nhập lại." };
  const level = Level.safeParse(form.get("level"));
  const audio = form.get("audio");
  if (!level.success || !(audio instanceof Blob) || audio.size === 0) return { ok: false, error: "Bạn chưa nói gì cả." };
  if (audio.size > MAX_AUDIO_BYTES || !AUDIO_TYPES.test(audio.type)) return { ok: false, error: "File ghi âm quá dài hoặc không hỗ trợ." };

  const supabase = await createClient();
  const quotaError = await spendAiTurn(supabase);
  if (quotaError) return { ok: false, error: quotaError };

  try {
    const data = Buffer.from(await audio.arrayBuffer()).toString("base64");
    const r = await assessSpeech({ mimeType: audio.type.split(";")[0], data }, speakingPrompt(level.data).en);
    if (!r.heard) return { ok: false, error: "Miu chưa nghe rõ, bạn nói to và gần micro hơn rồi thử lại nhé." };
    return { ok: true, data: r };
  } catch (e) {
    console.error("[placement] speaking failed", e);
    return { ok: false, error: describeGeminiError(e) };
  }
}

const SaveInput = z.object({
  answers: z.array(z.object({ id: z.string().max(20), choice: z.string().max(200).nullable() })).min(3).max(40),
  speaking: z.object({ level: Level, comment: z.string().max(400) }).nullable(),
});

/** Scores the test again on the server and saves it. */
export async function savePlacement(input: z.input<typeof SaveInput>): Promise<Result<PlacementResult>> {
  const parsed = SaveInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Bài làm chưa hợp lệ, làm lại giúp Miu nhé." };
  const user = await getUser();
  if (!user) return { ok: false, error: "Bạn cần đăng nhập lại." };

  const { levels, records } = scoreAnswers(PLACEMENT_BANK, parsed.data.answers);
  const speaking = parsed.data.speaking;
  const parts: Cefr[] = [levels.vocab, levels.grammar, levels.listening, ...(speaking ? [speaking.level] : [])];
  const overall = overallLevel(parts);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("placement_results")
    .insert({
      vocab: levels.vocab,
      grammar: levels.grammar,
      listening: levels.listening,
      speaking: speaking?.level ?? null,
      overall,
      details: { records, ...(speaking ? { comment: speaking.comment } : {}) },
    })
    .select("id, created_at")
    .single();
  if (error || !data) return { ok: false, error: "Không lưu được kết quả, thử lại nhé." };
  revalidatePath("/lo-trinh");
  revalidatePath("/lo-trinh/kiem-tra");
  return {
    ok: true,
    data: { id: data.id, ...levels, speaking: speaking?.level ?? null, overall, comment: speaking?.comment ?? null, created_at: data.created_at },
  };
}
