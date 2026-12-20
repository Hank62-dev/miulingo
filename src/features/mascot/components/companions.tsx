"use client";

import Image from "next/image";
import { motion, type Transition } from "framer-motion";
import type { MascotMood } from "@/features/mascot/lib/mascot-data";

/** Each companion's illustration (cut out, 420px tall) and whether it floats instead of standing. */
const COMPANIONS: Record<string, { w: number; h: number; floats?: boolean }> = {
  chick: { w: 277, h: 420 },
  bunny: { w: 241, h: 420 },
  penguin: { w: 317, h: 420 },
  starling: { w: 354, h: 420, floats: true },
  dragon: { w: 333, h: 420 },
  frog: { w: 338, h: 420 },
  fox: { w: 309, h: 420 },
  owl: { w: 342, h: 420 },
  panda: { w: 312, h: 420 },
};

const src = (id: string) => `/images/companions/${id}.webp`;

/** Shop icon: the companion fitted into a square. */
export function CompanionIcon({ id, size }: { id: string; size: number }) {
  const c = COMPANIONS[id];
  if (!c) return null;
  return (
    <span className="relative inline-block" style={{ width: size, height: size }} aria-hidden>
      <Image src={src(id)} alt="" fill sizes={`${size * 2}px`} className="object-contain" />
    </span>
  );
}

function motionFor(mood: MascotMood, floats: boolean): { animate: Record<string, number[]>; transition: Transition } {
  if (mood === "happy") return { animate: { y: [0, -18, 0, -8, 0], rotate: [0, -8, 8, 0, 0] }, transition: { duration: 1, repeat: Infinity, repeatDelay: 0.35, ease: "easeOut" } };
  if (mood === "sad") return { animate: { y: [2, 4, 2], rotate: [6, 6, 6] }, transition: { duration: 2.2, repeat: Infinity, ease: "easeInOut" } };
  if (floats) return { animate: { y: [0, -8, 0], rotate: [-6, 6, -6] }, transition: { duration: 2.6, repeat: Infinity, ease: "easeInOut" } };
  return { animate: { y: [0, -3, 0], rotate: [0, -3, 0] }, transition: { duration: 1.8, repeat: Infinity, ease: "easeInOut", delay: 0.4 } };
}

/** The companion Miu brings along, on the left side of the mascot's box and moving with its own rhythm. */
export function Companion({ id, mood, size }: { id: string; mood: MascotMood; size: number }) {
  const c = COMPANIONS[id];
  if (!c) return null;
  const floats = Boolean(c.floats);
  const m = motionFor(mood, floats);
  // Standing companions reach about 40% of Miu's height; the floating one is a little smaller.
  // Placed in % of Miu's box, so it shrinks along when a page scales Miu down with CSS on phones.
  const h = size * (floats ? 0.34 : 0.44);
  const w = (h * c.w) / c.h;
  const box = { w: size, h: size * 1.1 };
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <motion.div
      key={`${id}-${mood}`}
      aria-hidden
      className="pointer-events-none absolute z-[1] drop-shadow-[0_3px_0_rgba(0,0,0,0.08)]"
      style={{
        width: pct(w, box.w),
        height: pct(h, box.h),
        originY: 1,
        ...(floats ? { left: pct(-size * 0.06, box.w), top: pct(size * 0.12, box.h) } : { left: pct(-size * 0.14, box.w), bottom: 0 }),
      }}
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{ opacity: 1, scale: 1, ...m.animate }}
      transition={{ opacity: { duration: 0.25 }, scale: { type: "spring", stiffness: 380, damping: 18 }, default: m.transition }}
    >
      <Image src={src(id)} alt="" fill sizes={`${Math.ceil(w * 2)}px`} draggable={false} className="object-contain" />
    </motion.div>
  );
}
