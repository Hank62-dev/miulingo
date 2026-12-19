import type { PlanAnalysis } from "@/features/plan/lib/tasks";

/** What admin_learner() returns for one person. */
export type LearnerDetail = {
  profile: { id: string; display_name: string | null; email: string | null; avatar_url: string | null; created_at: string; xp: number; streak_days: number; best_streak: number; last_study_date: string | null };
  words: { total: number; mastered: number; weak: number; due: number };
  /** XP per day in Vietnam time, only days that have some. */
  days: Record<string, number>;
  decks: { id: string; title: string; emoji: string | null; level: string; total: number; learned: number; mastered: number; last_at: string | null }[];
  weak_words: { word: string; meaning_vi: string; lapses: number }[];
  lessons: { title: string; done_at: string }[];
  videos: { title: string; watched_lines: number; lines: number; best_dictation: number | null; completed_at: string | null; updated_at: string }[];
  speaking: { title: string; times: number; best: number | null; last_at: string }[];
  mistakes: { wrong: string; right_text: string; explain_vi: string | null; mastered: boolean; created_at: string }[];
  plan: { goal: string; start_date: string; end_date: string; weeks: number; themes: PlanAnalysis["weeks"] | null; done: number; total: number } | null;
  recent: { activity: string; score: number | null; xp_earned: number; created_at: string; ref_id: string | null; title: string | null }[];
};

const ACTIVITY_VI: Record<string, string> = {
  flashcard: "Lật thẻ",
  speed_match: "Nối từ",
  audio_sniper: "Nghe chọn nghĩa",
  context_cloze: "Điền từ",
  shadowing: "Nói đuổi",
  dictation: "Chép chính tả",
  mix: "Kết hợp 5 game",
  video_watch: "Nghe",
  ai_session: "Luyện nói",
};

/** "Lật thẻ: Gia đình". Content the admin cannot see (someone's own deck or video) stays unnamed. */
export function activityText(a: Pick<LearnerDetail["recent"][number], "activity" | "ref_id" | "title">) {
  const what = a.title ?? { review: "từ đến hạn ôn", "tu-yeu": "từ yếu", "tu-do": "Tám chuyện tự do", "5-phut": "bài 5 phút" }[a.ref_id ?? ""];
  return `${ACTIVITY_VI[a.activity] ?? a.activity}${what ? `: ${what}` : ""}`;
}

const DAY = 86_400_000;
const vnDay = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(ms);

/** The stored streak is only updated when someone studies, so one broken since then counts as 0. */
export const liveStreak = (p: { streak_days: number; last_study_date: string | null }, now: number) => (p.last_study_date && p.last_study_date >= vnDay(now - DAY) ? p.streak_days : 0);

/** "Hôm nay", "Hôm qua", "5 ngày trước", then the date. */
export function daysAgo(iso: string | null, now: number) {
  if (!iso) return "Chưa học lần nào";
  const n = Math.round((Date.parse(vnDay(now)) - Date.parse(vnDay(Date.parse(iso)))) / DAY);
  if (n <= 0) return "Hôm nay";
  if (n === 1) return "Hôm qua";
  if (n < 30) return `${n} ngày trước`;
  return new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
}
