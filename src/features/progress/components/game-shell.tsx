"use client";

import { useUser } from "@/features/shell/components/store-hydrator";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Coins, Flame, RotateCcw, Star, X, Zap } from "lucide-react";
import { ProgressBar } from "@/shared/ui/progress-bar";
import { Button, buttonClass } from "@/shared/ui/button";
import { Mascot } from "@/features/mascot/components/mascot";
import { burstConfetti } from "@/features/shell/components/reward-overlay";
import { useRecordActivity } from "@/features/progress/lib/use-record-activity";
import type { ActivityInput, ActivityResult } from "@/features/progress/actions";
import { recordAnswers } from "@/features/vocab/actions";
import { sfx } from "@/shared/lib/sfx";
import { cn } from "@/shared/lib/utils";
import { personalize } from "@/shared/lib/call-name";

export function GameHeader({ exitHref, progress, right }: { exitHref: string; progress: number; right?: ReactNode }) {
  return (
    <div className="mb-6 flex items-center gap-3 sm:gap-4">
      <Link
        href={exitHref}
        className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-line bg-surface shadow-brut-sm after:absolute after:-inset-1 after:content-[''] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
        aria-label="Thoát màn chơi"
      >
        <X className="h-5 w-5" />
      </Link>
      <ProgressBar value={progress} className="flex-1" label="Tiến độ màn chơi" />
      {right}
    </div>
  );
}

export function ComboBadge({ combo }: { combo: number }) {
  if (combo < 2) return null;
  return (
    <motion.span
      key={combo}
      initial={{ scale: 1.6, rotate: -10 }}
      animate={{ scale: 1, rotate: 0 }}
      className="chip shrink-0 bg-gold text-obsidian"
    >
      <Flame className="h-4 w-4 fill-current" /> x{combo}
    </motion.span>
  );
}

/** Reports the result once and remembers what the server awarded. */
export function useGameFinish(activity: ActivityInput["activity"], refId?: string) {
  const record = useRecordActivity();
  const sent = useRef(false);
  const [result, setResult] = useState<ActivityResult | null | "pending">(null);
  // Words missed this round (they go to "Từ yếu"), shown on the result screen.
  const [missed, setMissed] = useState(0);
  // Per word: was it ever missed this round? A single miss is enough to count it.
  const answers = useRef(new Map<string, boolean>());

  /** Notes an answer for a word (a miss sticks for the round). */
  const mark = useCallback((vocabId: string, ok: boolean) => {
    if (answers.current.get(vocabId) === false) return;
    answers.current.set(vocabId, ok);
  }, []);

  const finish = useCallback(
    async (score: number, total: number) => {
      if (sent.current) return;
      sent.current = true;
      setResult("pending");
      const list = [...answers.current].map(([id, ok]) => ({ id, ok }));
      setMissed(list.filter((a) => !a.ok).length);
      if (list.length) void recordAnswers(list);
      const r = await record({ activity, score, total, refId });
      setResult(r);
    },
    [activity, record, refId],
  );

  const reset = useCallback(() => {
    sent.current = false;
    answers.current = new Map();
    setResult(null);
    setMissed(0);
  }, []);

  return { result, finish, reset, mark, missed };
}

