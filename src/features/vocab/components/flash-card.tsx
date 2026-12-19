"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Keyboard } from "lucide-react";
import { SpeakButton } from "@/shared/components/speak-button";
import { previewLabel, type Rating } from "@/features/vocab/lib/sm2";
import { findWordInSentence, POS_VI, vocabImage, type ReviewCard } from "@/features/vocab/lib/vocab";
import { normalizeSpelling } from "@/features/vocab/lib/spelling";
import { speak } from "@/shared/lib/speech";
import { sfx } from "@/shared/lib/sfx";
import { cn } from "@/shared/lib/utils";

const RATINGS: { id: Rating; label: string; key: string; cls: string }[] = [
  { id: "again", label: "Quên", key: "1", cls: "bg-danger text-white" },
  { id: "hard", label: "Khó", key: "2", cls: "bg-gold-soft text-ink" },
  { id: "good", label: "Tốt", key: "3", cls: "bg-success text-white" },
  { id: "easy", label: "Dễ", key: "4", cls: "bg-pink text-white" },
];

/** The sentence a word was saved from, with the word marked, or left out when it is the question. */
function InContext({ word, sentence, hide }: { word: string; sentence: string; hide?: boolean }) {
  const whole = sentence.toLowerCase().indexOf(word.toLowerCase());
  // A saved phrase is looked for as it is; a single word also in its other forms (walk, walked).
  const found = word.includes(" ") ? (whole >= 0 ? sentence.slice(whole, whole + word.length) : null) : findWordInSentence(word, sentence);
  if (!found) return hide ? null : <>“{sentence}”</>;
  const at = word.includes(" ") ? whole : sentence.search(new RegExp(`\\b${found}\\b`));
  return (
    <>
      “{sentence.slice(0, at)}
      {hide ? (
        <span className="inline-block w-16 border-b-4 border-dashed border-pink align-baseline" role="img" aria-label="từ cần điền" />
      ) : (
        <mark className="rounded-md bg-pink-soft px-1 text-ink">{found}</mark>
      )}
      {sentence.slice(at + found.length)}”
    </>
  );
}

/**
 * One flashcard: recall, flip, then say honestly how well it was remembered.
 * Remount it (with a key) for each new card.
 */
export function FlashCard({
  card,
  typeCard = false,
  saved,
  onRate: rate,
}: {
  card: ReviewCard;
  /** Ask to type the word from its meaning before flipping. */
  typeCard?: boolean;
  /** A word saved by the learner: it comes back in the sentence it was met in. */
  saved?: { source: string | null };
  onRate: (rating: Rating) => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const [typed, setTyped] = useState("");
  const [typedOk, setTypedOk] = useState<boolean | null>(null);

  useEffect(() => {
    // A typing card would give the answer away by speaking it; it speaks once checked.
    if (!typeCard) void speak(card.word, { audioUrl: card.audio_url });
  }, [card, typeCard]);

  const flip = useCallback(() => {
    if (typeCard && typedOk === null) return;
    sfx.flip();
    setFlipped((f) => !f);
  }, [typeCard, typedOk]);

  const checkTyped = (giveUp = false) => {
    if (typedOk !== null) return;
    const ok = !giveUp && normalizeSpelling(typed) === normalizeSpelling(card.word);
    setTypedOk(ok);
    if (ok) sfx.correct();
    else sfx.wrong();
    void speak(card.word, { audioUrl: card.audio_url });
    sfx.flip();
    setFlipped(true);
  };

  useEffect(() => {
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
  }, [flip, rate, flipped]);

  const previews = useMemo(
    () => Object.fromEntries(RATINGS.map((r) => [r.id, previewLabel({ repetition: card.repetition, intervalDays: card.intervalDays, easeFactor: card.easeFactor }, r.id)])),
    [card],
  );

  return (
    <div className="mx-auto max-w-xl">
      <div className="[perspective:1400px]">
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
              {saved ? (
                card.example_en && (
                  <p className="px-2 text-lg font-semibold leading-snug" lang="en">
                    <InContext word={card.word} sentence={card.example_en} hide />
                  </p>
                )
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={vocabImage(card)} alt="" className="h-24 w-24 sm:h-28 sm:w-28" />
              )}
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
            <span className="absolute left-4 top-4 chip bg-surface-2">{saved ? "Từ sổ tay" : "Mặt trước"}</span>
            {saved ? (
              card.example_en && (
                <p className="mb-2 px-2 text-center text-xl font-semibold leading-snug" lang="en">
                  <InContext word={card.word} sentence={card.example_en} />
                </p>
              )
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={vocabImage(card)} alt="" className="h-32 w-32 drop-shadow-[3px_4px_0_rgba(0,0,0,0.12)] sm:h-40 sm:w-40" />
            )}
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
                {card.example_vi && <p className="mt-1 text-sm text-ink-soft">{card.example_vi}</p>}
                {saved?.source && <p className="mt-1 text-xs font-semibold text-muted">Bạn lưu từ: {saved.source}</p>}
              </div>
            )}
          </div>
        </motion.div>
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
