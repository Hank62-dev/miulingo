"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Keyboard } from "lucide-react";
import { GameHeader, GameResult, useGameFinish } from "@/features/progress/components/game-shell";
import { SpeakButton } from "@/shared/components/speak-button";
import { saveReview } from "@/features/vocab/actions";
import { previewLabel, type Rating } from "@/features/vocab/lib/sm2";
import { POS_VI, vocabImage, type ReviewCard } from "@/features/vocab/lib/vocab";
import { normalizeSpelling } from "@/features/vocab/lib/spelling";
import { speak } from "@/shared/lib/speech";
import { sfx } from "@/shared/lib/sfx";
import { useUserStore } from "@/features/profile/store/useUserStore";
import { cn } from "@/shared/lib/utils";

const RATINGS: { id: Rating; label: string; key: string; cls: string }[] = [
  { id: "again", label: "Quên", key: "1", cls: "bg-danger text-white" },
  { id: "hard", label: "Khó", key: "2", cls: "bg-gold-soft text-ink" },
  { id: "good", label: "Tốt", key: "3", cls: "bg-success text-white" },
  { id: "easy", label: "Dễ", key: "4", cls: "bg-pink text-white" },
];

const PRAISE = ["{ten} giỏi quá!", "Nhớ lâu ghê, {ten}!", "Chuẩn luôn {ten} ơi!", "Tuyệt vời quá, {ten} ơi!"];

