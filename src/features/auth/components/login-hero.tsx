"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Performer, type Who } from "@/features/landing/components/performer";
import { Pulse } from "@/features/landing/components/pulse";
import { BEAT, useBar } from "@/features/landing/lib/beat";
import { Logo } from "@/features/shell/components/logo";
import { cn } from "@/shared/lib/utils";
import "@/features/landing/landing.css";

// Sizes follow the panel (cqi) and the window height, so the cast always fits between title and hill.
const SMALL = "h-[min(23cqi,23svh)]";
const CAST: { who: Who; en: string; vi: string; size: string; drop?: string; bubble?: string }[] = [
  { who: "dragon", en: "Let's go!", vi: "Đi thôi!", size: SMALL, drop: "top-5", bubble: "left-0" },
  { who: "penguin", en: "Welcome!", vi: "Chào mừng bạn!", size: SMALL, drop: "top-1.5" },
  { who: "miu", en: "Hello!", vi: "Xin chào!", size: "h-[min(44cqi,36svh)]" },
  { who: "bunny", en: "Good to see you!", vi: "Gặp bạn vui quá!", size: SMALL, drop: "top-1.5" },
  { who: "chick", en: "Let's play!", vi: "Chơi thôi!", size: "h-[min(20cqi,20svh)]", drop: "top-5", bubble: "right-0" },
];
const SOLO = [2, 1, 3, 0, 4];

/** True while the cursor is in a password box. */
function usePasswordFocus() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const check = () => {
      const el = document.activeElement;
      setOn(el instanceof HTMLInputElement && el.autocomplete.includes("password"));
    };
    document.addEventListener("focusin", check);
    document.addEventListener("focusout", check);
    return () => {
      document.removeEventListener("focusin", check);
      document.removeEventListener("focusout", check);
    };
  }, []);
  return on;
}

function Bubble({ en, vi, className }: { en: string; vi: string; className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute bottom-full z-20 mb-4 w-max", className ?? "left-1/2 -translate-x-1/2")}>
      <motion.div
        initial={{ opacity: 0, scale: 0.4, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.7, y: -14, transition: { duration: BEAT / 4 } }}
        transition={{ type: "spring", visualDuration: BEAT / 2, bounce: 0.5 }}
        className="origin-bottom rounded-2xl bg-white px-4 py-2 text-center leading-tight text-[#111] shadow-[0_4px_0_0_#b81f55]"
      >
        <span className="block font-display text-lg font-extrabold" lang="en">
          {en}
        </span>
        <span className="block text-sm font-bold text-[#4a4a4a]">{vi}</span>
      </motion.div>
    </div>
  );
}

/** Left half of the sign-in page: the cast dances behind a hill, and ducks while you type your password. */
export function LoginHero() {
  const bar = useBar(4, true);
  const hide = usePasswordFocus();
  const solo = SOLO[bar % SOLO.length];
  return (
    <section className="@container relative hidden overflow-hidden bg-pink lg:block">
      <Pulse className="absolute inset-0 text-white">
        <div className="relative z-10 p-10 xl:p-12">
          <Link href="/">
            <Logo invert />
          </Link>
          <p className="mt-[5svh] max-w-[11ch] font-display text-[min(10.5cqi,9.5svh)] font-extrabold leading-[1.08] tracking-tight">Vào nhịp cùng Miu nhé!</p>
        </div>

        <div className="absolute inset-x-0 bottom-[calc(26%-2.5rem)] isolate flex items-end justify-center">
          {CAST.map((c, i) => (
            <motion.div
              key={c.who}
              className={cn("relative", c.drop, i !== 2 && "-mx-[1.2cqi]", solo === i && "z-10")}
              initial={false}
              animate={{ y: hide ? (c.who === "miu" ? "69%" : "55%") : "0%", scale: solo === i && !hide ? 1.08 : 1 }}
              transition={{ type: "spring", visualDuration: BEAT * 0.6, bounce: hide ? 0.15 : 0.45, delay: (Math.abs(i - 2) * BEAT) / 8 }}
              style={{ originY: 1 }}
            >
              <AnimatePresence>{solo === i && !hide && <Bubble key={bar} en={c.en} vi={c.vi} className={c.bubble} />}</AnimatePresence>
              <Performer who={c.who} off={i % 2 === 1} lift={i === 2 ? 20 : 15} lean={(i - 2) * 2} eager className={c.size} />
            </motion.div>
          ))}
        </div>

        {/* In front of the cast, so they have something to hide behind. */}
        <div className="absolute bottom-0 left-1/2 h-[26%] w-[170%] -translate-x-1/2 rounded-t-[50%] bg-[#ffd3e2]" aria-hidden />
        <div className="absolute inset-x-0 bottom-[calc(26%+6.5rem)] h-0">
          <AnimatePresence>{hide && <Bubble en="We're not looking!" vi="Tụi mình không nhìn đâu!" />}</AnimatePresence>
        </div>
        <p className="absolute inset-x-0 bottom-[7%] px-8 text-center font-display text-xl font-extrabold text-[#3b0f26]">Mỗi ngày 10 phút, nói tiếng Anh tự tin hơn.</p>
      </Pulse>
    </section>
  );
}
