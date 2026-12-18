"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * The landing page moves to one pulse of 100 beats a minute. Every loop lasts a whole number of
 * beats and every entrance is spaced in fractions of one. landing.css repeats the value as --beat.
 */
export const BEAT_MS = 600;
export const BEAT = BEAT_MS / 1000;

/** Loops that share the pulse are named lp-loop-*; they all count from the page's time zero. */
export function lockToBeat(animations: Animation[]) {
  for (const a of animations) {
    if (a instanceof CSSAnimation && a.animationName.startsWith("lp-loop")) a.startTime = 0;
  }
}

/** Counts bars of `beats` beats on the same clock as the CSS loops. Stands still when not active. */
export function useBar(beats: number, active: boolean) {
  const [bar, setBar] = useState(0);
  const still = useReducedMotion();
  useEffect(() => {
    if (!active || still) return;
    const len = BEAT_MS * beats;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      // A few ms of slack, as timers may fire just before the boundary they aim for.
      const now = performance.now() + 8;
      setBar(Math.floor(now / len));
      timer = setTimeout(tick, len - (now % len) + 8);
    };
    timer = setTimeout(tick, len - (performance.now() % len));
    return () => clearTimeout(timer);
  }, [beats, active, still]);
  return bar;
}
