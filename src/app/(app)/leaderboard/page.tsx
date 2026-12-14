import type { Metadata } from "next";
import { Award, BookOpen, CalendarDays, Clapperboard, Flame, Headphones, MessageCircleHeart, Sparkles, TrendingDown, TrendingUp, Zap, type LucideIcon } from "lucide-react";
import { LeaderboardHero } from "@/features/shell/components/page-heroes";
import { HeroPill } from "@/features/shell/components/page-hero";
import { getUserStats } from "@/features/profile/lib/user-stats";
import { createClient } from "@/shared/supabase/server";
import { cn } from "@/shared/lib/utils";

export const metadata: Metadata = { title: "Thành tích" };

type Week = { xp?: number; lessons?: number; days?: number; talks?: number; listens?: number; word_games?: number };
type Achievements = {
  this_week: Week;
  last_week: Week;
  days: number[];
  today_index: number;
  best_day: { xp: number; day: string } | null;
  best_week: { xp: number; week: string } | null;
  study_days: number;
  lessons: number;
  talks: number;
  videos_done: number;
  words_mastered: number;
  words_seen: number;
};

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const dayVN = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("vi-VN", { day: "numeric", month: "numeric" });

export default async function AchievementsPage() {
  const [supabase, stats] = await Promise.all([createClient(), getUserStats()]);
  const { data } = await supabase.rpc("my_achievements");
  const a = data as Achievements | null;
  if (!a || !stats) return null;

  // Compare like with like: this week so far against last week up to the same weekday.
  const todayDay = a.today_index - 7;
  const thisXp = a.this_week.xp ?? 0;
  const lastSoFar = a.days.slice(0, todayDay + 1).reduce((s, x) => s + x, 0);
  const diff = thisXp - lastSoFar;
  const max = Math.max(1, ...a.days);

  const rows: { label: string; icon: LucideIcon; now: number; before: number }[] = [
    { label: "Ngày có học", icon: CalendarDays, now: a.this_week.days ?? 0, before: a.last_week.days ?? 0 },
    { label: "Lượt học", icon: BookOpen, now: a.this_week.lessons ?? 0, before: a.last_week.lessons ?? 0 },
    { label: "Game từ vựng", icon: Sparkles, now: a.this_week.word_games ?? 0, before: a.last_week.word_games ?? 0 },
    { label: "Bài nghe", icon: Headphones, now: a.this_week.listens ?? 0, before: a.last_week.listens ?? 0 },
    { label: "Lần nói với Miu", icon: MessageCircleHeart, now: a.this_week.talks ?? 0, before: a.last_week.talks ?? 0 },
  ];

  const records: { label: string; value: string; note?: string; icon: LucideIcon; tint: string }[] = [
    { label: "Chuỗi dài nhất", value: `${Math.max(stats.bestStreak, stats.streakDays)} ngày`, note: `Đang có ${stats.streakDays} ngày`, icon: Flame, tint: "bg-[#ffe0cc] dark:bg-[#4a2a1a]" },
    { label: "Ngày nhiều XP nhất", value: `${a.best_day?.xp ?? 0} XP`, note: a.best_day ? `Ngày ${dayVN(a.best_day.day)}` : undefined, icon: Zap, tint: "bg-pink-soft" },
    { label: "Tuần nhiều XP nhất", value: `${a.best_week?.xp ?? 0} XP`, note: a.best_week ? `Tuần từ ${dayVN(a.best_week.week)}` : undefined, icon: Award, tint: "bg-gold-soft" },
    { label: "Từ đã thuộc", value: `${a.words_mastered}`, note: `Đã gặp ${a.words_seen} từ`, icon: BookOpen, tint: "bg-success-soft" },
    { label: "Video xem xong", value: `${a.videos_done}`, icon: Clapperboard, tint: "bg-[#e3ecff] dark:bg-[#1d2740]" },
    { label: "Tổng ngày đã học", value: `${a.study_days}`, note: `${a.lessons} lượt học, ${a.talks} lần nói`, icon: CalendarDays, tint: "bg-[#efe6ff] dark:bg-[#2a2440]" },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <LeaderboardHero>
        <HeroPill>
          <Zap className="h-4 w-4 text-pink" /> Tuần này {thisXp} XP
        </HeroPill>
        <HeroPill>
          {diff >= 0 ? <TrendingUp className="h-4 w-4 text-success" /> : <TrendingDown className="h-4 w-4 text-danger" />}
          {diff === 0 ? "Bằng tuần trước" : diff > 0 ? `Hơn tuần trước ${diff} XP` : `Kém tuần trước ${-diff} XP`}
        </HeroPill>
      </LeaderboardHero>

      {/* This week against last week, day by day */}
      <section aria-labelledby="week" className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="week" className="font-display text-xl font-extrabold">
              Tuần này so với tuần trước
            </h2>
            <p className="mt-0.5 text-sm font-semibold text-ink-soft">
              {diff > 0
                ? `Tới hôm nay bạn đã hơn tuần trước ${diff} XP. Giữ nhịp này nhé!`
                : diff === 0
                  ? "Đang ngang tuần trước. Thêm một bài là vượt rồi."
                  : `Còn ${-diff} XP nữa là bằng tuần trước tới hôm nay, khoảng ${Math.ceil(-diff / 25)} bài.`}
            </p>
          </div>
          <p className="flex items-center gap-4 text-sm font-bold text-ink-soft">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-pink" /> Tuần này
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm border-2 border-line/40 bg-surface-2" /> Tuần trước
            </span>
          </p>
        </div>

        <ol className="mt-5 grid grid-cols-7 gap-2 sm:gap-4">
          {WEEKDAYS.map((d, i) => {
            const last = a.days[i] ?? 0;
            const now = a.days[i + 7] ?? 0;
            const future = i > todayDay;
            return (
              <li key={d} className="flex flex-col items-center gap-2">
                <div className="flex h-36 w-full items-end justify-center gap-1" aria-label={`${d}: tuần này ${future ? "chưa tới" : `${now} XP`}, tuần trước ${last} XP`}>
                  <span className="w-1/2 max-w-5 rounded-t-md border-2 border-b-0 border-line/30 bg-surface-2" style={{ height: `${Math.max(4, (last / max) * 100)}%` }} />
                  <span
                    className={cn("w-1/2 max-w-5 rounded-t-md", future ? "border-2 border-dashed border-line/20" : "bg-pink")}
                    style={{ height: future ? "4%" : `${Math.max(4, (now / max) * 100)}%` }}
                  />
                </div>
                <span className={cn("text-xs font-extrabold", i === todayDay ? "text-pink" : "text-ink-soft")}>{i === todayDay ? "Nay" : d}</span>
              </li>
            );
          })}
        </ol>

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {rows.map((r) => {
            const up = r.now - r.before;
            return (
              <div key={r.label} className="rounded-2xl bg-surface-2 p-3">
                <dt className="flex items-center gap-1.5 text-xs font-bold text-ink-soft">
                  <r.icon className="h-3.5 w-3.5" /> {r.label}
                </dt>
                <dd className="mt-1 font-display text-2xl font-extrabold tabular">{r.now}</dd>
                <dd className="text-xs font-bold text-muted">
                  tuần trước {r.before}
                  {up > 0 && <span className="text-success"> · +{up}</span>}
                </dd>
              </div>
            );
          })}
        </dl>
      </section>

      {/* Personal records */}
      <section aria-labelledby="records">
        <h2 id="records" className="mb-3 font-display text-xl font-extrabold">
          Kỷ lục của bạn
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {records.map((r) => (
            <li key={r.label} className="card-flat flex items-center gap-4 p-4">
              <span className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-line", r.tint)} aria-hidden>
                <r.icon className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink-soft">{r.label}</p>
                <p className="font-display text-2xl font-extrabold tabular">{r.value}</p>
                {r.note && <p className="truncate text-xs font-semibold text-muted">{r.note}</p>}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
