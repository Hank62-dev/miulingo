"use client";

import { useUser } from "./store-hydrator";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { Coins, Flame, Sparkles, Zap } from "lucide-react";
import { RankIcon } from "@/shared/ui/icons";
import { useUserStore } from "@/features/profile/store/useUserStore";
import { Mascot } from "@/features/mascot/components/mascot";
import { Button } from "@/shared/ui/button";
import { rankForLevel } from "@/features/progress/lib/level";
import { sfx } from "@/shared/lib/sfx";

const PINKS = ["#ff4d8d", "#ffe4ee", "#111111", "#f59e0b", "#ffffff"];

export function burstConfetti(power = 1) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  confetti({ particleCount: Math.round(90 * power), spread: 80, origin: { y: 0.65 }, colors: PINKS, scalar: 1.1 });
  setTimeout(() => confetti({ particleCount: Math.round(50 * power), angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors: PINKS }), 180);
  setTimeout(() => confetti({ particleCount: Math.round(50 * power), angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors: PINKS }), 300);
}

/** Shows +XP / +coins toasts, streak flame and the level-up celebration. */
export function RewardOverlay() {
  const reward = useUserStore((s) => s.reward);
  const clearReward = useUserStore((s) => s.clearReward);
  const mascot = useUser()?.mascot;
  const levelUp = useUserStore((s) => s.levelUp);
  const closeLevelUp = useUserStore((s) => s.closeLevelUp);

  useEffect(() => {
    if (!reward) return;
    if (reward.leveledUp) {
      sfx.levelUp();
      burstConfetti(1.4);
    } else if (reward.xpEarned > 0) {
      sfx.coin();
    }
    const t = setTimeout(clearReward, 3200);
    return () => clearTimeout(t);
  }, [reward, clearReward]);

  const rank = levelUp ? rankForLevel(levelUp.level) : null;

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4">
        <AnimatePresence>
          {reward && (reward.xpEarned > 0 || reward.streakIncreased) && (
            <motion.div
              key={reward.id}
              initial={{ y: -40, opacity: 0, scale: 0.8 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -30, opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
              className="flex items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 py-2.5 font-display font-extrabold shadow-brut"
              role="status"
            >
              {reward.xpEarned > 0 && (
                <span className="flex items-center gap-1 text-pink">
                  <Zap className="h-5 w-5 fill-pink" /> +{reward.xpEarned} XP
                </span>
              )}
              {reward.coinsEarned > 0 && (
                <span className="flex items-center gap-1 text-gold">
                  <Coins className="h-5 w-5" /> +{reward.coinsEarned}
                </span>
              )}
              {reward.streakIncreased && (
                <motion.span
                  className="flex items-center gap-1 rounded-xl bg-pink-soft px-2 py-0.5"
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ duration: 0.6, repeat: 2 }}
                >
                  <Flame className="h-5 w-5 fill-pink text-pink" /> {reward.streakDays} ngày!
                </motion.span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {levelUp && rank && (
          <motion.div
            className="fixed inset-0 z-[60] grid place-items-center bg-obsidian/60 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => closeLevelUp()}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="levelup-title"
              className="card relative w-full max-w-sm overflow-hidden p-8 text-center"
              initial={{ scale: 0.5, rotate: -8 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 18 }}
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                className="absolute inset-0 -z-0 opacity-30"
                style={{ background: "repeating-conic-gradient(from 0deg, var(--pink) 0deg 12deg, transparent 12deg 24deg)" }}
                animate={{ rotate: 360 }}
                transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
              />
              <div className="relative">
                <p className="chip mx-auto bg-gold-soft">
                  <Sparkles className="h-3.5 w-3.5" /> LÊN CẤP!
                </p>
                <div className="my-2 flex justify-center">
                  <Mascot mood="happy" config={mascot} size={150} track={false} />
                </div>
                <h2 id="levelup-title" className="font-display text-5xl font-extrabold">
                  Cấp {levelUp.level}
                </h2>
                <p className="mt-2 font-semibold text-ink-soft">
                  Danh hiệu: <RankIcon id={rank.name} className="inline h-5 w-5 align-[-3px] text-pink" /> <span className="text-ink">{rank.name}</span>
                </p>
                <Button className="mt-6 w-full" size="lg" onClick={() => closeLevelUp()} autoFocus>
                  Tuyệt vời!
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
