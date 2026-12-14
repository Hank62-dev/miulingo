"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Crown, Keyboard, Lightbulb, Shuffle, SkipForward } from "lucide-react";
import { ComboBadge, GameHeader, GameResult, useGameFinish } from "@/features/progress/components/game-shell";
import { Button } from "@/shared/ui/button";
import { SpeakButton } from "@/shared/components/speak-button";
import { findWordInSentence, vocabImage, type Vocab } from "@/features/vocab/lib/vocab";
import { shuffle, cn } from "@/shared/lib/utils";
import { speak } from "@/shared/lib/speech";
import { sfx } from "@/shared/lib/sfx";
import { useUserStore } from "@/features/profile/store/useUserStore";

const QUESTIONS = 8;

type Question = { vocab: Vocab; answer: string; before: string; after: string; tiles: { id: number; ch: string }[] };

function scramble(answer: string) {
  const letters = answer.toLowerCase().split("");
  let out = shuffle(letters);
  for (let i = 0; i < 5 && out.join("") === letters.join("") && letters.length > 1; i++) out = shuffle(letters);
  return out.map((ch, id) => ({ id, ch }));
}

function buildQuestions(words: Vocab[]): Question[] {
  return shuffle(words)
    .map((vocab) => {
      const sentence = vocab.example_en ?? "";
      const answer = findWordInSentence(vocab.word, sentence);
      if (!answer) return null;
      const at = sentence.indexOf(answer);
      return { vocab, answer, before: sentence.slice(0, at), after: sentence.slice(at + answer.length), tiles: scramble(answer) };
    })
    .filter((q): q is Question => q !== null)
    .slice(0, QUESTIONS);
}

