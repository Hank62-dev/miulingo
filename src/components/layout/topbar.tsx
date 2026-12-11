"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Coins, Flame } from "lucide-react";
import { useUserStore } from "@/store/useUserStore";
import { levelProgress } from "@/lib/level";
import { ThemeToggle } from "@/components/theme-toggle";
import { SeasonPicker } from "@/components/season/season";
import { Logo } from "./logo";
import { cn } from "@/lib/utils";

export function Topbar() {
  const user = useUserStore((s) => s.user);
  if (!user) return null;
  const lp = levelProgress(user.xp);

  return (
    <header className="sticky top-0 z-30 border-b-2 border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-3 lg:px-8">
        <Link href="/home" className="lg:hidden" aria-label="Trang chủ">
          <Logo compact />
        </Link>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <Stat
            href="/profile"
            className={user.streakDays > 0 ? "bg-pink-soft" : "bg-surface"}
            label={`Chuỗi ${user.streakDays} ngày`}
            icon={<Flame className={cn("h-5 w-5", user.streakDays > 0 ? "fill-pink text-pink" : "text-muted")} />}
            value={user.streakDays}
          />
          <Stat href="/shop" className="bg-gold-soft" label={`${user.coins} xu`} icon={<Coins className="h-5 w-5 text-gold" />} value={user.coins} />
          <Link
            href="/profile"
            className="hidden items-center gap-2 rounded-2xl border-2 border-line bg-surface py-1 pl-1 pr-3 shadow-brut-sm sm:flex"
            aria-label={`Cấp ${lp.level}, ${lp.current}/${lp.needed} XP`}
          >
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-obsidian font-display text-sm font-extrabold text-white dark:bg-pink">
              {lp.level}
            </span>
            <span className="w-24">
              <span className="block text-[11px] font-bold leading-none text-ink-soft tabular">
                {lp.current}/{lp.needed} XP
              </span>
              <span className="mt-1 block h-2 overflow-hidden rounded-full border border-line bg-surface">
                <motion.span className="block h-full bg-pink" animate={{ width: `${lp.ratio * 100}%` }} />
              </span>
            </span>
          </Link>
          <SeasonPicker />
          <ThemeToggle className="lg:hidden" />
        </div>
      </div>
    </header>
  );
}

function Stat({ href, icon, value, label, className }: { href: string; icon: React.ReactNode; value: number; label: string; className?: string }) {
  return (
    <Link
      href={href}
      title={label}
      aria-label={label}
      className={cn("flex h-10 items-center gap-1.5 rounded-2xl border-2 border-line px-3 font-display font-extrabold shadow-brut-sm", className)}
    >
      {icon}
      <span className="relative inline-flex overflow-hidden tabular">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={value} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }}>
            {value}
          </motion.span>
        </AnimatePresence>
      </span>
    </Link>
  );
}
