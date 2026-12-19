import type { Tables } from "@/shared/supabase/database.types";

export type Vocab = Pick<
  Tables<"vocabularies">,
  "id" | "word" | "phonetic" | "meaning_vi" | "part_of_speech" | "example_en" | "example_vi" | "audio_url" | "image_url"
>;

export type ReviewCard = Vocab & {
  repetition: number;
  intervalDays: number;
  easeFactor: number;
};

export const VOCAB_COLUMNS = "id, word, phonetic, meaning_vi, part_of_speech, example_en, example_vi, audio_url, image_url" as const;

export const POS_VI: Record<string, string> = {
  noun: "danh từ",
  verb: "động từ",
  adjective: "tính từ",
  adverb: "trạng từ",
  phrase: "cụm từ",
};

export type GameMode = "flashcard" | "speed-match" | "audio-sniper" | "cloze" | "dictation" | "mix";

export const GAME_MODES: { id: GameMode; title: string; desc: string; emoji: string; color: string; activity: "flashcard" | "speed_match" | "audio_sniper" | "context_cloze" | "dictation" | "mix" }[] = [
  { id: "flashcard", title: "Smart Flashcard", desc: "Lật thẻ 3D, tự chấm độ nhớ. Miu lên lịch ôn cho bạn.", emoji: "🃏", color: "bg-pink text-white", activity: "flashcard" },
  { id: "speed-match", title: "Ghép cặp Siêu tốc", desc: "Nối từ với nghĩa thật nhanh để ăn combo.", emoji: "⚡", color: "bg-gold-soft text-ink", activity: "speed_match" },
  { id: "audio-sniper", title: "Bắn tỉa Âm thanh", desc: "Nghe và chọn đúng trong 5 giây.", emoji: "🎯", color: "bg-obsidian text-white dark:bg-white dark:text-obsidian", activity: "audio_sniper" },
  { id: "cloze", title: "Vua Điền khuyết", desc: "Xếp chữ cái để hoàn thành câu.", emoji: "👑", color: "bg-pink-soft text-ink", activity: "context_cloze" },
  { id: "dictation", title: "Nghe chép chính tả", desc: "Nghe từ rồi gõ lại cho đúng từng chữ cái.", emoji: "✍️", color: "bg-[#ece4ff] text-[#7a5cf0] dark:bg-[#2a2440] dark:text-[#b7a3ff]", activity: "dictation" },
  { id: "mix", title: "Kết hợp", desc: "Cả 5 game xáo trộn trong một lượt, mỗi câu một game ngẫu nhiên: nhìn, nghe, ghép, xếp chữ, gõ.", emoji: "🔀", color: "bg-pink text-white", activity: "mix" },
];

/**
 * Finds the word inside its example sentence, including simple inflections
 * (eggs, carrots, negotiated, firefighters). Returns the exact token or null.
 */
export function findWordInSentence(word: string, sentence: string) {
  const w = word.toLowerCase();
  const stem = w.replace(/e$/, "");
  const tokens = sentence.match(/[A-Za-z']+/g) ?? [];
  return (
    tokens.find((t) => t.toLowerCase() === w) ??
    tokens.find((t) => {
      const l = t.toLowerCase();
      return l.startsWith(stem) && l.length - w.length <= 3;
    }) ??
    null
  );
}

export function vocabImage(v: Pick<Vocab, "image_url">) {
  return v.image_url ?? "/images/vocab/placeholder.svg";
}