export function GameResult({
  score,
  total,
  result,
  stats = [],
  onReplay,
  backHref,
  title,
  missed = 0,
}: {
  score: number;
  total: number;
  result: ActivityResult | null | "pending";
  stats?: { label: string; value: string | number }[];
  onReplay: () => void;
  backHref: string;
  title?: string;
  /** Words missed this round: the screen ends on a way to practise them. */
  missed?: number;
}) {
  const user = useUser();
  const mascot = user?.mascot;
  const ratio = total ? score / total : 0;
  const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : ratio > 0 ? 1 : 0;
  useEffect(() => {
    if (stars >= 2) {
      sfx.win();
      burstConfetti(stars === 3 ? 1.2 : 0.6);
    }
    // Celebrate once, when the result screen appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const heading = personalize(
    title ?? (stars === 3 ? "Xuất sắc quá, {ten} ơi!" : stars === 2 ? "{ten} làm tốt lắm!" : stars === 1 ? "Cố lên nào {ten}!" : "Thử lại nhé {ten}!"),
    user?.displayName,
  );

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
      className="card mx-auto max-w-md p-8 text-center"
    >
      <div className="flex justify-center">
        <Mascot mood={stars >= 2 ? "happy" : stars === 1 ? "idle" : "sad"} config={mascot} size={130} track={false} />
      </div>
      <div className="mt-2 flex justify-center gap-2" aria-label={`${stars} trên 3 sao`}>
        {[1, 2, 3].map((i) => (
          <motion.span
            key={i}
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.2 + i * 0.15, type: "spring", stiffness: 300, damping: 12 }}
          >
            <Star className={cn("h-10 w-10", i <= stars ? "fill-gold text-obsidian" : "text-line/20")} strokeWidth={2} />
          </motion.span>
        ))}
      </div>
      <h2 className="mt-3 font-display text-3xl font-extrabold">{heading}</h2>
      <p className="mt-1 font-semibold text-ink-soft">
        Đúng {score}/{total} · {Math.round(ratio * 100)}%
      </p>

      {stats.length > 0 && (
        <dl className="mt-5 grid grid-cols-2 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border-2 border-line bg-surface-2 p-3">
              <dt className="text-xs font-bold text-ink-soft">{s.label}</dt>
              <dd className="font-display text-xl font-extrabold tabular">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-5 flex min-h-12 items-center justify-center gap-3 font-display text-lg font-extrabold">
        {result === "pending" && <span className="text-muted">Đang cộng điểm…</span>}
        {result && result !== "pending" && (
          <>
            <span className="flex items-center gap-1 rounded-xl border-2 border-line bg-pink-soft px-3 py-1.5">
              <Zap className="h-5 w-5 fill-pink text-pink" /> +{result.xp_earned} XP
            </span>
            <span className="flex items-center gap-1 rounded-xl border-2 border-line bg-gold-soft px-3 py-1.5">
              <Coins className="h-5 w-5 text-gold" /> +{result.coins_earned}
            </span>
          </>
        )}
      </div>
      {result && result !== "pending" && result.xp_earned === 0 && (
        <p className="mt-2 text-xs font-semibold text-muted">Chơi lại quá nhanh hoặc đã đạt giới hạn XP hôm nay nên lượt này không cộng điểm.</p>
      )}

      {/* End on the next small step, not on the score (people remember how a session ends). */}
      {missed > 0 ? (
        <Link
          href="/learn/tu-yeu"
          className="mt-5 flex items-center gap-3 rounded-2xl border-2 border-dashed border-pink/60 bg-pink-faint p-3 text-left hover:border-pink dark:bg-white/[0.04]"
        >
          <RotateCcw className="h-5 w-5 shrink-0 text-pink" />
          <span className="min-w-0 flex-1 text-sm font-semibold text-ink-soft">
            <b className="text-ink">{missed} từ chưa chắc</b> đã vào mục Từ yếu. Ôn lại ngay khi còn nhớ nhé.
          </span>
          <span className="shrink-0 text-sm font-extrabold text-pink">Ôn ngay</span>
        </Link>
      ) : (
        total > 0 && score >= total && <p className="mt-5 text-sm font-bold text-success">Không sai câu nào, bạn đang tiến bộ rất tốt!</p>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Link href={backHref} className={buttonClass("secondary", "lg")}>
          Xong
        </Link>
        <Button size="lg" className="max-sm:px-3" onClick={onReplay}>
          <RotateCcw className="h-5 w-5" /> <span className="whitespace-nowrap">Chơi lại</span>
        </Button>
      </div>
    </motion.div>
  );
}
