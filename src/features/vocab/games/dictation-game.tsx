"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Lightbulb, PenLine, Snail, Volume2 } from "lucide-react";
import { ComboBadge, GameHeader, GameResult, useGameFinish } from "@/features/progress/components/game-shell";
import { Button } from "@/shared/ui/button";
import { vocabImage, type Vocab } from "@/features/vocab/lib/vocab";
import { compareSpelling, normalizeSpelling, type LetterMark } from "@/features/vocab/lib/spelling";
import { shuffle, cn } from "@/shared/lib/utils";
import { speak } from "@/shared/lib/speech";
import { sfx } from "@/shared/lib/sfx";
import { useUserStore } from "@/features/profile/store/useUserStore";

const QUESTIONS = 10;

/** Listen to a word, type it, and see exactly which letters were off. */
export function DictationGame({ words, exitHref, refId }: { words: Vocab[]; exitHref: string; refId?: string }) {
  const [seed, setSeed] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const questions = useMemo(() => shuffle(words).slice(0, QUESTIONS), [words, seed]);
  const [started, setStarted] = useState(false);
  const [qi, setQi] = useState(0);
  const [typed, setTyped] = useState("");
  const [hinted, setHinted] = useState(false);
  const [checked, setChecked] = useState<{ ok: boolean; marks: LetterMark[]; attempt: string } | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [done, setDone] = useState(false);
  const say = useUserStore((s) => s.say);
  const { result, finish, reset, mark, missed } = useGameFinish("dictation", refId);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const scoreRef = useRef(0);

  const w = questions[qi];

  const play = useCallback(
    (slow = false) => {
      if (w) void speak(w.word, { audioUrl: slow ? null : w.audio_url, rate: slow ? 0.55 : 0.85 });
    },
    [w],
  );

  // A new word: say it and put the cursor in the box.
  useEffect(() => {
    if (!started || done || !w) return;
    play();
    inputRef.current?.focus();
  }, [qi, started, done, w, play]);

  useEffect(() => {
    if (checked) nextRef.current?.focus();
  }, [checked]);

  function check() {
    if (!w || checked || !typed.trim()) return;
    const ok = normalizeSpelling(typed) === normalizeSpelling(w.word);
    const clean = ok && !hinted;
    setChecked({ ok, marks: compareSpelling(typed, w.word), attempt: typed });
    mark(w.id, clean);
    if (clean) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      const c = combo + 1;
      setCombo(c);
      setMaxCombo((m) => Math.max(m, c));
      sfx.correct();
      say("happy", c >= 3 ? `{ten} chép chuẩn x${c}! ✍️` : "{ten} chép chuẩn từng chữ!", 1200);
    } else {
      setCombo(0);
      if (ok) {
        sfx.correct();
        say("idle", "Đúng rồi {ten}, lần sau thử không cần gợi ý nhé!", 1600);
      } else {
        sfx.wrong();
        say("sad", "Không sao đâu {ten}, xem chữ đỏ để biết sai ở đâu nhé.", 1600);
      }
    }
  }

  function next() {
    if (qi + 1 >= questions.length) {
      setDone(true);
      void finish(scoreRef.current, questions.length);
      return;
    }
    setQi((i) => i + 1);
    setTyped("");
    setHinted(false);
    setChecked(null);
  }

  if (done || questions.length === 0) {
    return (
      <GameResult
        missed={missed}
        score={score}
        total={Math.max(questions.length, 1)}
        result={result}
        backHref={exitHref}
        stats={[
          { label: "Chép đúng", value: `${score}/${questions.length}` },
          { label: "Chuỗi dài nhất", value: `x${maxCombo}` },
        ]}
        onReplay={() => {
          setSeed((s) => s + 1);
          setQi(0);
          setTyped("");
          setHinted(false);
          setChecked(null);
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
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl border-2 border-line bg-[#ece4ff] text-[#7a5cf0] shadow-brut-pink dark:bg-[#2a2440] dark:text-[#b7a3ff]">
          <PenLine className="h-10 w-10" />
        </span>
        <h1 className="mt-5 font-display text-3xl font-extrabold">Nghe chép chính tả</h1>
        <p className="mt-2 text-ink-soft">
          Nghe từ tiếng Anh rồi gõ lại cho đúng. Chữ nào sai sẽ hiện màu đỏ. Bật loa lên nhé!
        </p>
        <ul className="mt-4 space-y-1 text-sm font-semibold text-ink-soft">
          <li>Enter để kiểm tra và sang từ tiếp</li>
          <li>Dùng gợi ý thì từ đó không được tính điểm</li>
        </ul>
        <button
          type="button"
          onClick={() => setStarted(true)}
          className="mt-6 h-14 w-full rounded-2xl border-2 border-line bg-pink font-display text-lg font-bold text-white shadow-brut active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          Bắt đầu
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <GameHeader
        exitHref={exitHref}
        progress={qi / questions.length}
        right={
          <div className="flex items-center gap-2">
            <ComboBadge combo={combo} />
            <span className="chip bg-surface tabular">
              <PenLine className="h-4 w-4 text-pink" /> {score}
            </span>
          </div>
        }
      />

      <AnimatePresence mode="wait">
        <motion.div key={`${seed}-${qi}`} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-3">
              <motion.button
                type="button"
                onClick={() => play()}
                whileTap={{ scale: 0.9 }}
                className="grid h-24 w-24 place-items-center rounded-full border-2 border-line bg-pink text-white shadow-brut-lg"
                aria-label="Nghe lại"
              >
                <Volume2 className="h-11 w-11" />
              </motion.button>
              <motion.button
                type="button"
                onClick={() => play(true)}
                whileTap={{ scale: 0.9 }}
                className="grid h-14 w-14 place-items-center rounded-full border-2 border-line bg-surface shadow-brut-sm"
                aria-label="Nghe chậm"
                title="Nghe chậm"
              >
                <Snail className="h-6 w-6" />
              </motion.button>
            </div>
            <p className="mt-3 text-sm font-bold text-ink-soft">Bấm loa để nghe lại, con ốc để nghe chậm</p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (checked) next();
              else check();
            }}
            className="mt-7"
          >
            {checked ? (
              <div className="rounded-2xl border-2 border-line bg-surface p-5 text-center" aria-live="polite">
                <p className="font-display text-3xl font-extrabold tracking-wide sm:text-4xl" aria-label={`Đáp án: ${w.word}`}>
                  {checked.marks.map((m, i) => (
                    <span key={i} className={cn(m.ch === " " ? "mx-1" : m.ok ? "text-success" : "rounded bg-danger-soft text-danger")}>
                      {m.ch}
                    </span>
                  ))}
                </p>
                {!checked.ok && (
                  <p className="mt-2 text-sm font-semibold text-ink-soft">
                    Bạn gõ: <span className="line-through decoration-danger decoration-2">{checked.attempt}</span>
                  </p>
                )}
                <div className="mt-4 flex items-center justify-center gap-3 text-left">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={vocabImage(w)} alt="" className="h-14 w-14 shrink-0 rounded-xl bg-pink-faint p-1.5" />
                  <div>
                    <p className="font-bold">{w.meaning_vi}</p>
                    <p className="text-sm text-muted">{w.phonetic}</p>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <input
                  ref={inputRef}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  className="h-16 w-full rounded-2xl border-2 border-line bg-surface px-5 text-center font-display text-2xl font-bold outline-none focus:shadow-brut-pink"
                  placeholder="Gõ từ bạn nghe được…"
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="done"
                  aria-label="Từ bạn nghe được"
                />
                {hinted && (
                  <p className="mt-3 text-center font-semibold text-ink-soft">
                    Nghĩa: <b className="text-ink">{w.meaning_vi}</b> · bắt đầu bằng chữ <b className="text-pink">{w.word.charAt(0)}</b>, {w.word.length} ký tự
                  </p>
                )}
              </>
            )}

            <div className="mt-5 flex gap-3">
              {!checked && (
                <Button type="button" variant="secondary" size="lg" onClick={() => setHinted(true)} disabled={hinted}>
                  <Lightbulb className="h-5 w-5" /> Gợi ý
                </Button>
              )}
              {checked ? (
                <Button ref={nextRef} type="submit" size="lg" className="flex-1">
                  {qi + 1 >= questions.length ? "Xem kết quả" : "Từ tiếp theo"} <ArrowRight className="h-5 w-5" />
                </Button>
              ) : (
                <Button type="submit" size="lg" className="flex-1" disabled={!typed.trim()}>
                  Kiểm tra
                </Button>
              )}
            </div>
          </form>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
