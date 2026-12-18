"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { speak } from "@/shared/lib/speech";
import { cn } from "@/shared/lib/utils";
import { BEAT, useBar } from "@/features/landing/lib/beat";
import { Performer, type Who } from "./performer";

const SMALL = "h-[clamp(4.8rem,21vw,5.6rem)] sm:h-[clamp(5.8rem,15vw,11rem)]";
/** The chorus line, left to right. `drop` lowers the outer dancers so they follow the hill. */
const CAST: { who: Who; en: string; vi: string; art?: string; drop?: string; size: string; bubble?: string }[] = [
  { who: "dragon", en: "noodles", vi: "mì", art: "noodles", drop: "top-9 sm:top-14", size: SMALL, bubble: "left-0 sm:left-1/2 sm:-translate-x-1/2" },
  { who: "penguin", en: "cheese", vi: "phô mai", art: "cheese", drop: "top-3 sm:top-5", size: SMALL },
  { who: "miu", en: "Hello!", vi: "Xin chào!", size: "h-[clamp(10rem,30svh,min(15rem,58vw))] sm:h-[clamp(11rem,28vw,20rem)]" },
  { who: "bunny", en: "carrot", vi: "cà rốt", art: "carrot", drop: "top-3 sm:top-5", size: SMALL },
  { who: "chick", en: "egg", vi: "quả trứng", art: "egg", drop: "top-9 sm:top-14", size: "h-[clamp(4.4rem,19vw,5rem)] sm:h-[clamp(5.2rem,13vw,9.5rem)]", bubble: "right-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2" },
];
/** Who takes the solo each bar: Miu opens, then it passes around. */
const SOLO = [2, 3, 1, 4, 0];

export function HeroStage() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref);
  const bar = useBar(4, seen);
  const [tap, setTap] = useState<{ i: number; bar: number; n: number } | null>(null);
  // A tapped dancer keeps the solo for the rest of this bar and the next one.
  const held = tap && bar - tap.bar <= 1 ? tap : null;
  const solo = held ? held.i : SOLO[bar % SOLO.length];
  const turn = held ? `tap${held.n}` : `bar${bar}`;

  return (
    <div ref={ref} className="relative mt-auto w-full pt-24">
      {/* The hill runs straight into the pink section below it. */}
      <div className="absolute bottom-0 left-1/2 h-[40%] w-[170%] -translate-x-1/2 rounded-t-[50%] bg-pink sm:w-[125%]" aria-hidden />
      <div className="relative mx-auto flex max-w-4xl items-end justify-center pb-16 sm:gap-2 sm:pb-20 lg:gap-5">
        {CAST.map((c, i) => {
          const on = solo === i;
          return (
            <div key={c.who} className={cn("relative", c.drop, i !== 2 && "-mx-2.5 sm:mx-0", on && "z-10")}>
              <AnimatePresence>
                {on && (
                  <div key={turn} className={cn("pointer-events-none absolute bottom-full z-20 mb-5 w-max", c.bubble ?? "left-1/2 -translate-x-1/2")}>
                    <motion.div
                      initial={{ opacity: 0, scale: 0.4, y: 24 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.7, y: -14, transition: { duration: BEAT / 4 } }}
                      transition={{ type: "spring", visualDuration: BEAT / 2, bounce: 0.5 }}
                      className="flex origin-bottom items-center gap-2 rounded-2xl border-2 border-line bg-surface-solid px-3 py-2 shadow-brut"
                    >
                      {c.art && <Image src={`/images/vocab-art/${c.art}.webp`} alt="" width={88} height={88} className="h-9 w-9 object-contain sm:h-11 sm:w-11" />}
                      <span className="text-left leading-tight">
                        <span className="block font-display text-base font-extrabold sm:text-lg">{c.en}</span>
                        <span className="block text-xs font-bold text-ink-soft sm:text-sm">{c.vi}</span>
                      </span>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
              <div className="lp-land" style={{ "--at": 0.5 + Math.abs(i - 2) * 0.5 } as React.CSSProperties}>
                <motion.button
                  type="button"
                  data-no-press
                  onClick={() => {
                    setTap((t) => ({ i, bar, n: (t?.n ?? 0) + 1 }));
                    void speak(c.en);
                  }}
                  aria-label={`Nghe từ ${c.en}, nghĩa là ${c.vi}`}
                  className="block cursor-pointer rounded-3xl"
                  animate={{ scale: on ? 1.1 : 1 }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: "spring", visualDuration: BEAT / 2, bounce: 0.45 }}
                  style={{ originY: 1 }}
                >
                  <Performer who={c.who} off={i % 2 === 1} lift={i === 2 ? 22 : 16} lean={(i - 2) * 2} eager className={c.size} />
                </motion.button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
