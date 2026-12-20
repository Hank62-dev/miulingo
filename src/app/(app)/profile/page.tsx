import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/shared/supabase/server";
import { isAdmin } from "@/features/admin/lib/admin";
import { getUserStats, lastDaysVN } from "@/features/profile/lib/user-stats";
import { levelProgress, rankForLevel } from "@/features/progress/lib/level";
import { ArrowRight, Award, BookOpen, Brain, Clapperboard, Flame, NotebookPen, Shirt, Zap } from "lucide-react";
import { PageHero } from "@/features/shell/components/page-hero";
import { RankIcon } from "@/shared/ui/icons";
import { ProgressBar } from "@/shared/ui/progress-bar";
import { cn } from "@/shared/lib/utils";
import { SettingsForm } from "@/features/profile/components/settings-form";
import { ReminderCard } from "@/features/reminders/components/reminder-card";
import { VoicePicker } from "@/features/profile/components/voice-picker";

export const metadata: Metadata = { title: "Hồ sơ" };

const WEEKS = 12;

function heat(xp: number) {
  if (xp <= 0) return "bg-surface-2";
  if (xp < 20) return "bg-pink-faint";
  if (xp < 50) return "bg-pink-soft";
  if (xp < 100) return "bg-pink";
  return "bg-pink-strong";
}

export default async function ProfilePage() {
  const stats = (await getUserStats())!;
  const admin = await isAdmin(); // admins are never reminded
  const supabase = await createClient();
  const days = lastDaysVN(WEEKS * 7);
  const since = new Date(`${days[0].date}T00:00:00+07:00`).toISOString();

  const [progress, notebook, videos, sessions, log] = await Promise.all([
    supabase.from("user_vocab_progress").select("status").eq("user_id", stats.id),
    supabase.from("notebook_words").select("id", { count: "exact", head: true }).eq("user_id", stats.id),
    supabase.from("video_progress").select("completed_at").eq("user_id", stats.id).not("completed_at", "is", null),
    supabase.from("ai_sessions").select("scenario_title, overall_score, created_at").eq("user_id", stats.id).order("created_at", { ascending: false }).limit(5),
    supabase.from("activity_log").select("xp_earned, created_at").eq("user_id", stats.id).gte("created_at", since),
  ]);

  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  const byDay = new Map(days.map((d) => [d.date, 0]));
  for (const r of log.data ?? []) {
    const k = fmt.format(new Date(r.created_at));
    if (byDay.has(k)) byDay.set(k, byDay.get(k)! + r.xp_earned);
  }
  const activeDays = [...byDay.values()].filter((v) => v > 0).length;

  const words = progress.data ?? [];
  const lp = levelProgress(stats.xp);
  const rank = rankForLevel(lp.level);
  const tiles = [
    { label: "Tổng XP", value: stats.xp, icon: Zap },
    { label: "Chuỗi dài nhất", value: `${stats.bestStreak} ngày`, icon: Flame },
    { label: "Từ đã học", value: words.length, icon: BookOpen },
    { label: "Từ thành thạo", value: words.filter((w) => w.status === "mastered").length, icon: Award },
    { label: "Video đã xem", value: videos.data?.length ?? 0, icon: Clapperboard },
    { label: "Từ trong sổ tay", value: notebook.count ?? 0, icon: NotebookPen },
  ];

  return (
    <div className="space-y-6">
      <PageHero
        tint="pink"
        eyebrow={
          <>
            <RankIcon id={rank.name} className="h-4 w-4" /> {rank.name} · Cấp {lp.level}
          </>
        }
        title={stats.displayName}
        subtitle={`Đã học ${activeDays} ngày trong ${WEEKS} tuần qua. Giữ phong độ nhé!`}
        mascot="happy"
      >
        <div className="w-full max-w-md space-y-1.5">
          <ProgressBar value={lp.ratio} label="Tiến độ lên cấp" className="h-4" />
          <p className="tabular text-xs font-bold text-ink-soft">
            {lp.current}/{lp.needed} XP tới cấp {lp.level + 1}
          </p>
        </div>
        <Link
          href="/tu-do"
          className="key-3d inline-flex h-11 items-center gap-1.5 rounded-2xl bg-pink px-5 text-sm font-extrabold text-white [--key-depth:4px]"
        >
          <Shirt className="h-4 w-4" /> Thay đồ cho Miu
        </Link>
      </PageHero>

      {/* Totals as an open grid of numbers separated by hairlines */}
      <section className="grid grid-cols-3 gap-y-5 border-y-2 border-line/10 py-5">
        {tiles.map((t) => (
          <div key={t.label} className="px-1">
            <t.icon className="h-5 w-5 text-pink" strokeWidth={2.5} aria-hidden />
            <p className="tabular mt-1.5 font-display text-2xl font-extrabold leading-none">{t.value}</p>
            <p className="mt-1 text-xs font-bold text-muted">{t.label}</p>
          </div>
        ))}
      </section>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-extrabold">Hoạt động {WEEKS} tuần qua</h2>
          <p className="text-sm font-bold text-ink-soft">{activeDays} ngày có học</p>
        </div>
        <div className="mt-4 overflow-x-auto">
          <div className="grid w-max grid-flow-col grid-rows-7 gap-1" role="img" aria-label={`${activeDays} ngày có học trong ${WEEKS} tuần qua`}>
            {days.map((d) => {
              const xp = byDay.get(d.date) ?? 0;
              return <span key={d.date} title={`${d.date}: ${xp} XP`} className={cn("h-4 w-4 rounded-[4px] border border-line/20", heat(xp))} />;
            })}
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-muted">
          Ít
          {[0, 10, 30, 70, 120].map((v) => (
            <span key={v} className={cn("h-3 w-3 rounded-[3px] border border-line/20", heat(v))} />
          ))}
          Nhiều
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-6">
          <SettingsForm displayName={stats.displayName} dailyGoal={stats.dailyGoalXp} />
          {!admin && <ReminderCard />}
          <VoicePicker />
          <Link href="/profile/miu-nho" className="card flex items-center gap-4 p-6">
            <Brain className="h-7 w-7 shrink-0 text-pink" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block font-display text-xl font-extrabold">Miu nhớ gì về bạn</span>
              <span className="block text-sm font-semibold text-ink-soft">Xem, thêm, xóa hoặc tắt những điều Miu nhớ.</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-ink-soft" aria-hidden />
          </Link>
        </div>
        <section className="card p-6">
          <h2 className="font-display text-xl font-extrabold">Luyện nói gần đây</h2>
          {(sessions.data ?? []).length === 0 ? (
            <p className="mt-2 text-ink-soft">
              Chưa có buổi luyện nói nào.{" "}
              <Link href="/speak" className="font-bold text-pink underline">
                Thử ngay
              </Link>
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {sessions.data!.map((s, i) => (
                <li key={i} className="flex items-center gap-3 rounded-xl border-2 border-line bg-surface-2 px-3 py-2">
                  <span className="flex-1 font-bold">{s.scenario_title}</span>
                  <span className="text-xs font-semibold text-muted">
                    {new Date(s.created_at).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}
                  </span>
                  <span className="tabular rounded-lg border-2 border-line bg-surface px-2 font-extrabold">{s.overall_score ?? "–"}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
