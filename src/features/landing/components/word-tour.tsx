"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useInView, useScroll, useTransform, type MotionValue } from "framer-motion";
import { Crosshair, Crown, Layers, PenLine, Zap } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { BEAT, useBar } from "@/features/landing/lib/beat";
import { Performer, type Who } from "./performer";

const css = (v: Record<string, string | number>) => v as React.CSSProperties;

/** The same word meets five games, then all of them at once. Each one is a full-screen act, run by one of the cast. */
const ACTS: { who: Who; name: string; line: string; bg: string; ink: string; stage: React.ReactNode }[] = [
  { who: "bunny", name: "Smart Flashcard", line: "Mochi lật thẻ. Bạn đoán nghĩa trước khi thẻ kịp quay.", bg: "#ffc9dc", ink: "#3b0f26", stage: <Flip /> },
  { who: "dragon", name: "Ghép cặp Siêu tốc", line: "Ngọc cho từ và nghĩa tông vào nhau. Càng nhanh, combo càng dài.", bg: "#ffd45e", ink: "#3b0f26", stage: <Crash /> },
  { who: "penguin", name: "Bắn tỉa Âm thanh", line: "Pin đọc một từ. Bạn có 5 giây để bắn trúng nó.", bg: "#3b0f26", ink: "#ffffff", stage: <Scope /> },
  { who: "chick", name: "Vua Điền khuyết", line: "Bông giấu mất một chữ. Trả nó về đúng chỗ nhé.", bg: "#b9efd8", ink: "#3b0f26", stage: <Gap /> },
  { who: "miu", name: "Nghe chép chính tả", line: "Miu đọc, bạn gõ. Đúng từng chữ cái mới tính.", bg: "#ff4d8d", ink: "#ffffff", stage: <Typing /> },
  { who: "bunny", name: "Kết hợp", line: "Cả năm game xáo trộn trong một lượt. Câu sau là game nào, Mochi cũng chịu.", bg: "#cfc4ff", ink: "#3b0f26", stage: <Shuffle /> },
];

export function WordTour() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <section ref={ref} className="relative" style={{ height: `${ACTS.length * 100}svh` }} aria-labelledby="tour">
      <h2 id="tour" className="sr-only">
        Một từ, sáu cách chơi
      </h2>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {ACTS.map((a, i) => (
          <Act key={a.name} act={a} i={i} progress={scrollYProgress} />
        ))}
      </div>
    </section>
  );
}

/** The next act opens as a growing circle from where its performer stands. */
function Act({ act, i, progress }: { act: (typeof ACTS)[number]; i: number; progress: MotionValue<number> }) {
  const span = ACTS.length - 1;
  const left = i % 2 === 0;
  const r = useTransform(progress, [(i - 0.55) / span, (i - 0.05) / span], [0, 150]);
  const clip = useTransform(r, (v) => `circle(${i === 0 ? 150 : v}% at ${left ? 20 : 80}% 88%)`);
  return (
    <motion.article className="absolute inset-0" style={{ clipPath: clip, backgroundColor: act.bg, color: act.ink }}>
      <div className="absolute inset-x-0 top-[7%] grid h-[50%] place-items-center font-display text-[min(21vw,30svh)] font-extrabold leading-none tracking-tight lg:text-[min(17vw,30svh)]" aria-hidden>
        {act.stage}
      </div>
      <div className={cn("absolute inset-x-0 bottom-0 mx-auto flex max-w-7xl items-end gap-4 px-5 pb-8 sm:gap-10 sm:px-10 sm:pb-12", !left && "flex-row-reverse text-right")}>
        <Performer who={act.who} off={!left} lift={22} lean={left ? 4 : -4} className={cn("shrink-0", act.who === "miu" ? "h-[23svh] sm:h-[34svh]" : "h-[21svh] sm:h-[30svh]")} />
        <div className="min-w-0 pb-2 sm:pb-6">
          <h3 className="text-balance font-display text-3xl font-extrabold leading-tight sm:text-5xl">{act.name}</h3>
          <p className="mt-2 max-w-md text-balance text-lg font-bold sm:text-2xl">{act.line}</p>
        </div>
      </div>
    </motion.article>
  );
}

/** A card as wide as the word itself, turning every four beats. */
function Flip() {
  const face = "absolute inset-0 grid place-items-center rounded-[0.18em] bg-white shadow-[0_0.06em_0_0_#f08fb3] [backface-visibility:hidden]";
  return (
    <span className="[perspective:6em]">
      <span className="lp-flip relative block h-[1.45em] w-[3.9em] [transform-style:preserve-3d]">
        <span className={face}>coffee</span>
        <span className={cn(face, "text-[#e8306f] [transform:rotateX(180deg)]")}>cà phê</span>
      </span>
    </span>
  );
}

