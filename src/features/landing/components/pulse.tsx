"use client";

import { useEffect, useRef } from "react";
import { motion, MotionConfig } from "framer-motion";
import { cn } from "@/shared/lib/utils";
import { BEAT, lockToBeat } from "@/features/landing/lib/beat";

/** Holds the page and keeps every lp-loop animation inside it in phase, whenever it starts. */
export function Pulse({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    lockToBeat(el.getAnimations({ subtree: true }));
    const onStart = (e: AnimationEvent) => {
      if (e.animationName.startsWith("lp-loop")) lockToBeat((e.target as Element).getAnimations());
    };
    el.addEventListener("animationstart", onStart);
    return () => el.removeEventListener("animationstart", onStart);
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <div ref={ref} className={cn("lp overflow-x-clip", className)}>
        {children}
      </div>
    </MotionConfig>
  );
}

/** A heading whose words step in a quarter of a beat apart. */
export function StepTitle({ text, className }: { text: string; className?: string }) {
  return (
    <motion.h2
      className={cn("text-balance font-display text-4xl font-extrabold leading-[1.12] sm:text-5xl lg:text-6xl", className)}
      initial="off"
      whileInView="on"
      viewport={{ once: true, amount: 0.6 }}
      variants={{ off: {}, on: { transition: { staggerChildren: BEAT / 4 } } }}
    >
      {text.split(" ").map((w, i) => (
        <span key={i}>
          <motion.span
            className="inline-block"
            variants={{
              off: { opacity: 0, y: 26, rotate: 4 },
              on: { opacity: 1, y: 0, rotate: 0, transition: { type: "spring", visualDuration: BEAT, bounce: 0.35 } },
            }}
          >
            {w}
          </motion.span>{" "}
        </span>
      ))}
    </motion.h2>
  );
}

/** Wavy edge between two colour blocks. It drifts by whole waves, so the loop has no seam. */
export function Wave({ className, flip }: { className?: string; flip?: boolean }) {
  return (
    <div className={cn("pointer-events-none relative z-10 -my-px h-10 overflow-hidden sm:h-16", flip && "rotate-180", className)} aria-hidden>
      <svg viewBox="0 0 2400 64" preserveAspectRatio="none" className="lp-drift absolute inset-y-0 left-0 h-full w-[200%]">
        <path
          d="M0 34 C100 4 200 4 300 34 S500 64 600 34 S800 4 900 34 S1100 64 1200 34 S1400 4 1500 34 S1700 64 1800 34 S2000 4 2100 34 S2300 64 2400 34 V65 H0 Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}
