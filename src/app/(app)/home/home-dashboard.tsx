"use client";

import { useUser } from "@/components/layout/store-hydrator";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Check, Clapperboard, Coins, Flame, Headphones, MessageCircleHeart, MessagesSquare, Mic, NotebookPen, PenLine, RotateCcw, Sparkles, Zap, type LucideIcon } from "lucide-react";
import { RankIcon } from "@/components/ui/icons";
import { SeasonCard } from "@/components/season/season";
import { Mascot } from "@/components/mascot/mascot";
import { useUserStore } from "@/store/useUserStore";
import { burstConfetti } from "@/components/layout/reward-overlay";
import { levelProgress, rankForLevel } from "@/lib/level";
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
    tag: "4 chế độ",
    card: "bg-[#ffe3ee] dark:bg-[#3a1f2c]",
    badge: "bg-pink text-white",
    art: ["/images/vocab-art/coffee.webp", "/images/vocab-art/bread.webp", "/images/vocab-art/carrot.webp"],
  },
  {
    href: "/watch",
    title: "Xem & Nghe",
    desc: "Hội thoại phụ đề song ngữ, chạm để tra từ",
    icon: Clapperboard,
    tag: "Chép chính tả",
    card: "bg-[#ece4ff] dark:bg-[#2a2440]",
    badge: "bg-[#8b6cff] text-white",
    icons: [Headphones, Clapperboard, PenLine],
  },
  {
    href: "/speak",
    title: "Luyện nói với AI",
    desc: "Nhập vai tình huống thật, được sửa lỗi ngay",
    icon: MessageCircleHeart,
    tag: "Gemini AI",
    card: "bg-[#dcf7ec] dark:bg-[#1c3329]",
    badge: "bg-[#22b07d] text-white",
    icons: [Mic, MessagesSquare, Sparkles],
  },
] as const;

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
  const user = useUser()!;
  const say = useUserStore((s) => s.say);
  const goalRatio = Math.min(user.todayXp / user.dailyGoalXp, 1);
  const goalDone = goalRatio >= 1;
  const lp = levelProgress(user.xp);
  const rank = rankForLevel(lp.level);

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

  const quests = [
    {
      label: `Kiếm ${user.dailyGoalXp} XP`,
      value: Math.min(user.todayXp, user.dailyGoalXp),
      total: user.dailyGoalXp,
      href: "/learn",
      icon: Zap,
    },
    {
      label: dueCount > 0 ? `Ôn ${dueCount} từ đến hạn` : "Không còn từ nào cần ôn",
      value: dueCount > 0 ? 0 : 1,
      total: 1,
      href: "/learn/review",
      icon: RotateCcw,
    },
    {
      label: "Giữ chuỗi ngày học",
      value: user.todayXp > 0 ? 1 : 0,
      total: 1,
      href: "/learn",
      icon: Flame,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="card relative overflow-hidden bg-gradient-to-br from-[#ffe1ec] via-[#fff1f5] to-[#efe6ff] p-5 dark:from-[#3a1f2c] dark:via-[#26202b] dark:to-[#2a2440] sm:p-8">
        <Blob className="-right-10 -top-16 h-56 w-56 bg-white/70 dark:bg-white/5" />
        <Blob className="-bottom-20 left-1/3 h-48 w-48 bg-[#ffd0e1] dark:bg-pink/10" />
        <Twinkles />

        <div className="relative flex flex-col items-center gap-4 md:flex-row md:gap-8">
          <div className="flex-1 text-center md:text-left">
            <p className="inline-flex items-center gap-1.5 rounded-full border-2 border-line bg-surface px-3 py-1 font-display text-sm font-bold text-pink shadow-brut-sm">
              <Sparkles className="h-4 w-4" /> {greeting()}
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-5xl">
              Hi, <span className="text-pink">{user.displayName}</span>!
            </h1>
            <p className="mt-2 max-w-md font-semibold text-ink-soft">
              {goalDone
                ? "Bạn đã hoàn thành mục tiêu hôm nay. Học thêm để kiếm xu mua đồ cho Miu nhé!"
                : `Còn ${Math.max(user.dailyGoalXp - user.todayXp, 0)} XP nữa là đạt mục tiêu hôm nay. Cố lên nào!`}
            </p>

            <div className="mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
              <Pill className="bg-[#fff0d6] dark:bg-[#3a2e16]">
                <Flame className="h-4 w-4 fill-[#ff8a3d] text-[#ff8a3d]" /> {user.streakDays} ngày
              </Pill>
              <Pill className="bg-pink-soft">
                <Zap className="h-4 w-4 fill-pink text-pink" /> {user.todayXp} XP hôm nay
              </Pill>
              <Pill className="bg-gold-soft">
                <Coins className="h-4 w-4 text-gold" /> {user.coins} xu
              </Pill>
              <Pill className="bg-surface">
                <RankIcon id={rank.name} className="h-4 w-4 text-success" /> {rank.name} · Cấp {lp.level}
              </Pill>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
              <Link
                href={dueCount > 0 ? "/learn/review" : "/learn"}
                className="group inline-flex h-13 items-center gap-2 rounded-2xl border-2 border-line bg-pink px-6 font-display text-lg font-extrabold text-white shadow-brut transition-transform hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
              >
                {dueCount > 0 ? (
                  <>
                    <RotateCcw className="h-5 w-5" /> Ôn {dueCount} từ
                  </>
                ) : (
                  <>
                    Học bài mới <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </Link>
              <Link
                href="/speak"
                className="inline-flex h-13 items-center gap-2 rounded-2xl border-2 border-line bg-surface px-5 font-display font-bold shadow-brut-sm transition-transform hover:-translate-y-0.5"
              >
                <MessageCircleHeart className="h-5 w-5 text-pink" /> Nói chuyện với Miu
              </Link>
            </div>
          </div>

          <div className="relative order-first flex flex-col items-center max-md:mt-10 md:order-none" onPointerEnter={() => say("wave", tip, 2400)}>
            <Mascot
              mood={goalDone ? "happy" : "wave"}
              config={user.mascot}
              size={210}
              message={tip}
              bubbleSide="left"
              className="max-md:!h-[150px] max-md:!w-[136px]"
            />
            {/* little cloud to stand on */}
            <div className="-mt-6 h-8 w-48 rounded-[50%] max-md:-mt-4 max-md:h-6 max-md:w-32 bg-white shadow-[0_6px_0_rgba(0,0,0,0.06)] dark:bg-white/10" aria-hidden />
          </div>
        </div>
      </section>

      <SeasonCard />

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Daily quests */}
        <section className="card p-5 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold">Nhiệm vụ hôm nay</h2>
            <span className="chip bg-pink-faint text-xs">
              {quests.filter((q) => q.value >= q.total).length}/{quests.length} xong
            </span>
          </div>
          <ul className="mt-4 space-y-3">
            {quests.map((q, i) => {
              const done = q.value >= q.total;
              return (
                <motion.li key={q.label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}>
                  <Link
                    href={q.href}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border-2 border-line p-3 transition-transform hover:-translate-y-0.5",
                      done ? "bg-success-soft" : "bg-surface-2",
                    )}
                  >
                    <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-line", done ? "bg-success text-white" : "bg-surface text-pink")}>
                      <q.icon className="h-5 w-5" strokeWidth={2.5} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{q.label}</p>
                      <div className="mt-1.5 h-3 overflow-hidden rounded-full border-2 border-line bg-surface">
                        <motion.div
                          className={cn("h-full rounded-full", done ? "bg-success" : "bg-pink")}
                          initial={{ width: 0 }}
                          animate={{ width: `${(q.value / q.total) * 100}%` }}
                          transition={{ duration: 0.8, delay: 0.2 + i * 0.1 }}
                        />
                      </div>
                    </div>
                    <span
                      className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-line",
                        done ? "bg-success text-white" : "bg-surface text-muted",
                      )}
                    >
                      {done ? <Check className="h-5 w-5" strokeWidth={3} /> : <span className="tabular text-xs font-extrabold">{Math.round((q.value / q.total) * 100)}%</span>}
                    </span>
                  </Link>
                </motion.li>
              );
            })}
          </ul>
        </section>

        {/* Week streak */}
        <section className="card flex flex-col p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
              <Flame className={cn("h-6 w-6", user.streakDays > 0 ? "fill-[#ff8a3d] text-[#ff8a3d]" : "text-muted")} />
              Chuỗi {user.streakDays} ngày
            </h2>
            <span className="chip bg-gold-soft text-xs">Kỷ lục {Math.max(user.bestStreak, user.streakDays)}</span>
          </div>
          <div className="mt-5 grid grid-cols-7 gap-1.5" role="list" aria-label="Các ngày đã học trong tuần">
            {days.map((d, i) => {
              const today = i === days.length - 1;
              const active = d.xp > 0;
              return (
                <div key={d.date} role="listitem" aria-label={`${d.weekday}: ${d.xp} XP`} className="flex flex-col items-center gap-1.5">
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: i * 0.05, type: "spring", stiffness: 300, damping: 15 }}
                    className={cn(
                      "grid aspect-square w-full max-w-11 place-items-center rounded-full border-2 border-line text-lg",
                      active ? "bg-[#ffb36b]" : "bg-surface-2",
                      today && "ring-2 ring-pink ring-offset-2 ring-offset-surface",
                    )}
                  >
                    {active ? <Flame className="h-5 w-5 fill-white text-white" /> : <span className="h-2 w-2 rounded-full bg-line/20" />}
                  </motion.span>
                  <span className={cn("text-[11px] font-bold capitalize", today ? "text-pink" : "text-muted")}>{today ? "Nay" : d.weekday}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-auto pt-4 text-sm font-semibold text-ink-soft">
            {user.todayXp > 0 ? "Hôm nay bạn đã giữ lửa rồi, giỏi quá!" : "Học một bài nhỏ để giữ ngọn lửa hôm nay nhé."}
          </p>
        </section>
      </div>

      {/* Modules */}
      <section>
        <h2 className="mb-3 font-display text-xl font-extrabold">Hôm nay học gì nè?</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {MODULES.map((m, i) => (
            <motion.div key={m.href} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i }}>
              <Link
                href={m.href}
                className={cn("card group relative flex h-full flex-col overflow-hidden p-5 transition-transform hover:-translate-y-1 hover:shadow-brut-lg", m.card)}
              >
                <div className="flex items-start justify-between">
                  <span className={cn("grid h-12 w-12 place-items-center rounded-2xl border-2 border-line shadow-brut-sm", m.badge)}>
                    <m.icon className="h-6 w-6" strokeWidth={2.5} />
                  </span>
                  <div className="flex -space-x-3">
                    {"art" in m
                      ? m.art.map((src, k) => (
                          <span
                            key={src}
                            className="grid h-12 w-12 place-items-center rounded-full border-2 border-line bg-surface transition-transform group-hover:-translate-y-1"
                            style={{ transitionDelay: `${k * 50}ms` }}
                          >
                            <Image src={src} alt="" width={40} height={40} className="h-9 w-9 object-contain" />
                          </span>
                        ))
                      : m.icons.map((Icon: LucideIcon, k) => (
                          <span
                            key={k}
                            className="grid h-12 w-12 place-items-center rounded-full border-2 border-line bg-surface transition-transform group-hover:-translate-y-1"
                            style={{ transitionDelay: `${k * 50}ms` }}
                          >
                            <Icon className="h-5 w-5" strokeWidth={2.5} />
                          </span>
                        ))}
                  </div>
                </div>
                <h3 className="mt-4 font-display text-xl font-extrabold">{m.title}</h3>
                <p className="mt-1 flex-1 text-sm font-semibold text-ink-soft">{m.desc}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="chip bg-surface text-xs">{m.tag}</span>
                  <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-line bg-surface transition-transform group-hover:translate-x-1">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <MiniStat label="Từ đã học" value={learnedCount} icon={<BookOpen className="h-5 w-5" />} tint="bg-pink-faint" />
        <MiniStat label="Cần ôn" value={dueCount} icon={<RotateCcw className="h-5 w-5" />} href={dueCount > 0 ? "/learn/review" : undefined} tint="bg-[#fff0d6] dark:bg-[#3a2e16]" />
        <MiniStat label="Sổ tay" value={savedCount} icon={<NotebookPen className="h-5 w-5" />} href="/learn/notebook" tint="bg-[#ece4ff] dark:bg-[#2a2440]" />
        <MiniStat label="Tổng XP" value={user.xp} icon={<Zap className="h-5 w-5" />} href="/profile" tint="bg-[#dcf7ec] dark:bg-[#1c3329]" />
      </section>
    </div>
  );
}

function Pill({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("tabular inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-line px-3 text-sm font-extrabold", className)}>
      {children}
    </span>
  );
}