/** The word and its meaning run into each other and land as one pair. */
function Crash() {
  return (
    <span className="relative grid justify-items-center gap-[0.05em] text-[1em] sm:text-[0.66em]">
      <Image src="/images/vocab-art/coffee.webp" alt="" width={400} height={400} className="lp-burst absolute -right-[0.72em] top-1/2 z-10 -mt-[0.62em] h-[1.24em] w-[1.24em] object-contain max-sm:-right-[0.5em] max-sm:-mt-[0.45em] max-sm:h-[0.9em] max-sm:w-[0.9em]" />
      <span className="lp-crash rounded-[0.2em] bg-[#3b0f26] px-[0.2em] pb-[0.14em] text-white" style={css({ "--from": "-75vw" })}>
        coffee
      </span>
      <span className="lp-crash rounded-[0.2em] bg-white px-[0.2em] pb-[0.14em]" style={css({ "--from": "75vw" })}>
        cà phê
      </span>
    </span>
  );
}

/** A sight slides over the words and stops on the one that was said. */
function Scope() {
  return (
    <span className="relative block text-[0.9em] leading-[1.06] sm:text-[0.5em]">
      {["cheese", "coffee", "carrot"].map((w) => (
        <span key={w} className={cn("block text-center", w === "coffee" ? "lp-hit" : "opacity-30")}>
          {w}
        </span>
      ))}
      <span className="lp-scope absolute left-1/2 top-1/2 -ml-[0.85em] -mt-[0.85em] block h-[1.7em] w-[1.7em]">
        <svg viewBox="0 0 100 100" className="h-full w-full" fill="none" stroke="#ff4d8d" strokeWidth={4} strokeLinecap="round">
          <circle cx="50" cy="50" r="40" />
          <path d="M50 2V24M50 76V98M2 50H24M76 50H98" />
        </svg>
      </span>
    </span>
  );
}

/** One letter keeps jumping out of the word and back. */
function Gap() {
  return (
    <span className="flex">
      {"coffee".split("").map((c, i) =>
        i === 3 ? (
          <span key={i} className="relative">
            <span className="absolute inset-x-[4%] bottom-[0.02em] h-[0.07em] rounded-full bg-current" />
            <span className="lp-stray block text-[#e8306f]">{c}</span>
          </span>
        ) : (
          <span key={i} className={cn("lp-hop block", i % 2 === 1 && "lp-off")} style={css({ "--lift": "0.06em" })}>
            {c}
          </span>
        ),
      )}
    </span>
  );
}

/** Keys go down one per beat and leave their letter lit. */
function Typing() {
  return (
    <span className="flex gap-[0.07em] text-[0.74em]">
      {"coffee".split("").map((c, i) => (
        <span key={i} className="lp-key grid h-[1.25em] w-[0.86em] place-items-center rounded-[0.16em] bg-white pb-[0.1em] text-[#e8306f]" style={{ animationDelay: `calc(var(--beat) * ${i - 8})` }}>
          {c}
        </span>
      ))}
    </span>
  );
}

const GAMES = [
  { icon: Layers, bg: "#ff4d8d", ink: "#fff" },
  { icon: Zap, bg: "#ffd45e", ink: "#3b0f26" },
  { icon: Crosshair, bg: "#3b0f26", ink: "#fff" },
  { icon: Crown, bg: "#b9efd8", ink: "#3b0f26" },
  { icon: PenLine, bg: "#fff", ink: "#e8306f" },
];
const ORDERS = [
  [0, 1, 2, 3, 4],
  [3, 0, 4, 1, 2],
  [1, 4, 3, 2, 0],
  [2, 3, 0, 4, 1],
];

/** The five games swap places every other beat; the one in the middle is up next. */
function Shuffle() {
  const ref = useRef<HTMLSpanElement>(null);
  const order = ORDERS[useBar(2, useInView(ref)) % ORDERS.length];
  return (
    <span ref={ref} className="flex items-center gap-[0.09em]">
      {order.map((g, place) => {
        const { icon: Icon, bg, ink } = GAMES[g];
        return (
          <motion.span key={g} layout="position" transition={{ type: "spring", visualDuration: BEAT * 0.8, bounce: 0.35 }}>
            <motion.span
              className="grid h-[0.66em] w-[0.66em] place-items-center rounded-[0.17em] shadow-[0_0.05em_0_0_rgb(59_15_38/0.28)]"
              style={{ backgroundColor: bg, color: ink }}
              animate={{ scale: place === 2 ? 1.15 : 0.88 }}
              transition={{ type: "spring", visualDuration: BEAT * 0.8, bounce: 0.35 }}
            >
              <Icon className="h-[56%] w-[56%]" strokeWidth={2.6} />
            </motion.span>
          </motion.span>
        );
      })}
    </span>
  );
}