export function ClozeGame({ words, exitHref, refId }: { words: Vocab[]; exitHref: string; refId?: string }) {
  const [seed, setSeed] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const questions = useMemo(() => buildQuestions(words), [words, seed]);
  const [qi, setQi] = useState(0);
  const [slots, setSlots] = useState<number[]>([]); // tile ids
  const [typed, setTyped] = useState("");
  const [typing, setTyping] = useState(false);
  const [hints, setHints] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [status, setStatus] = useState<"playing" | "right" | "wrong" | "revealed">("playing");
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [tileOrder, setTileOrder] = useState(0);
  const [done, setDone] = useState(false);
  const say = useUserStore((s) => s.say);
  const { result, finish, reset, mark, missed } = useGameFinish("context_cloze", refId);
  const inputRef = useRef<HTMLInputElement>(null);
  const scoreRef = useRef(0);

  const q = questions[qi];
  const tiles = useMemo(() => (q ? (tileOrder ? shuffle(q.tiles) : q.tiles) : []), [q, tileOrder]);
  const guess = typing ? typed.trim().toLowerCase() : slots.map((id) => q?.tiles[id].ch).join("");
  const target = q?.answer.toLowerCase() ?? "";

  useEffect(() => {
    if (typing) inputRef.current?.focus();
  }, [typing, qi]);

  const goNext = () => {
    if (qi + 1 >= questions.length) {
      setDone(true);
      void finish(scoreRef.current, questions.length);
      return;
    }
    setQi((i) => i + 1);
    setSlots([]);
    setTyped("");
    setHints(0);
    setAttempts(0);
    setStatus("playing");
    setTileOrder(0);
  };

  const check = (value: string) => {
    if (!q || status !== "playing") return;
    if (value === target) {
      setStatus("right");
      sfx.correct();
      void speak(q.vocab.example_en ?? q.answer, { rate: 0.95 });
      const clean = hints === 0 && attempts < 2;
      mark(q.vocab.id, clean);
      if (clean) {
        scoreRef.current += 1;
        setScore(scoreRef.current);
        setCombo((c) => c + 1);
      } else setCombo(0);
      say("happy", clean ? "{ten} chuẩn không cần chỉnh! 👑" : "Đúng rồi, {ten} ơi!", 1400);
    } else {
      sfx.wrong();
      setAttempts((a) => a + 1);
      setStatus("wrong");
      setCombo(0);
      say("thinking", "Gần đúng rồi, {ten} thử lại xem!", 1200);
      setTimeout(() => {
        setStatus("playing");
        setSlots([]);
        setTyped("");
      }, 650);
    }
  };

  // Places tiles and checks automatically once every slot is filled.
  const placeSlots = (next: number[]) => {
    setSlots(next);
    if (q && next.length === q.tiles.length) check(next.map((id) => q.tiles[id].ch).join(""));
  };

  const giveHint = () => {
    if (!q || status !== "playing") return;
    setHints((h) => h + 1);
    sfx.pop();
    if (typing) {
      setTyped(q.answer.slice(0, Math.min(typed.length + 1, q.answer.length)).toLowerCase());
      return;
    }
    // Place the next correct letter, keeping correct prefix.
    const prefix: number[] = [];
    const used = new Set<number>();
    for (let i = 0; i < slots.length; i++) {
      if (q.tiles[slots[i]].ch === target[i]) {
        prefix.push(slots[i]);
        used.add(slots[i]);
      } else break;
    }
    const needed = target[prefix.length];
    const tile = q.tiles.find((t) => t.ch === needed && !used.has(t.id));
    if (tile) placeSlots([...prefix, tile.id]);
  };

  const reveal = () => {
    if (!q) return;
    setStatus("revealed");
    setCombo(0);
    mark(q.vocab.id, false);
    const used = new Set<number>();
    setSlots(
      target.split("").map((ch) => {
        const t = q.tiles.find((x) => x.ch === ch && !used.has(x.id))!;
        used.add(t.id);
        return t.id;
      }),
    );
    setTyped(target);
    say("idle", `Đáp án: ${q.answer}`, 1600);
  };

  if (done || questions.length === 0) {
    return (
      <GameResult
        missed={missed}
        score={score}
        total={Math.max(questions.length, 1)}
        result={result}
        backHref={exitHref}
        stats={[{ label: "Câu hoàn hảo", value: `${score}/${questions.length}` }]}
        onReplay={() => {
          setSeed((s) => s + 1);
          setQi(0);
          setSlots([]);
          setTyped("");
          setHints(0);
          setAttempts(0);
          setStatus("playing");
          scoreRef.current = 0;
          setScore(0);
          setCombo(0);
          setDone(false);
          reset();
        }}
      />
    );
  }

  const finished = status === "right" || status === "revealed";

  return (
    <div className="mx-auto max-w-2xl">
      <GameHeader
        exitHref={exitHref}
        progress={qi / questions.length}
        right={
          <div className="flex items-center gap-2">
            <ComboBadge combo={combo} />
            <span className="chip bg-surface tabular"><Crown className="h-4 w-4 text-gold" /> {score}</span>
          </div>
        }
      />

      <AnimatePresence mode="wait">
        <motion.div key={`${seed}-${qi}`} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
          <div className="card p-6 sm:p-8">
            <div className="flex items-start gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vocabImage(q.vocab)} alt="" className="h-20 w-20 shrink-0 rounded-2xl border-2 border-line bg-pink-faint p-2" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-pink">Gợi ý nghĩa</p>
                <p className="font-display text-xl font-extrabold">{q.vocab.meaning_vi}</p>
                <p className="mt-1 text-sm text-ink-soft">{q.vocab.example_vi}</p>
              </div>
            </div>

            <p className="mt-6 text-xl font-semibold leading-relaxed sm:text-2xl">
              {q.before}
              <motion.span
                animate={status === "wrong" ? { x: [0, -8, 8, -6, 6, 0] } : status === "right" ? { scale: [1, 1.1, 1] } : {}}
                className={cn(
                  "mx-1 inline-flex min-w-[3ch] justify-center rounded-lg border-b-4 px-2 font-display font-extrabold",
                  finished ? "border-success bg-success-soft text-ink" : status === "wrong" ? "border-danger bg-danger-soft" : "border-pink bg-pink-faint text-pink",
                )}
              >
                {finished ? q.answer : guess ? guess : "_".repeat(q.answer.length).split("").join(" ")}
              </motion.span>
              {q.after}
            </p>
            {finished && (
              <div className="mt-3 flex items-center gap-2">
                <SpeakButton text={q.vocab.example_en ?? q.answer} size="sm" label="Nghe cả câu" />
                <span className="text-sm font-semibold text-ink-soft">Nghe cả câu</span>
              </div>
            )}
          </div>

          {!finished && (
            <div className="mt-6">
              {typing ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    check(typed.trim().toLowerCase());
                  }}
                  className="flex gap-3"
                >
                  <input
                    ref={inputRef}
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    className="h-14 flex-1 rounded-2xl border-2 border-line bg-surface px-4 font-display text-xl font-bold outline-none focus:shadow-brut-pink"
                    placeholder="Gõ từ còn thiếu…"
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    aria-label="Từ còn thiếu"
                  />
                  <Button type="submit" size="lg" disabled={!typed.trim()}>
                    Kiểm tra
                  </Button>
                </form>
              ) : (
                <>
                  <div className="mb-4 flex min-h-14 flex-wrap justify-center gap-2" aria-label="Chữ đã chọn">
                    {q.tiles.map((_, i) => {
                      const id = slots[i];
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => id !== undefined && setSlots(slots.filter((_, j) => j !== i))}
                          className={cn(
                            "grid h-12 w-11 place-items-center rounded-xl border-2 font-display text-xl font-extrabold",
                            id !== undefined ? "border-line bg-pink text-white shadow-brut-sm" : "border-dashed border-line/40 bg-transparent",
                          )}
                          aria-label={id !== undefined ? `Bỏ chữ ${q.tiles[id].ch}` : "Ô trống"}
                        >
                          {id !== undefined ? q.tiles[id].ch : ""}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {tiles.map((t) => {
                      const used = slots.includes(t.id);
                      return (
                        <motion.button
                          key={t.id}
                          layout
                          type="button"
                          disabled={used}
                          onClick={() => {
                            sfx.pop();
                            placeSlots([...slots, t.id]);
                          }}
                          className={cn(
                            "grid h-12 w-11 place-items-center rounded-xl border-2 border-line font-display text-xl font-extrabold shadow-brut-sm transition-opacity active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
                            used ? "opacity-20" : "bg-surface hover:bg-pink-faint",
                          )}
                        >
                          {t.ch}
                        </motion.button>
                      );
                    })}
                  </div>
                </>
              )}

              <div className="mt-6 flex flex-wrap justify-center gap-2">
                <Button variant="secondary" size="sm" onClick={giveHint}>
                  <Lightbulb className="h-4 w-4" /> Gợi ý
                </Button>
                {!typing && (
                  <Button variant="secondary" size="sm" onClick={() => setTileOrder((n) => n + 1)}>
                    <Shuffle className="h-4 w-4" /> Trộn
                  </Button>
                )}
                <Button variant="secondary" size="sm" onClick={() => setTyping((t) => !t)}>
                  <Keyboard className="h-4 w-4" /> {typing ? "Xếp chữ" : "Gõ phím"}
                </Button>
                <Button variant="ghost" size="sm" onClick={reveal}>
                  <SkipForward className="h-4 w-4" /> Xem đáp án
                </Button>
              </div>
            </div>
          )}

          {finished && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
              <Button size="lg" className="w-full" onClick={goNext} autoFocus>
                {qi + 1 >= questions.length ? "Xem kết quả" : "Câu tiếp theo"}
              </Button>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
