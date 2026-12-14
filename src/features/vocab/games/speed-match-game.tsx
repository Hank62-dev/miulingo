"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Timer } from "lucide-react";
import { ComboBadge, GameHeader, GameResult, useGameFinish } from "@/features/progress/components/game-shell";
import { vocabImage, type Vocab } from "@/features/vocab/lib/vocab";
import { shuffle, cn } from "@/shared/lib/utils";
import { speak } from "@/shared/lib/speech";
import { sfx } from "@/shared/lib/sfx";
import { useUserStore } from "@/features/profile/store/useUserStore";

const PAIRS_PER_ROUND = 5;
const MAX_WORDS = 10;

type Round = { left: Vocab[]; right: Vocab[] };

function buildRounds(words: Vocab[]): Round[] {
  const picked = shuffle(words).slice(0, MAX_WORDS);
  const rounds: Round[] = [];
  for (let i = 0; i < picked.length; i += PAIRS_PER_ROUND) {
    const chunk = picked.slice(i, i + PAIRS_PER_ROUND);
    rounds.push({ left: shuffle(chunk), right: shuffle(chunk) });
  }
  return rounds;
}

function useElapsed(running: boolean) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  return [secs, () => setSecs(0)] as const;
}

export function SpeedMatchGame({ words, exitHref, refId }: { words: Vocab[]; exitHref: string; refId?: string }) {
  const [seed, setSeed] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const rounds = useMemo(() => buildRounds(words), [words, seed]);
  const total = rounds.reduce((n, r) => n + r.left.length, 0);

  const [roundIdx, setRoundIdx] = useState(0);
  const [left, setLeft] = useState<string | null>(null);
  const [right, setRight] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<[string, string] | null>(null);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [done, setDone] = useState(false);
  const [elapsed, resetElapsed] = useElapsed(!done);
  const say = useUserStore((s) => s.say);
  const { result, finish, reset, mark, missed: missedWords } = useGameFinish("speed_match", refId);

  const round = rounds[roundIdx];

  const tryMatch = (l: string | null, r: string | null) => {
    setLeft(l);
    setRight(r);
    if (!l || !r) return;
    if (l === r) {
      mark(l, true);
      const nextCombo = combo + 1;
      sfx.correct();
      if (nextCombo >= 2) sfx.combo(nextCombo);
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      if (nextCombo === 3) say("happy", "Combo x3! {ten} nhanh quá 🔥", 1200);
      if (nextCombo === 5) say("happy", "{ten} không thể cản nổi!", 1400);
      const nextMatched = new Set(matched).add(l);
      setMatched(nextMatched);
      setLeft(null);
      setRight(null);
      if (round.left.every((w) => nextMatched.has(w.id))) {
        setTimeout(() => {
          if (roundIdx + 1 < rounds.length) {
            setRoundIdx((x) => x + 1);
          } else {
            setDone(true);
            void finish(total - missed.size, total);
          }
        }, 450);
      }
    } else {
      sfx.wrong();
      mark(l, false);
      setWrong([l, r]);
      setCombo(0);
      setMissed(new Set(missed).add(l).add(r));
      say("sad", "Sai rồi, {ten} thử lại nhé!", 1000);
      setTimeout(() => {
        setWrong(null);
        setLeft(null);
        setRight(null);
      }, 500);
    }
  };

  if (done) {
    return (
      <GameResult
        missed={missedWords}
        score={total - missed.size}
        total={total}
        result={result}
        backHref={exitHref}
        stats={[
          { label: "Thời gian", value: `${elapsed}s` },
          { label: "Combo cao nhất", value: `x${maxCombo}` },
        ]}
        onReplay={() => {
          setSeed((s) => s + 1);
          setRoundIdx(0);
          setMatched(new Set());
          setMissed(new Set());
          setCombo(0);
          setMaxCombo(0);
          setDone(false);
          resetElapsed();
          reset();
        }}
      />
    );
  }

  const tileBase =
    "relative flex min-h-[72px] w-full items-center gap-3 rounded-2xl border-2 border-line px-4 py-3 text-left font-display font-bold shadow-brut-sm transition-colors";

  return (
    <div className="mx-auto max-w-3xl">
      <GameHeader
        exitHref={exitHref}
        progress={matched.size / total}
        right={
          <div className="flex items-center gap-2">
            <ComboBadge combo={combo} />
            <span className="chip bg-surface tabular">
              <Timer className="h-3.5 w-3.5" /> {elapsed}s
            </span>
          </div>
        }
      />
      <div className="mb-5 text-center">
        <p className="font-display text-sm font-bold uppercase tracking-wider text-pink">
          Vòng {roundIdx + 1}/{rounds.length}
        </p>
        <h1 className="font-display text-2xl font-extrabold">Nối từ với nghĩa đúng</h1>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${seed}-${roundIdx}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="grid grid-cols-2 gap-3 sm:gap-5"
        >
          <ul className="space-y-3">
            {round.left.map((w) => {
              const isMatched = matched.has(w.id);
              const isWrong = wrong?.[0] === w.id;
              return (
                <li key={w.id}>
                  <motion.button
                    type="button"
                    disabled={isMatched}
                    onClick={() => {
                      sfx.pop();
                      void speak(w.word);
                      if (!wrong) tryMatch(w.id, right);
                    }}
                    animate={isMatched ? { scale: [1, 1.08, 0.96], opacity: 0.35 } : isWrong ? { x: [0, -8, 8, -6, 6, 0] } : { scale: 1, opacity: 1 }}
                    className={cn(
                      tileBase,
                      "justify-center text-lg",
                      isMatched ? "border-success bg-success-soft shadow-none" : left === w.id ? "bg-pink text-white" : "bg-surface hover:bg-pink-faint",
                      isWrong && "bg-danger text-white",
                    )}
                    aria-pressed={left === w.id}
                  >
                    {w.word}
                  </motion.button>
                </li>
              );
            })}
          </ul>
          <ul className="space-y-3">
            {round.right.map((w) => {
              const isMatched = matched.has(w.id);
              const isWrong = wrong?.[1] === w.id;
              return (
                <li key={w.id}>
                  <motion.button
                    type="button"
                    disabled={isMatched}
                    onClick={() => {
                      sfx.pop();
                      if (!wrong) tryMatch(left, w.id);
                    }}
                    animate={isMatched ? { scale: [1, 1.08, 0.96], opacity: 0.35 } : isWrong ? { x: [0, 8, -8, 6, -6, 0] } : { scale: 1, opacity: 1 }}
                    className={cn(
                      tileBase,
                      "text-[15px]",
                      isMatched ? "border-success bg-success-soft shadow-none" : right === w.id ? "bg-obsidian text-white dark:bg-white dark:text-obsidian" : "bg-surface hover:bg-pink-faint",
                      isWrong && "bg-danger text-white",
                    )}
                    aria-pressed={right === w.id}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={vocabImage(w)} alt="" className="h-10 w-10 shrink-0" />
                    <span className="leading-tight">{w.meaning_vi}</span>
                  </motion.button>
                </li>
              );
            })}
          </ul>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
