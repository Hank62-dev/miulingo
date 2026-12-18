"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Flame, Volume2 } from "lucide-react";
import { sfx } from "@/shared/lib/sfx";
import { speak } from "@/shared/lib/speech";
import { cn } from "@/shared/lib/utils";
import { BEAT, BEAT_MS } from "@/features/landing/lib/beat";
import { StepTitle } from "./pulse";

const ROUNDS = [
  { word: "noodles", options: ["bread", "noodles", "egg", "cheese"] },
  { word: "carrot", options: ["coffee", "rice", "carrot", "bread"] },
  { word: "coffee", options: ["coffee", "cheese", "noodles", "carrot"] },
  { word: "rice", options: ["egg", "carrot", "coffee", "rice"] },
  { word: "cheese", options: ["rice", "cheese", "bread", "egg"] },
];
const VI: Record<string, string> = { bread: "bánh mì", noodles: "mì", egg: "quả trứng", cheese: "phô mai", coffee: "cà phê", rice: "cơm", carrot: "cà rốt" };

/** A real round of a picture game, playable before signing up. */
export function PlayScene() {
  const [n, setN] = useState(0);
  const [streak, setStreak] = useState(0);
  const [pick, setPick] = useState<{ word: string; tries: number } | null>(null);
  const round = ROUNDS[n % ROUNDS.length];
  const won = pick?.word === round.word;

  useEffect(() => {
    if (!won) return;
    const t = setTimeout(() => {
      setN((v) => v + 1);
      setPick(null);
    }, BEAT_MS * 2);
    return () => clearTimeout(t);
  }, [won]);

  function choose(word: string) {
    if (won) return;
    setPick((p) => ({ word, tries: (p?.tries ?? 0) + 1 }));
    if (word === round.word) {
      setStreak((s) => s + 1);
      sfx.correct();
      void speak(word);
    } else {
      setStreak(0);
      sfx.wrong();
    }
  }

  return (
    <section className="bg-pink text-white">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-14 md:grid-cols-2 md:gap-16 md:pb-24 md:pt-20">
        <div className="text-center md:text-left">
          <StepTitle text="Học từ mới như đang chơi" />
          <p className="mx-auto mt-5 max-w-md text-xl font-bold md:mx-0">
            Ghép cặp, bắn tỉa âm thanh, điền khuyết. Từ nào bạn hay quên, Miu cho gặp lại đúng lúc.
          </p>
          <p className="mt-6 inline-flex items-center gap-2 font-display text-2xl font-extrabold" aria-live="polite">
            <Flame className={cn("h-8 w-8 transition-colors", streak ? "fill-white" : "fill-transparent")} />
            {streak ? (
              <motion.span key={streak} initial={{ scale: 1.6 }} animate={{ scale: 1 }} transition={{ type: "spring", visualDuration: BEAT / 2, bounce: 0.5 }}>
                {streak} từ đúng liên tiếp
              </motion.span>
            ) : (
              <span>Thử một ván luôn nhé</span>
            )}
          </p>
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="flex h-14 items-center justify-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={n}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: BEAT / 3 }}
                className="flex items-center gap-3 font-display text-2xl font-extrabold sm:text-3xl"
              >
                <button
                  type="button"
                  onClick={() => void speak(round.word)}
                  aria-label={`Nghe từ ${round.word}`}
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-[#e8306f]"
                >
                  <Volume2 className="h-6 w-6" />
                </button>
                <span>
                  Đâu là <span lang="en">“{round.word}”</span>?
                </span>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4">
            {round.options.map((o, i) => {
              const right = won && o === round.word;
              const wrong = !won && pick?.word === o;
              return (
                <motion.div
                  key={`${n}-${o}`}
                  initial={{ opacity: 0, y: 40, scale: 0.8 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ type: "spring", visualDuration: BEAT * 0.75, bounce: 0.4, delay: (i * BEAT) / 4 }}
                >
                  <motion.button
                    type="button"
                    data-no-press
                    onClick={() => choose(o)}
                    aria-label={`Hình ${VI[o]}`}
                    animate={
                      right
                        ? { x: 0, y: [0, -26, 0, -8, 0], rotate: [0, -5, 5, 0, 0] }
                        : wrong
                          ? // Alternating the direction makes a second wrong tap shake again.
                            { x: pick.tries % 2 ? [0, -9, 9, -6, 6, 0] : [0, 9, -9, 6, -6, 0], y: 0, rotate: 0 }
                          : { x: 0, y: 0, rotate: 0 }
                    }
                    transition={{ duration: right ? BEAT * 1.5 : BEAT * 0.75 }}
                    className={cn(
                      "relative flex aspect-[5/4] w-full flex-col items-center justify-center rounded-3xl bg-white text-[#111] shadow-[0_6px_0_0_#b81f55] transition-[background-color,opacity] focus-visible:outline-white",
                      right && "bg-[#d1fae5]",
                      won && !right && "opacity-45",
                    )}
                  >
                    <Image src={`/images/vocab-art/${o}.webp`} alt="" width={200} height={200} className={cn("h-[78%] w-auto object-contain transition-transform duration-150", (right || wrong) && "-translate-y-3 scale-90")} />
                    <span className={cn("absolute inset-x-0 bottom-2 font-display text-base font-extrabold", right ? "text-[#047857]" : "text-[#4a4a4a]")}>{right || wrong ? VI[o] : ""}</span>
                  </motion.button>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
