"use client";

import { useUser } from "@/features/shell/components/store-hydrator";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Check, Clapperboard, Coins, Flame, Headphones, MessageCircleHeart, MessagesSquare, Mic, PenLine, Play, RotateCcw, Sparkles, Timer, Zap, type LucideIcon } from "lucide-react";
import { RankIcon } from "@/shared/ui/icons";
import { Tilt } from "@/shared/ui/tilt";
import { SeasonCard } from "@/features/seasons/components/season";
import { Mascot } from "@/features/mascot/components/mascot";
import { useUserStore } from "@/features/profile/store/useUserStore";
import { burstConfetti } from "@/features/shell/components/reward-overlay";
import { levelProgress, rankForLevel } from "@/features/progress/lib/level";
import { cn } from "@/shared/lib/utils";
import { personalize } from "@/shared/lib/call-name";
import { TodayCard } from "@/features/plan/components/today-card";
import { taskHref } from "@/features/plan/lib/tasks";
import type { TodayPlan } from "@/features/plan/lib/plan-data";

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
    tag: "Miu AI",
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
  plan,
}: {
  welcome: boolean;
  days: Day[];
  dueCount: number;
  learnedCount: number;
  savedCount: number;
  plan: TodayPlan;
}) {
  const user = useUser()!;
  const say = useUserStore((s) => s.say);
  const goalRatio = Math.min(user.todayXp / user.dailyGoalXp, 1);
  const goalDone = goalRatio >= 1;
  const lp = levelProgress(user.xp);
  const rank = rankForLevel(lp.level);

  const planLeft = plan.state === "active" ? plan.tasks.filter((t) => !t.done_at).length : 0;
  // One obvious next step: the plan's next open task, else due reviews, else a new lesson.
  const next = plan.state === "active" ? [...plan.tasks, ...plan.behind].find((t) => !t.done_at) ?? null : null;
  const planToday = plan.state === "active" && (plan.tasks.length > 0 || plan.behind.length > 0);
  const tip = personalize(
    plan.state === "active" && plan.reviewWeek
      ? `Tuần ${plan.reviewWeek} xong rồi, xem lại cùng Miu nha {ten}!`
      : planLeft > 0
        ? `{ten} ơi, lộ trình hôm nay còn ${planLeft} việc nè!`
        : goalDone
      ? "{ten} xong mục tiêu hôm nay rồi! 🎉"
      : dueCount > 0
        ? `{ten} ơi, có ${dueCount} thẻ cần ôn nè!`
        : user.streakDays === 0
          ? "Bắt đầu chuỗi ngày học nào {ten}!"
          : "Học tiếp thôi {ten} ơi! 💪",
    user.displayName,
  );

  useEffect(() => {
    if (welcome) {
      burstConfetti();
      say("happy", "Chào {ten}! Mình là Miu 🐾", 4000);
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
      label: dueCount > 0 ? `Ôn ${dueCount} thẻ đến hạn` : "Không còn gì cần ôn",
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

  const xpLeft = Math.max(user.dailyGoalXp - user.todayXp, 0);
  const doneQuests = quests.filter((q) => q.value >= q.total).length;

  return (
    <div className="space-y-9 md:space-y-10">
      {/* Greeting: open layout, Miu peeks in beside the headline */}
      <section className="relative">
        <span className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full md:-right-10 md:-top-16 md:h-[30rem] md:w-[30rem] bg-[radial-gradient(circle,#ffd0e1_0%,transparent_68%)] opacity-80 dark:bg-[radial-gradient(circle,rgba(255,92,154,0.22)_0%,transparent_68%)]" aria-hidden />
        <div className="relative flex items-start gap-3 md:gap-10">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 font-display text-sm font-bold text-pink">
              <Sparkles className="h-4 w-4" /> {greeting()}
            </p>
            <h1 className="mt-1.5 font-display text-[2.1rem] font-extrabold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
              Hi, {user.displayName}!
            </h1>

            {/* Daily goal as a thin meter instead of a boxed stat */}
            <div className="mt-4 max-w-md">
              <div className="flex items-baseline justify-between text-sm font-bold">
                <span className="text-ink-soft">
                  {goalDone ? "Đã đạt mục tiêu hôm nay" : xpLeft <= 35 ? `Còn ${xpLeft} XP, khoảng một bài nữa là xong!` : `Còn ${xpLeft} XP tới mục tiêu`}
                </span>
                <span className="tabular">
                  {user.todayXp}/{user.dailyGoalXp}
                </span>
              </div>
              <div className="mt-1.5 h-3 overflow-hidden rounded-full border-2 border-line bg-surface">
                <motion.div
                  className="h-full rounded-full bg-pink"
                  initial={{ width: 0 }}
                  animate={{ width: `${goalRatio * 100}%` }}
                  transition={{ type: "spring", stiffness: 120, damping: 20, delay: 0.15 }}
                />
              </div>
              <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-bold text-ink-soft">
                <span className="inline-flex items-center gap-1">
                  <Flame className="h-4 w-4 fill-[#ff8a3d] text-[#ff8a3d]" /> {user.streakDays} ngày
                </span>
                <span className="inline-flex items-center gap-1">
                  <Coins className="h-4 w-4 text-gold" /> {user.coins} xu
                </span>
                <span className="inline-flex items-center gap-1">
                  <RankIcon id={rank.name} className="h-4 w-4 text-success" /> {rank.name}, cấp {lp.level}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => say("happy", tip, 2400)}
            // On wider screens Miu stands tall and reaches down beside the buttons, filling the right side.
            className="relative -mr-2 shrink-0 max-md:mt-14 md:-mb-32 md:mr-4 md:mt-2 lg:-mb-40"
            aria-label="Chạm vào Miu"
          >
            <Mascot
              mood={goalDone ? "happy" : "wave"}
              config={user.mascot}
              size={340}
              message={tip}
              bubbleSide="left"
              className="max-md:!h-[112px] max-md:!w-[102px] md:max-lg:!h-[260px] md:max-lg:!w-[236px]"
            />
          </button>
        </div>

        <div className="relative mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href={next ? taskHref(next) : dueCount > 0 ? "/learn/review" : "/learn"}
            className="key-3d inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-pink px-7 py-2 font-display text-lg font-extrabold text-white sm:w-auto"
          >
            {next ? (
              <>
                <Play className="h-5 w-5 shrink-0 fill-current" strokeWidth={2.5} />
                <span className="min-w-0 text-left leading-tight">
                  <span className="block truncate">Tiếp tục: {next.title}</span>
                  <span className="block text-sm font-bold text-white/85">khoảng {next.minutes} phút</span>
                </span>
              </>
            ) : dueCount > 0 ? (
              <>
                <RotateCcw className="h-5 w-5" strokeWidth={2.75} /> Ôn {dueCount} thẻ đến hạn
              </>
            ) : (
              <>
                <BookOpen className="h-5 w-5" strokeWidth={2.75} /> Học bài mới
              </>
            )}
          </Link>
          <div className="flex items-center justify-center gap-1">
            <Link
              href="/learn/5-phut"
              className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border-2 border-line bg-surface px-4 font-display font-extrabold shadow-brut-sm transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none max-sm:flex-1 max-sm:px-2"
            >
              <Timer className="h-5 w-5 text-pink" strokeWidth={2.5} /> Học 5 phút
            </Link>
            <Link
              href="/speak"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl whitespace-nowrap px-4 font-display font-extrabold text-ink-soft max-sm:flex-1 max-sm:px-2 hover:bg-surface/70 hover:text-ink"
            >
              <MessageCircleHeart className="h-5 w-5 text-pink" strokeWidth={2.5} /> Nói chuyện với Miu
            </Link>
          </div>
        </div>
      </section>

      <SeasonCard />

      <div className="grid gap-9 lg:grid-cols-5 lg:gap-10">
        {/* Daily quests: a plain list, rows separated by hairlines */}
        {/* With a plan, its list for today is the one to-do list; the daily quests only show without one. */}
        {planToday ? (
          <TodayCard plan={plan} className="min-w-0 lg:col-span-3" />
        ) : (
        <section className="lg:col-span-3">
          <SectionTitle title="Nhiệm vụ hôm nay" aside={`${doneQuests}/${quests.length} xong`} />
          <ul className="mt-2 divide-y-2 divide-line/10">
            {quests.map((q) => {
              const done = q.value >= q.total;
              const pct = Math.round((q.value / q.total) * 100);
              return (
                <li key={q.label}>
                  <Link href={q.href} className="group flex items-center gap-3.5 py-3.5 active:opacity-70">
                    <span
                      className={cn(
                        "grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-line transition-transform group-active:scale-90",
                        done ? "bg-success text-white" : "bg-pink-faint text-pink",
                      )}
                    >
                      {done ? <Check className="h-5 w-5" strokeWidth={3} /> : <q.icon className="h-5 w-5" strokeWidth={2.5} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn("font-bold", done && "text-ink-soft line-through decoration-2")}>{q.label}</p>
                      {!done && (
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line/10">
                          <div className="h-full rounded-full bg-pink" style={{ width: `${pct}%` }} />
                        </div>
                      )}
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
        )}

        {/* Week streak: seven flames in a row, no box */}
        <section className="lg:col-span-2">
          <SectionTitle title={`Chuỗi ${user.streakDays} ngày`} aside={`Kỷ lục ${Math.max(user.bestStreak, user.streakDays)}`} />
          <div className="mt-4 grid grid-cols-7 gap-1.5" role="list" aria-label="Các ngày đã học trong tuần">
            {days.map((d, i) => {
              const today = i === days.length - 1;
              const active = d.xp > 0;
              return (
                <div key={d.date} role="listitem" aria-label={`${d.weekday}: ${d.xp} XP`} className="flex flex-col items-center gap-1.5">
                  <span
                    className={cn(
                      "grid aspect-square w-full max-w-11 place-items-center rounded-full border-2",
                      active ? "border-line bg-[#ff9f4a]" : "border-dashed border-line/30",
                      today && !active && "border-solid border-pink",
                    )}
                  >
                    {active && <Flame className="h-5 w-5 fill-white text-white" />}
                  </span>
                  <span className={cn("text-xs font-bold capitalize", today ? "text-pink" : "text-muted")}>{today ? "Nay" : d.weekday}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-sm font-semibold text-ink-soft">
            {user.todayXp > 0 ? personalize("Hôm nay {ten} đã giữ lửa rồi, giỏi quá!", user.displayName) : "Học một bài nhỏ để giữ ngọn lửa hôm nay nhé."}
          </p>
          <Link href="/shop" className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-bold text-ink-soft hover:text-ink">
            <span aria-hidden>🧊</span> {user.streakFreezes > 0 ? `${user.streakFreezes} ngày nghỉ phép: lỡ một ngày vẫn giữ chuỗi` : "Hết ngày nghỉ phép, mua thêm ở Cửa hàng"}
          </Link>
        </section>
      </div>

      {/* No plan for today: invite to make one (or show the plan's rest day / ending). */}
      {!planToday && <TodayCard plan={plan} />}

      {/* Modules: the only blocks on the page, because they are things to tap */}
      <section>
        <SectionTitle title="Tự chọn phần để học" />
        <div className="-mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
          {MODULES.map((m) => (
            <Tilt key={m.href} className="w-[78%] shrink-0 snap-start rounded-[1.6rem] sm:w-auto">
              <Link href={m.href} className={cn("key-3d group flex h-full flex-col rounded-[1.6rem] p-5", m.card)}>
                <div className="flex items-start justify-between" style={{ transform: "translateZ(30px)" }}>
                  <span className={cn("grid h-12 w-12 place-items-center rounded-2xl border-2 border-line", m.badge)}>
                    <m.icon className="h-6 w-6" strokeWidth={2.5} />
                  </span>
                  <div className="flex -space-x-2.5">
                    {"art" in m
                      ? m.art.map((src) => (
                          <span key={src} className="grid h-10 w-10 place-items-center rounded-full border-2 border-line bg-surface">
                            <Image src={src} alt="" width={36} height={36} className="h-7 w-7 object-contain" />
                          </span>
                        ))
                      : m.icons.map((Icon: LucideIcon, k) => (
                          <span key={k} className="grid h-10 w-10 place-items-center rounded-full border-2 border-line bg-surface">
                            <Icon className="h-4 w-4" strokeWidth={2.5} />
                          </span>
                        ))}
                  </div>
                </div>
                <h3 className="mt-5 font-display text-xl font-extrabold" style={{ transform: "translateZ(20px)" }}>
                  {m.title}
                </h3>
                <p className="mt-1 flex-1 text-sm font-semibold text-ink-soft">{m.desc}</p>
                <span className="mt-4 text-xs font-extrabold text-ink-soft">{m.tag}</span>
              </Link>
            </Tilt>
          ))}
        </div>
      </section>

      {/* Totals as a quiet row of numbers */}
      <section className="grid grid-cols-4 gap-2 border-t-2 border-line/10 pt-6 text-center sm:text-left">
        <Stat label="Từ đã học" value={learnedCount} href="/learn" />
        <Stat label="Cần ôn" value={dueCount} href={dueCount > 0 ? "/learn/review" : undefined} highlight={dueCount > 0} />
        <Stat label="Sổ tay" value={savedCount} href="/learn/notebook" />
        <Stat label="Tổng XP" value={user.xp} href="/profile" />
      </section>
    </div>
  );
}

function SectionTitle({ title, aside }: { title: string; aside?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="font-display text-xl font-extrabold tracking-tight">{title}</h2>
      {aside && <span className="text-sm font-bold text-muted">{aside}</span>}
    </div>
  );
}

function Stat({ label, value, href, highlight }: { label: string; value: number; href?: string; highlight?: boolean }) {
  const body = (
    <>
      <p className={cn("tabular font-display text-2xl font-extrabold sm:text-3xl", highlight && "text-pink")}>{value.toLocaleString("vi-VN")}</p>
      <p className="text-xs font-bold text-muted sm:text-sm">{label}</p>
    </>
  );
  return href ? (
    <Link href={href} className="rounded-xl py-1 transition-opacity active:opacity-60">
      {body}
    </Link>
  ) : (
    <div className="py-1">{body}</div>
  );
}