function Blob({ className }: { className: string }) {
  return <span className={cn("pointer-events-none absolute rounded-full", className)} aria-hidden />;
}

function Twinkles() {
  const items = [
    { x: "8%", y: "18%", d: 0 },
    { x: "46%", y: "10%", d: 0.6 },
    { x: "58%", y: "78%", d: 1.2 },
    { x: "92%", y: "62%", d: 0.3 },
  ];
  return (
    <>
      {items.map((t, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="pointer-events-none absolute text-lg text-[#ffcf33]"
          style={{ left: t.x, top: t.y }}
          animate={{ scale: [0.6, 1.1, 0.6], opacity: [0.4, 1, 0.4], rotate: [0, 20, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, delay: t.d }}
        >
          ✦
        </motion.span>
      ))}
    </>
  );
}

function MiniStat({ label, value, icon, href, tint }: { label: string; value: number; icon: React.ReactNode; href?: string; tint: string }) {
  const body = (
    <>
      <span className="grid h-9 w-9 place-items-center rounded-xl border-2 border-line bg-surface text-pink">{icon}</span>
      <p className="mt-2 font-display text-2xl font-extrabold tabular">{value.toLocaleString("vi-VN")}</p>
      <p className="text-sm font-semibold text-ink-soft">{label}</p>
    </>
  );
  const cls = cn("rounded-[1.25rem] border-2 border-line p-4", tint);
  return href ? (
    <Link href={href} className={cn(cls, "transition-transform hover:-translate-y-0.5")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
