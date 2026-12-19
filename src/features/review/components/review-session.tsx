"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Volume2 } from "lucide-react";
import { GameHeader, GameResult, useGameFinish } from "@/features/progress/components/game-shell";
import { useUserStore } from "@/features/profile/store/useUserStore";
import { MistakeCard } from "@/features/speak/components/mistake-card";
import { saveNoteReview, saveReview } from "@/features/vocab/actions";
import { FlashCard } from "@/features/vocab/components/flash-card";
import type { Rating } from "@/features/vocab/lib/sm2";
import { SayLine } from "@/features/watch/components/say-line";
import type { HeardResult } from "@/features/watch/lib/heard";
import type { PracticeLine, ReviewItem } from "@/features/review/lib/items";
import { Button } from "@/shared/ui/button";
import { sfx } from "@/shared/lib/sfx";
import { speak } from "@/shared/lib/speech";
import { ListenCard } from "./listen-card";

const PRAISE = ["{ten} giỏi quá!", "Nhớ lâu ghê, {ten}!", "Chuẩn luôn {ten} ơi!", "Tuyệt vời quá, {ten} ơi!"];
/** Saying most of a line clearly is good enough to move on. */
const SAID_WELL = 0.7;

/**
 * A run of mixed cards. Used for deck flashcards, for the daily review of everything that is due,
 * and for the five-minute lesson. A card that was missed comes back once at the end.
 */
export function ReviewSession({
  items: initial,
  exitHref,
  refId,
  quick = false,
  empty = null,
}: {
  items: ReviewItem[];
  exitHref: string;
  refId?: string;
  /** The five-minute lesson: rewarded like a mixed game instead of a card review. */
  quick?: boolean;
  /** Shown when there was nothing to do from the start. */
  empty?: ReactNode;
}) {
  // Saving an answer refreshes the page behind this session, so the list is fixed when it starts.
  const [items] = useState(initial);
  const [queue, setQueue] = useState(items);
  const [index, setIndex] = useState(0);
  const [again, setAgain] = useState<Set<string>>(new Set());
  const [right, setRight] = useState(0);
  const [run, setRun] = useState(0);
  const answered = useRef(-1);
  const say = useUserStore((s) => s.say);
  const total = items.length;
  const asMix = quick && total >= 8;
  const { result, finish, reset } = useGameFinish(asMix ? "mix" : "flashcard", refId);

  const item = queue[index];

  const done = useCallback(
    (ok: boolean) => {
      const first = !again.has(item.id);
      let length = queue.length;
      if (!ok && first) {
        setAgain(new Set(again).add(item.id));
        if (item.kind !== "listen" && item.kind !== "say") {
          setQueue([...queue, item]);
          length++;
        }
      }
      const score = right + (ok && first ? 1 : 0);
      setRight(score);
      setIndex(index + 1);
      if (index + 1 < length) return;
      // Reviews earn by the number of cards; the accuracy is shown on the result screen.
      void finish(asMix ? score : total, total);
      if (score === total) say("happy", "{ten} làm đúng hết luôn! 🎉", 2500);
    },
    [again, asMix, finish, index, item, queue, right, say, total],
  );

  const rate = useCallback(
    (rating: Rating) => {
      // A card sliding away can still be tapped; only its first rating counts.
      if (answered.current === index) return;
      answered.current = index;
      if (item.kind === "word") void saveReview(item.id, rating);
      else if (item.kind === "note") void saveNoteReview(item.id, rating);
      if (rating === "again") {
        sfx.wrong();
        say("sad", "Không sao đâu {ten}, lát ôn lại nhé!", 1600);
      } else {
        sfx.correct();
        if (rating !== "hard") say("happy", PRAISE[Math.floor(Math.random() * PRAISE.length)], 1400);
      }
      done(rating !== "again");
    },
    [done, index, item, say],
  );

  if (total === 0) return empty;

  if (!item) {
    return (
      <GameResult
        score={right}
        total={total}
        result={result}
        backHref={exitHref}
        title={right === total ? (quick ? "{ten} xong bài 5 phút rồi!" : "{ten} nhớ hết rồi!") : undefined}
        stats={[
          { label: quick ? "Câu đã làm" : "Thẻ đã ôn", value: total },
          { label: "Cần ôn lại", value: again.size },
        ]}
        onReplay={() => {
          setQueue(items);
          setIndex(0);
          setAgain(new Set());
          setRight(0);
          setRun((r) => r + 1);
          answered.current = -1;
          reset();
        }}
      />
    );
  }

  const last = index + 1 >= queue.length;

  return (
    <div className="mx-auto max-w-xl">
      <GameHeader
        exitHref={exitHref}
        progress={index / queue.length}
        right={
          <span className="chip shrink-0 bg-surface tabular">
            {index + 1}/{queue.length}
          </span>
        }
      />
      <AnimatePresence mode="wait">
        <motion.div
          key={`${run}-${index}`}
          initial={{ x: 80, opacity: 0, rotate: 2 }}
          animate={{ x: 0, opacity: 1, rotate: 0 }}
          exit={{ x: -80, opacity: 0, rotate: -2 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
        >
          {item.kind === "word" || item.kind === "note" ? (
            // Every third card asks to type the word from its meaning first: recalling it beats recognising it.
            <FlashCard card={item.card} typeCard={index % 3 === 2} saved={item.kind === "note" ? { source: item.source } : undefined} onRate={rate} />
          ) : item.kind === "mistake" ? (
            <MistakeCard mistake={item.mistake} last={last} onDone={done} />
          ) : item.kind === "listen" ? (
            <ListenCard line={item.line} extra={item.extra} last={last} onDone={done} />
          ) : (
            <SayCard line={item.line} last={last} onDone={done} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function SayCard({ line, last, onDone }: { line: PracticeLine; last: boolean; onDone: (ok: boolean) => void }) {
  const [best, setBest] = useState<HeardResult | null>(null);
  const ratio = best ? best.correct / Math.max(1, best.total) : 0;
  return (
    <div className="mx-auto max-w-xl">
      <p className="text-center font-display text-xl font-extrabold">Nghe rồi nói theo</p>
      <div className="my-5 flex justify-center">
        <Button variant="secondary" onClick={() => void speak(line.en)}>
          <Volume2 className="h-5 w-5" /> Nghe mẫu
        </Button>
      </div>
      <SayLine text={line.en} vi={line.vi} onResult={(r) => setBest((b) => (b && b.correct >= r.correct ? b : r))} />
      <Button size="lg" variant={best ? "primary" : "ghost"} className="mt-5 w-full" onClick={() => onDone(ratio >= SAID_WELL)}>
        {best ? (last ? "Xem kết quả" : "Tiếp theo") : "Giờ chưa tiện nói, bỏ qua"}
      </Button>
    </div>
  );
}
