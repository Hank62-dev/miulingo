"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Clapperboard, Flame, MessageCircleHeart, NotebookPen, RotateCcw, Target } from "lucide-react";
import { Mascot } from "@/components/mascot/mascot";
import { useUserStore } from "@/store/useUserStore";
import { burstConfetti } from "@/components/layout/reward-overlay";
import { cn } from "@/lib/utils";

type Day = { date: string; weekday: string; xp: number };

function greeting() {
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Ho_Chi_Minh" }));
  if (h < 11) return "Chào buổi sáng";
  if (h < 14) return "Chào buổi trưa";
  if (h < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

const MODULES = [
  {
    href: "/learn",
    title: "Học từ vựng",
    desc: "Flashcard thông minh và 3 mini-game siêu tốc",
    icon: BookOpen,
    color: "bg-pink text-white",
    tag: "4 chế độ",
  },
  {
    href: "/watch",
    title: "Xem & Nghe",
    desc: "Video phụ đề song ngữ, chạm để tra từ",
    icon: Clapperboard,
    color: "bg-obsidian text-white dark:bg-white dark:text-obsidian",
    tag: "Chép chính tả",
  },
  {
    href: "/speak",
    title: "Luyện nói với AI",
    desc: "Nhập vai tình huống thật, được sửa lỗi ngay",
    icon: MessageCircleHeart,
    color: "bg-pink-soft text-ink",
    tag: "Gemini AI",
  },
];

export function HomeDashboard({
  welcome,
  days,
  dueCount,
  learnedCount,
  savedCount,
}: {
  welcome: boolean;
  days: Day[];
  dueCount: number;
  learnedCount: number;
  savedCount: number;
}) {
  const user = useUserStore((s) => s.user)!;
  const say = useUserStore((s) => s.say);
  const goalRatio = Math.min(user.todayXp / user.dailyGoalXp, 1);
  const goalDone = goalRatio >= 1;
  const maxXp = Math.max(...days.map((d) => d.xp), user.dailyGoalXp);

  const tip = useMemo(() => {
    if (goalDone) return "Xong mục tiêu hôm nay rồi! 🎉";
    if (dueCount > 0) return `Có ${dueCount} từ cần ôn nè!`;
    if (user.streakDays === 0) return "Bắt đầu chuỗi ngày học nào!";
    return "Học tiếp thôi nào! 💪";
  }, [goalDone, dueCount, user.streakDays]);

  useEffect(() => {
    if (welcome) {
      burstConfetti();
      say("happy", `Chào ${user.displayName}! Mình là Miu 🐾`, 4000);
    }
  }, [welcome, say, user.displayName]);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="card relative overflow-hidden p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-pink-soft" aria-hidden />
        <div className="relative flex flex-col items-center gap-6 sm:flex-row">
          <div className="flex-1 text-center sm:text-left">
            <p className="font-display font-bold text-pink">{greeting()},</p>
            <h1 className="mt-1 font-display text-3xl font-extrabold sm:text-4xl">{user.displayName} 👋</h1>
            <p className="mt-2 max-w-md text-ink-soft">
              {goalDone
                ? "Bạn đã hoàn thành mục tiêu hôm nay. Học thêm để kiếm xu mua đồ cho Miu nhé!"
                : `Còn ${Math.max(user.dailyGoalXp - user.todayXp, 0)} XP nữa là đạt mục tiêu hôm nay.`}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3 sm:justify-start">
              <Link
                href={dueCount > 0 ? "/learn/review" : "/learn"}
                className="inline-flex h-12 items-center gap-2 rounded-2xl border-2 border-line bg-pink px-5 font-display font-bold text-white shadow-brut transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
              >
                {dueCount > 0 ? (
                  <>
                    <RotateCcw className="h-5 w-5" /> Ôn {dueCount} từ đến hạn
                  </>
                ) : (
                  <>
                    Học bài mới <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </Link>
            </div>
          </div>
          <div onPointerEnter={() => say("wave", tip, 2400)}>
            <Mascot mood={goalDone ? "happy" : "wave"} config={user.mascot} size={170} message={tip} bubbleSide="left" />
          </div>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Daily goal */}
        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
            <Target className="h-5 w-5 text-pink" /> Mục tiêu hôm nay
          </h2>
          <div className="mt-4 flex items-center gap-4">
            <GoalRing ratio={goalRatio} />
            <div>
              <p className="font-display text-3xl font-extrabold tabular">
                {user.todayXp}
                <span className="text-lg text-muted">/{user.dailyGoalXp}</span>
              </p>
              <p className="text-sm font-semibold text-ink-soft">XP hôm nay</p>
            </div>
          </div>
        </section>

        {/* Streak + week */}
        <section className="card p-5 md:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
              <Flame className={cn("h-5 w-5", user.streakDays > 0 ? "fill-pink text-pink" : "text-muted")} />
              Chuỗi {user.streakDays} ngày
            </h2>
            <span className="chip bg-gold-soft">Kỷ lục: {Math.max(user.bestStreak, user.streakDays)} ngày</span>
          </div>
          <div className="mt-4 grid grid-cols-7 items-end gap-2" role="list" aria-label="XP 7 ngày qua">
            {days.map((d, i) => {
              const today = i === days.length - 1;
              const h = d.xp > 0 ? Math.max((d.xp / maxXp) * 72, 10) : 4;
              return (
                <div key={d.date} className="flex flex-col items-center gap-1.5" role="listitem" aria-label={`${d.weekday}: ${d.xp} XP`}>
                  <span className="text-[11px] font-bold text-muted tabular">{d.xp || ""}</span>
                  <div className="flex h-[76px] w-full items-end justify-center">
                    <motion.div
                      className={cn("w-full max-w-9 rounded-lg border-2 border-line", d.xp > 0 ? "bg-pink" : "bg-surface-2")}
                      initial={{ height: 4 }}
                      animate={{ height: h }}
                      transition={{ delay: i * 0.05, type: "spring", stiffness: 140, damping: 16 }}
                    />
                  </div>
                  <span className={cn("text-xs font-bold capitalize", today ? "text-pink" : "text-ink-soft")}>{today ? "Nay" : d.weekday}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Modules */}
      <section>
        <h2 className="mb-3 font-display text-xl font-extrabold">Hôm nay học gì?</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {MODULES.map((m, i) => (
            <motion.div key={m.href} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i }}>
              <Link
                href={m.href}
                className="card group flex h-full flex-col p-5 transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brut-lg"
              >
                <span className={cn("grid h-12 w-12 place-items-center rounded-2xl border-2 border-line", m.color)}>
                  <m.icon className="h-6 w-6" strokeWidth={2.5} />
                </span>
                <h3 className="mt-4 font-display text-lg font-extrabold">{m.title}</h3>
                <p className="mt-1 flex-1 text-sm text-ink-soft">{m.desc}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="chip bg-surface-2">{m.tag}</span>
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <MiniStat label="Từ đã học" value={learnedCount} icon={<BookOpen className="h-5 w-5" />} />
        <MiniStat label="Cần ôn" value={dueCount} icon={<RotateCcw className="h-5 w-5" />} href={dueCount > 0 ? "/learn/review" : undefined} />
        <MiniStat label="Sổ tay" value={savedCount} icon={<NotebookPen className="h-5 w-5" />} href="/learn/notebook" />
        <MiniStat label="Tổng XP" value={user.xp} icon={<Target className="h-5 w-5" />} href="/profile" />
      </section>
    </div>
  );
}

function GoalRing({ ratio }: { ratio: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg width="88" height="88" viewBox="0 0 88 88" aria-hidden>
      <circle cx="44" cy="44" r={r} fill="none" stroke="var(--pink-soft)" strokeWidth="10" />
      <motion.circle
        cx="44"
        cy="44"
        r={r}
        fill="none"
        stroke="var(--pink)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - ratio) }}
        transition={{ duration: 1, ease: "easeOut" }}
        transform="rotate(-90 44 44)"
      />
      <circle cx="44" cy="44" r={r + 7} fill="none" stroke="var(--line)" strokeWidth="2" />
      <circle cx="44" cy="44" r={r - 7} fill="none" stroke="var(--line)" strokeWidth="2" />
      <text x="44" y="50" textAnchor="middle" className="fill-ink font-display text-[17px] font-extrabold">
        {Math.round(ratio * 100)}%
      </text>
    </svg>
  );
}

function MiniStat({ label, value, icon, href }: { label: string; value: number; icon: React.ReactNode; href?: string }) {
  const body = (
    <>
      <span className="text-pink">{icon}</span>
      <p className="mt-2 font-display text-2xl font-extrabold tabular">{value.toLocaleString("vi-VN")}</p>
      <p className="text-sm font-semibold text-ink-soft">{label}</p>
    </>
  );
  return href ? (
    <Link href={href} className="card-flat p-4 transition-colors hover:bg-pink-faint">
      {body}
    </Link>
  ) : (
    <div className="card-flat p-4">{body}</div>
  );
}
