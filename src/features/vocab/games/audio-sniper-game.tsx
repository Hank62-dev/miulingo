"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Crosshair, Volume2, X } from "lucide-react";
import { ComboBadge, GameHeader, GameResult, useGameFinish } from "@/features/progress/components/game-shell";
import { vocabImage, type Vocab } from "@/features/vocab/lib/vocab";
import { shuffle, cn } from "@/shared/lib/utils";
import { speak } from "@/shared/lib/speech";
import { sfx } from "@/shared/lib/sfx";
import { useUserStore } from "@/features/profile/store/useUserStore";

const QUESTIONS = 10;
const SECONDS = 5;

type Question = { target: Vocab; options: Vocab[] };

function buildQuestions(words: Vocab[]): Question[] {
  return shuffle(words)
    .slice(0, QUESTIONS)
    .map((target) => ({
      target,
      options: shuffle([target, ...shuffle(words.filter((w) => w.id !== target.id)).slice(0, 3)]),
    }));
}

export function AudioSniperGame({ words, exitHref, refId }: { words: Vocab[]; exitHref: string; refId?: string }) {
  const [seed, setSeed] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const questions = useMemo(() => buildQuestions(words), [words, seed]);
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(SECONDS);
  const [started, setStarted] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [done, setDone] = useState(false);
  const say = useUserStore((s) => s.say);
  const { result, finish, reset, mark, missed } = useGameFinish("audio_sniper", refId);
  const scoreRef = useRef(0);

  const q = questions[qi];
  const answered = picked !== null;

  const play = useCallback(() => {
    if (q) void speak(q.target.word, { audioUrl: q.target.audio_url, rate: 0.85 });
  }, [q]);

  // Each question: play the word, then the clock starts.
  useEffect(() => {
    if (!started || done || !q) return;
    play();
  }, [qi, started, done, q, play]);

  const next = useCallback(() => {
    if (qi + 1 >= questions.length) {
      setDone(true);
      void finish(scoreRef.current, questions.length);
    } else {
      setQi((i) => i + 1);
      setPicked(null);
      setTimeLeft(SECONDS);
    }
  }, [qi, questions.length, finish]);

  const answer = useCallback(
    (id: string) => {
      if (answered) return;
      setPicked(id);
      mark(q.target.id, id === q.target.id);
      if (id === q.target.id) {
        scoreRef.current += 1;
        setScore(scoreRef.current);
        const c = combo + 1;
        setCombo(c);
        setMaxCombo((m) => Math.max(m, c));
        sfx.correct();
        say("happy", c >= 3 ? `Headshot x${c}! 🎯` : "Chính xác, {ten} ơi!", 1000);
      } else {
        setCombo(0);
        sfx.wrong();
        say("sad", id === "timeout" ? "Hết giờ mất rồi, {ten} ơi!" : `Không sao đâu {ten}, là “${q.target.word}” cơ!`, 1400);
      }
      setTimeout(next, 1100);
    },
    [answered, q, combo, say, next, mark],
  );

  useEffect(() => {
    if (!started || answered || done) return;
    const t = setTimeout(() => {
      if (timeLeft <= 0.1) {
        answer("timeout");
        return;
      }
      setTimeLeft((x) => Math.round((x - 0.1) * 10) / 10);
      if (timeLeft <= 2.1 && Math.abs(timeLeft - Math.round(timeLeft)) < 0.05) sfx.tick();
    }, 100);
    return () => clearTimeout(t);
  }, [timeLeft, started, answered, done, answer]);

  useEffect(() => {
    if (!started || done) return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= 4 && q?.options[n - 1]) answer(q.options[n - 1].id);
      if (e.key === "r" || e.key === "R") play();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, done, q, answer, play]);

  if (done) {
    return (
      <GameResult
        missed={missed}
        score={score}
        total={questions.length}
        result={result}
        backHref={exitHref}
        stats={[
          { label: "Bắn trúng", value: `${score}/${questions.length}` },
          { label: "Combo cao nhất", value: `x${maxCombo}` },
        ]}
        onReplay={() => {
          setSeed((s) => s + 1);
          setQi(0);
          setPicked(null);
          setTimeLeft(SECONDS);
          scoreRef.current = 0;
          setScore(0);
          setCombo(0);
          setMaxCombo(0);
          setDone(false);
          reset();
        }}
      />
    );
  }

  if (!started) {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl border-2 border-line bg-obsidian text-white shadow-brut-pink dark:bg-white dark:text-obsidian">
          <Crosshair className="h-10 w-10" />
        </span>
        <h1 className="mt-5 font-display text-3xl font-extrabold">Bắn tỉa Âm thanh</h1>
        <p className="mt-2 text-ink-soft">
          Nghe từ tiếng Anh và chọn hình đúng trong <b>{SECONDS} giây</b>. Bật loa lên nhé! 🔊
        </p>
        <ul className="mt-4 space-y-1 text-sm font-semibold text-ink-soft">
          <li>Phím 1–4 để chọn · R để nghe lại</li>
        </ul>
        <button
          type="button"
          onClick={() => setStarted(true)}
          className="mt-6 h-14 w-full rounded-2xl border-2 border-line bg-pink font-display text-lg font-bold text-white shadow-brut active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          Sẵn sàng!
        </button>
      </div>
    );
  }

  const ratio = timeLeft / SECONDS;

  return (
    <div className="mx-auto max-w-2xl">
      <GameHeader
        exitHref={exitHref}
        progress={qi / questions.length}
        right={
          <div className="flex items-center gap-2">
            <ComboBadge combo={combo} />
            <span className="chip bg-surface tabular"><Crosshair className="h-4 w-4 text-pink" /> {score}</span>
          </div>
        }
      />

      <div className="flex flex-col items-center">
        <motion.button
          type="button"
          onClick={play}
          whileTap={{ scale: 0.9 }}
          className="relative grid h-28 w-28 place-items-center rounded-full border-2 border-line bg-pink text-white shadow-brut-lg"
          aria-label="Nghe lại"
        >
          <motion.span
            className="absolute inset-0 rounded-full border-4 border-pink"
            animate={{ scale: [1, 1.35], opacity: [0.7, 0] }}
            transition={{ duration: 1.4, repeat: Infinity }}
          />
          <Volume2 className="h-12 w-12" />
        </motion.button>
        <p className="mt-3 text-sm font-bold text-ink-soft">Bấm để nghe lại (R)</p>

        {/* Energy bar */}
        <div className="mt-5 w-full max-w-md">
          <div className="h-5 overflow-hidden rounded-full border-2 border-line bg-surface" role="timer" aria-label={`Còn ${Math.ceil(timeLeft)} giây`}>
            <div
              className={cn("h-full transition-[width] duration-100 ease-linear", ratio > 0.5 ? "bg-success" : ratio > 0.25 ? "bg-gold" : "bg-danger")}
              style={{ width: `${ratio * 100}%` }}
            />
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${seed}-${qi}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="mt-8 grid grid-cols-2 gap-3 sm:gap-4"
        >
          {q.options.map((o, i) => {
            const isTarget = o.id === q.target.id;
            const state = !answered ? "idle" : isTarget ? "right" : picked === o.id ? "wrong" : "dim";
            return (
              <motion.button
                key={o.id}
                type="button"
                disabled={answered}
                onClick={() => answer(o.id)}
                animate={state === "wrong" ? { x: [0, -8, 8, -6, 6, 0] } : state === "right" ? { scale: [1, 1.06, 1] } : {}}
                className={cn(
                  "relative flex flex-col items-center gap-2 rounded-2xl border-2 border-line p-4 font-display font-bold shadow-brut transition-colors",
                  state === "idle" && "bg-surface hover:bg-pink-faint",
                  state === "right" && "bg-success-soft",
                  state === "wrong" && "bg-danger-soft",
                  state === "dim" && "bg-surface opacity-50",
                )}
              >
                <ResultMark state={state} />
                <span className="absolute left-2 top-2 grid h-6 w-6 place-items-center rounded-lg border-2 border-line bg-surface text-xs">{i + 1}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={vocabImage(o)} alt="" className="h-16 w-16 sm:h-20 sm:w-20" />
                <span className="text-center leading-tight">{o.meaning_vi}</span>
                {answered && (isTarget || picked === o.id) && <span className="text-sm text-ink-soft">{o.word}</span>}
              </motion.button>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** Right and wrong are told by an icon too, not by colour alone. */
function ResultMark({ state }: { state: string }) {
  if (state !== "right" && state !== "wrong") return null;
  const Icon = state === "right" ? Check : X;
  return (
    <span className={cn("absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full border-2 border-line text-white", state === "right" ? "bg-success" : "bg-danger")} aria-label={state === "right" ? "Đúng" : "Sai"}>
      <Icon className="h-3.5 w-3.5" strokeWidth={3.5} />
    </span>
  );
}