export function FlashcardGame({ cards, exitHref, refId }: { cards: ReviewCard[]; exitHref: string; refId?: string }) {
  const [queue, setQueue] = useState(cards);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [requeued, setRequeued] = useState<Set<string>>(new Set());
  const [remembered, setRemembered] = useState(0);
  const [done, setDone] = useState(false);
  const say = useUserStore((s) => s.say);
  const { result, finish, reset } = useGameFinish("flashcard", refId);

  const card = queue[index];
  const uniqueTotal = cards.length;
  // Every third card asks to type the word from its meaning first: recalling it beats recognising it.
  const typeCard = index % 3 === 2;
  const [typed, setTyped] = useState("");
  const [typedOk, setTypedOk] = useState<boolean | null>(null);

  useEffect(() => {
    // A typing card would give the answer away by speaking it; it speaks once checked.
    if (card && !done && !typeCard) void speak(card.word, { audioUrl: card.audio_url });
  }, [card, done, typeCard]);

  const flip = useCallback(() => {
    if (typeCard && typedOk === null) return;
    sfx.flip();
    setFlipped((f) => !f);
  }, [typeCard, typedOk]);

  const checkTyped = (giveUp = false) => {
    if (!card || typedOk !== null) return;
    const ok = !giveUp && normalizeSpelling(typed) === normalizeSpelling(card.word);
    setTypedOk(ok);
    if (ok) sfx.correct();
    else sfx.wrong();
    void speak(card.word, { audioUrl: card.audio_url });
    sfx.flip();
    setFlipped(true);
  };

  const rate = useCallback(
    (rating: Rating) => {
      if (!card || !flipped) return;
      void saveReview(card.id, rating);
      let nextQueue = queue;
      if (rating === "again") {
        sfx.wrong();
        say("sad", "Không sao đâu {ten}, lát ôn lại nhé!", 1600);
        if (!requeued.has(card.id)) {
          nextQueue = [...queue, card];
          setQueue(nextQueue);
          setRequeued(new Set(requeued).add(card.id));
        }
      } else {
        sfx.correct();
        if (!requeued.has(card.id)) setRemembered((r) => r + 1);
        if (rating !== "hard") say("happy", PRAISE[Math.floor(Math.random() * PRAISE.length)], 1400);
      }
      setFlipped(false);
      setTyped("");
      setTypedOk(null);
      if (index + 1 >= nextQueue.length) {
        setDone(true);
        const score = remembered + (rating !== "again" && !requeued.has(card.id) ? 1 : 0);
        // XP follows how many cards were reviewed; accuracy is shown on the result screen.
        void finish(uniqueTotal, uniqueTotal);
        if (score === uniqueTotal) say("happy", "{ten} nhớ hết luôn! 🎉", 2500);
      } else {
        setTimeout(() => setIndex((i) => i + 1), 120);
      }
    },
    [card, flipped, queue, index, requeued, remembered, say, finish, uniqueTotal],
  );

  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        flip();
      }
      const r = RATINGS.find((x) => x.key === e.key);
      if (r && flipped) rate(r.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flip, rate, flipped, done]);

  const previews = useMemo(
    () =>
      card
        ? Object.fromEntries(
            RATINGS.map((r) => [r.id, previewLabel({ repetition: card.repetition, intervalDays: card.intervalDays, easeFactor: card.easeFactor }, r.id)]),
          )
        : {},
    [card],
  );

  if (done) {
    return (
      <GameResult
        score={remembered}
        total={uniqueTotal}
        result={result}
        backHref={exitHref}
        title={remembered === uniqueTotal ? "{ten} nhớ hết rồi!" : undefined}
        stats={[
          { label: "Thẻ đã ôn", value: uniqueTotal },
          { label: "Cần ôn lại", value: requeued.size },
        ]}
        onReplay={() => {
          setQueue(cards);
          setIndex(0);
          setRequeued(new Set());
          setRemembered(0);
          setFlipped(false);
          setTyped("");
          setTypedOk(null);
          setDone(false);
          reset();
        }}
      />
    );
  }

  if (!card) return null;

  return (
    <div className="mx-auto max-w-xl">
      <GameHeader
        exitHref={exitHref}
        progress={index / queue.length}
        right={
          <span className="chip shrink-0 bg-surface tabular">
            {Math.min(index + 1, queue.length)}/{queue.length}
          </span>
        }
      />

      <div className="[perspective:1400px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${card.id}-${index}`}
            initial={{ x: 80, opacity: 0, rotate: 4 }}
            animate={{ x: 0, opacity: 1, rotate: 0 }}
            exit={{ x: -80, opacity: 0, rotate: -4 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
          >
            <motion.div
              className="relative h-[380px] w-full cursor-pointer [transform-style:preserve-3d] sm:h-[420px]"
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ type: "spring", stiffness: 180, damping: 20 }}
              onClick={flip}
              role="button"
              tabIndex={0}
              aria-label={flipped ? "Mặt sau thẻ, bấm để lật lại" : "Mặt trước thẻ, bấm để lật"}
            >
              {/* Front: the word, or on a typing card its meaning and a box to type it */}
              {typeCard ? (
                <div className="card absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center [backface-visibility:hidden]" onClick={(e) => e.stopPropagation()}>
                  <span className="absolute left-4 top-4 chip bg-pink-faint text-pink">Gõ từ</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={vocabImage(card)} alt="" className="h-24 w-24 sm:h-28 sm:w-28" />
                  <p className="text-sm font-bold italic text-ink-soft">{card.part_of_speech ? POS_VI[card.part_of_speech] ?? card.part_of_speech : ""}</p>
                  <p className="font-display text-3xl font-extrabold text-pink">{card.meaning_vi}</p>
                  <form
                    className="mt-2 flex w-full max-w-sm gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (typed.trim()) checkTyped();
                    }}
                  >
                    <input
                      autoFocus
                      value={typed}
                      onChange={(e) => setTyped(e.target.value)}
                      placeholder="Từ tiếng Anh là…"
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      aria-label="Gõ từ tiếng Anh"
                      className="h-12 min-w-0 flex-1 rounded-2xl border-2 border-line bg-surface px-4 text-center font-display text-lg font-bold outline-none focus:shadow-brut-pink"
                    />
                    <button type="submit" disabled={!typed.trim()} className="h-12 rounded-2xl border-2 border-line bg-pink px-4 font-display font-extrabold text-white disabled:opacity-50">
                      Kiểm tra
                    </button>
                  </form>
                  <button type="button" onClick={() => checkTyped(true)} className="text-sm font-bold text-ink-soft underline-offset-2 hover:underline">
                    Chịu, lật thẻ xem
                  </button>
                </div>
              ) : (
              <div className="card absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 [backface-visibility:hidden]">
                <span className="absolute left-4 top-4 chip bg-surface-2">Mặt trước</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={vocabImage(card)} alt="" className="h-32 w-32 drop-shadow-[3px_4px_0_rgba(0,0,0,0.12)] sm:h-40 sm:w-40" />
                <p className="font-display text-4xl font-extrabold sm:text-5xl">{card.word}</p>
                <div className="flex items-center gap-3">
                  <span className="text-lg text-ink-soft">{card.phonetic}</span>
                  <SpeakButton text={card.word} audioUrl={card.audio_url} size="sm" />
                </div>
                <p className="absolute bottom-4 text-xs font-bold text-muted">Chạm hoặc nhấn Space để lật</p>
              </div>
              )}

              {/* Back */}
              <div className="card absolute inset-0 flex flex-col items-center justify-center gap-3 bg-pink-faint p-6 text-center [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <span className="absolute left-4 top-4 chip bg-surface">Mặt sau</span>
                {typedOk !== null && (
                  <span className={cn("absolute right-4 top-4 chip block max-w-[55%] truncate text-white", typedOk ? "bg-success" : "bg-danger")}>
                    {typedOk ? "Gõ đúng!" : typed.trim() ? `Bạn gõ: ${typed.trim()}` : "Chưa nhớ ra"}
                  </span>
                )}
                <p className="text-sm font-bold italic text-ink-soft">{card.part_of_speech ? POS_VI[card.part_of_speech] ?? card.part_of_speech : ""}</p>
                <p className="font-display text-3xl font-extrabold text-pink sm:text-4xl">{card.meaning_vi}</p>
                <p className="font-display text-lg font-bold">{card.word}</p>
                {card.example_en && (
                  <div className="mt-2 w-full rounded-2xl border-2 border-line bg-surface p-4 text-left">
                    <div className="flex items-start gap-2">
                      <p className="flex-1 font-semibold">“{card.example_en}”</p>
                      <SpeakButton text={card.example_en} size="sm" rate={0.9} label="Nghe câu ví dụ" />
                    </div>
                    <p className="mt-1 text-sm text-ink-soft">{card.example_vi}</p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-6 min-h-[88px]">
        <AnimatePresence mode="wait">
          {flipped ? (
            <motion.div key="rate" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid grid-cols-4 gap-2 sm:gap-3">
              {RATINGS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => rate(r.id)}
                  className={cn(
                    "flex h-[72px] flex-col items-center justify-center rounded-2xl border-2 border-line font-display font-extrabold shadow-brut transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none",
                    r.cls,
                    typedOk === false && r.id === "again" && "ring-4 ring-danger/40",
                  )}
                >
                  <span className="text-lg">{r.label}</span>
                  <span className="text-xs font-bold opacity-80">{previews[r.id]}</span>
                </button>
              ))}
            </motion.div>
          ) : typeCard && typedOk === null ? null : (
            <motion.button
              key="flip"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              type="button"
              onClick={flip}
              className="h-14 w-full rounded-2xl border-2 border-line bg-obsidian font-display text-lg font-bold text-white shadow-brut-pink transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none dark:bg-white dark:text-obsidian"
            >
              Lật thẻ xem nghĩa
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      <p className="mt-4 hidden items-center justify-center gap-2 text-xs font-semibold text-muted sm:flex">
        <Keyboard className="h-4 w-4" /> Space: lật thẻ · 1 Quên · 2 Khó · 3 Tốt · 4 Dễ
      </p>
    </div>
  );
}
