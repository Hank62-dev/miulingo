"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getUser } from "@/shared/supabase/server";
import { NEW_CARD, review, type Rating } from "@/features/vocab/lib/sm2";

const ReviewInput = z.object({
  vocabId: z.uuid(),
  rating: z.enum(["again", "hard", "good", "easy"]),
});

/** Grades one flashcard. The schedule is computed here from the stored state, not trusted from the client. */
export async function saveReview(vocabId: string, rating: Rating) {
  const parsed = ReviewInput.safeParse({ vocabId, rating });
  if (!parsed.success) return { ok: false as const };
  const user = await getUser();
  if (!user) return { ok: false as const };
  const supabase = await createClient();

  const { data: current } = await supabase
    .from("user_vocab_progress")
    .select("repetition, interval_days, ease_factor, lapses, recent_correct")
    .eq("user_id", user.id)
    .eq("vocab_id", vocabId)
    .maybeSingle();

  const state = current
    ? { repetition: current.repetition, intervalDays: current.interval_days, easeFactor: current.ease_factor }
    : NEW_CARD;
  const next = review(state, parsed.data.rating);
  const forgot = parsed.data.rating === "again";

  const { error } = await supabase.from("user_vocab_progress").upsert(
    {
      user_id: user.id,
      vocab_id: vocabId,
      repetition: next.repetition,
      interval_days: next.intervalDays,
      ease_factor: next.easeFactor,
      next_review_at: next.nextReviewAt.toISOString(),
      last_reviewed_at: new Date().toISOString(),
      status: next.status,
      // Forgetting counts the word as weak; remembering moves it towards leaving that list.
      lapses: (current?.lapses ?? 0) + (forgot ? 1 : 0),
      recent_correct: forgot ? 0 : (current?.recent_correct ?? 0) + 1,
      ...(forgot ? { last_wrong_at: new Date().toISOString() } : {}),
    },
    { onConflict: "user_id,vocab_id" },
  );
  if (error) return { ok: false as const };
  // Due counts show on Trang chủ and Học.
  revalidatePath("/", "layout");
  return { ok: true as const, intervalDays: next.intervalDays, status: next.status };
}

/** Grades one word from the notebook, on its own schedule. */
export async function saveNoteReview(id: string, rating: Rating) {
  const parsed = ReviewInput.safeParse({ vocabId: id, rating });
  if (!parsed.success) return { ok: false as const };
  const supabase = await createClient();
  const { data: row } = await supabase.from("notebook_words").select("repetition, interval_days, ease_factor").eq("id", id).maybeSingle();
  if (!row) return { ok: false as const };
  const next = review({ repetition: row.repetition, intervalDays: row.interval_days, easeFactor: row.ease_factor }, parsed.data.rating);
  const { error } = await supabase
    .from("notebook_words")
    .update({ repetition: next.repetition, interval_days: next.intervalDays, ease_factor: next.easeFactor, next_review_at: next.nextReviewAt.toISOString() })
    .eq("id", id);
  if (error) return { ok: false as const };
  revalidatePath("/", "layout");
  return { ok: true as const };
}

const Answers = z.array(z.object({ id: z.uuid(), ok: z.boolean() })).min(1).max(60);

/** Remembers which words a game got right or wrong: misses come back for review and into "Từ yếu". */
export async function recordAnswers(answers: { id: string; ok: boolean }[]) {
  const parsed = Answers.safeParse(answers);
  if (!parsed.success) return { ok: false as const };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("record_answers", { p_answers: parsed.data });
  if (error) return { ok: false as const };
  if (data) revalidatePath("/", "layout");
  return { ok: true as const, wrong: data ?? 0 };
}

const SaveWord = z.object({
  word: z.string().trim().min(1).max(60),
  phonetic: z.string().max(80).nullish(),
  meaning_vi: z.string().max(300).nullish(),
  part_of_speech: z.string().max(40).nullish(),
  context_sentence: z.string().max(500).nullish(),
  source: z.string().max(120).nullish(),
});

export async function saveToNotebook(input: z.input<typeof SaveWord>) {
  const parsed = SaveWord.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Dữ liệu không hợp lệ" };
  const user = await getUser();
  if (!user) return { ok: false as const, error: "Bạn cần đăng nhập" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("notebook_words")
    .upsert({ ...parsed.data, word: parsed.data.word.toLowerCase(), user_id: user.id }, { onConflict: "user_id,word" });
  if (error) return { ok: false as const, error: "Chưa lưu được, thử lại nhé" };
  revalidatePath("/learn/notebook");
  return { ok: true as const };
}

export async function removeFromNotebook(id: string) {
  if (!z.uuid().safeParse(id).success) return { ok: false as const };
  const supabase = await createClient();
  const { error } = await supabase.from("notebook_words").delete().eq("id", id);
  revalidatePath("/learn/notebook");
  return { ok: !error };
}
