"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion } from "framer-motion";
import { Coins, Dumbbell, Loader2, X, Zap } from "lucide-react";
import { Mascot } from "@/features/mascot/components/mascot";
import type { MascotConfig } from "@/features/mascot/lib/mascot-data";
import type { ActivityResult } from "@/features/progress/actions";
import { clock, type CallLine } from "@/features/speak/lib/thread";
import { Button, buttonClass } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { Feedback } from "./feedback";

export type Reward = ActivityResult | "pending" | null;

/** How a call or a chat went: the score, what was earned, and every line with its remarks. */
export function SessionSheet({
  title,
  secs,
  score,
  lines,
  missions,
  reward,
  checking,
  lesson,
  onMark,
  mascot,
  onClose,
}: {
  title: string;
  secs?: number;
  score: number | null;
  lines: CallLine[];
  /** Tasks done, like "1/3"; left out when there were none. */
  missions?: string;
  reward: Reward;
  checking: boolean;
  /** The short lesson made from the mistakes of this talk, once they are stored. */
  lesson?: { session: string; count: number } | null;
  /** Marks the lines, when that has not worked yet. */
  onMark?: () => void;
  mascot?: MascotConfig;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    return () => back?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);
  const spoken = lines.filter((l) => l.role === "user").length;
  const fixes = lines.reduce((n, l) => n + (l.feedback?.corrections.length ?? 0), 0);

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[48] flex items-end justify-center bg-black/45 sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ y: 60 }}
        animate={{ y: 0 }}
        exit={{ y: 60 }}
        transition={{ type: "spring", stiffness: 420, damping: 36 }}
        className="flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-[1.75rem] bg-surface-solid sm:rounded-[1.75rem]"
      >
        <header className="flex items-center gap-3 px-5 pt-4">
          <h2 className="min-w-0 flex-1 truncate font-display text-lg font-extrabold">{title}</h2>
          <button ref={closeRef} type="button" onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-ink/5" aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-3">
          <div className="flex items-center gap-4">
            <Mascot mood={checking ? "thinking" : score !== null && score >= 65 ? "happy" : "idle"} config={mascot} size={96} className="shrink-0" />
            <div className="min-w-0">
              {checking ? (
                <p className="flex items-center gap-2 font-bold text-ink-soft">
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> Miu đang xem lại và chấm điểm…
                </p>
              ) : score !== null ? (
                <p className="font-display text-5xl font-extrabold leading-none tracking-tight">
                  {score}
                  <span className="ml-1.5 text-lg text-muted">điểm</span>
                </p>
              ) : onMark ? (
                <>
                  <p className="mb-2 font-semibold text-ink-soft">Cuộc gọi này chưa được chấm điểm.</p>
                  <Button size="sm" onClick={onMark}>
                    Chấm điểm
                  </Button>
                </>
              ) : (
                <p className="font-semibold text-ink-soft">Bạn chưa nói câu nào. Lần sau cứ nói thử một câu ngắn nhé.</p>
              )}
              <p className="tabular mt-2 text-sm font-semibold text-ink-soft">
                {secs !== undefined && `${clock(secs)} phút, `}
                {spoken} câu, {fixes} chỗ cần sửa{missions && `, nhiệm vụ ${missions}`}
              </p>
              {reward && (
                <p className="tabular mt-2 flex min-h-6 items-center gap-3 font-display font-extrabold">
                  {reward === "pending" ? (
                    <span className="text-sm text-muted">Đang cộng điểm…</span>
                  ) : reward.xp_earned > 0 ? (
                    <>
                      <span className="flex items-center gap-1">
                        <Zap className="h-4 w-4 fill-pink text-pink" /> +{reward.xp_earned} XP
                      </span>
                      <span className="flex items-center gap-1">
                        <Coins className="h-4 w-4 text-gold" /> +{reward.coins_earned}
                      </span>
                    </>
                  ) : (
                    <span className="text-sm text-muted">Luyện lại quá nhanh hoặc đã đủ XP hôm nay nên lượt này không cộng điểm.</span>
                  )}
                </p>
              )}
            </div>
          </div>

          {lesson && (
            <Link href={`/speak/loi-sai/${lesson.session}`} className={cn(buttonClass("primary", "lg"), "mt-5 w-full")}>
              <Dumbbell className="h-5 w-5" /> {lesson.count > 1 ? `Luyện lại ${lesson.count} lỗi vừa rồi` : "Luyện lại lỗi vừa rồi"}
            </Link>
          )}

          <ol className="mt-5 space-y-3">
            {lines.map((l, i) => (
              <li key={i} className={cn("flex flex-col gap-1.5", l.role === "user" ? "items-end" : "items-start")}>
                <p className={cn("max-w-[85%] rounded-2xl px-3.5 py-2 text-[15px] font-semibold", l.role === "user" ? "rounded-br-md bg-pink text-white" : "rounded-bl-md bg-surface-2")}>
                  {l.en || "(không nghe rõ)"}
                </p>
                {l.feedback && (
                  <div className="max-w-[92%]">
                    {/* Marks arrive after the sheet is open, so the key opens those that need a look. */}
                    <Feedback key={l.feedback.score} f={l.feedback} startOpen={l.feedback.corrections.length > 0} />
                  </div>
                )}
              </li>
            ))}
          </ol>
          {fixes > 0 && (
            <p className="mt-5 text-sm font-semibold text-ink-soft">
              Các lỗi này đã vào{" "}
              <Link href="/speak/loi-sai" className="font-extrabold text-pink-text underline underline-offset-2">
                Sổ lỗi sai
              </Link>{" "}
              để bạn luyện lại.
            </p>
          )}
        </div>
      </motion.section>
    </motion.div>,
    document.body,
  );
}
