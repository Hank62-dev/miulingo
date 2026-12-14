"use client";

import { motion, type Transition } from "framer-motion";
import type { MascotMood } from "@/features/mascot/lib/mascot-data";

const LINE = "#4a2340";
const s = { stroke: LINE, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** Two shiny eyes, a smile and blush: the face every companion shares, centred at (x, y). */
function Face({ x, y, gap = 13, smile = true }: { x: number; y: number; gap?: number; smile?: boolean }) {
  return (
    <g>
      {[x - gap / 2, x + gap / 2].map((ex) => (
        <g key={ex}>
          <ellipse cx={ex} cy={y} rx="3.4" ry="4.2" fill={LINE} />
          <circle cx={ex - 1.1} cy={y - 1.6} r="1.4" fill="#fff" />
        </g>
      ))}
      <ellipse cx={x - gap / 2 - 5} cy={y + 6} rx="4" ry="2.4" fill="#ff8fb1" opacity="0.75" />
      <ellipse cx={x + gap / 2 + 5} cy={y + 6} rx="4" ry="2.4" fill="#ff8fb1" opacity="0.75" />
      {smile && <path d={`M${x - 3} ${y + 5} q3 3 6 0`} fill="none" stroke={LINE} strokeWidth="2" strokeLinecap="round" />}
    </g>
  );
}

/** Companions are drawn in a 100×100 box, standing on its bottom edge. */
export function CompanionArt({ id }: { id: string }) {
  switch (id) {
    case "chick":
      return (
        <g>
          <path d="M45 42 q-6 -12 2 -15 q1 6 4 8 q1 -9 8 -8 q-5 5 -4 15" fill="#ffd84d" {...s} strokeWidth={2.5} />
          <ellipse cx="50" cy="66" rx="30" ry="28" fill="#ffe066" {...s} />
          <ellipse cx="44" cy="58" rx="12" ry="9" fill="#fff6bf" opacity="0.7" />
          <path d="M22 66 q-10 -4 -10 6 q8 4 12 -1" fill="#ffd84d" {...s} strokeWidth={2.5} />
          <path d="M78 66 q10 -4 10 6 q-8 4 -12 -1" fill="#ffd84d" {...s} strokeWidth={2.5} />
          <Face x={50} y={56} smile={false} />
          <path d="M46 63 l4 5 l4 -5 z" fill="#ff9a3c" {...s} strokeWidth={2.2} />
          <path d="M40 94 l-3 4 M40 94 l0 5 M40 94 l3 4 M60 94 l-3 4 M60 94 l0 5 M60 94 l3 4" stroke="#ff9a3c" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case "bunny":
      return (
        <g>
          <path d="M36 42 C 28 18, 30 2, 38 2 C 46 2, 46 20, 44 42 Z" fill="#fff" {...s} />
          <path d="M37 36 C 33 20, 34 9, 38 9 C 42 9, 41 22, 40 36 Z" fill="#ffc2d9" />
          <path d="M56 42 C 58 18, 64 4, 70 6 C 78 9, 70 26, 64 44 Z" fill="#fff" {...s} />
          <path d="M59 38 C 62 22, 66 12, 69 13 C 72 15, 67 27, 62 39 Z" fill="#ffc2d9" />
          <ellipse cx="50" cy="68" rx="30" ry="27" fill="#fff" {...s} />
          <ellipse cx="50" cy="80" rx="16" ry="12" fill="#ffeef5" />
          <circle cx="80" cy="80" r="7" fill="#fff" {...s} strokeWidth={2.5} />
          <Face x={50} y={62} />
          <path d="M47.5 64.5 l2.5 2 l2.5 -2 z" fill="#ff7fa8" />
        </g>
      );
    case "penguin":
      return (
        <g>
          <ellipse cx="50" cy="60" rx="30" ry="35" fill="#3d3a5c" {...s} />
          <path d="M30 50 C 30 34, 70 34, 70 50 C 76 70, 68 92, 50 92 C 32 92, 24 70, 30 50 Z" fill="#fff9f2" />
          <path d="M21 56 q-10 12 -4 22 q6 -6 9 -14" fill="#3d3a5c" {...s} strokeWidth={2.5} />
          <path d="M79 56 q10 12 4 22 q-6 -6 -9 -14" fill="#3d3a5c" {...s} strokeWidth={2.5} />
          <Face x={50} y={50} smile={false} />
          <path d="M45 56 q5 6 10 0 q-5 -3 -10 0 z" fill="#ffb02e" {...s} strokeWidth={2} />
          <ellipse cx="40" cy="96" rx="8" ry="3.5" fill="#ffb02e" {...s} strokeWidth={2} />
          <ellipse cx="60" cy="96" rx="8" ry="3.5" fill="#ffb02e" {...s} strokeWidth={2} />
          <path d="M34 30 q16 -12 32 0 q-16 -4 -32 0 z" fill="#ff6f9f" {...s} strokeWidth={2} />
        </g>
      );
    case "starling":
      return (
        <g>
          <path
            d="M50 14 L60 38 L86 40 L66 57 L73 83 L50 69 L27 83 L34 57 L14 40 L40 38 Z"
            fill="#ffd23f"
            {...s}
          />
          <path d="M50 22 L57 40 M24 43 L40 44" stroke="#fff3a8" strokeWidth="3.5" strokeLinecap="round" opacity="0.9" />
          <Face x={50} y={52} gap={14} />
          <path d="M8 22 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" fill="#ff8fbf" />
          <path d="M90 66 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 z" fill="#9bd7ff" />
        </g>
      );
    case "dragon":
      return (
        <g>
          <path d="M74 74 C 90 72, 96 58, 90 48 C 88 60, 80 64, 70 64" fill="#7ad9a8" {...s} strokeWidth={2.5} />
          <path d="M88 46 l6 -4 l-1 7 z" fill="#ff8fbf" {...s} strokeWidth={2} />
          <path d="M30 46 C 14 30, 6 44, 14 54 C 18 48, 24 48, 30 54 Z" fill="#b8f0d2" {...s} strokeWidth={2.5} />
          <path d="M70 46 C 86 30, 94 44, 86 54 C 82 48, 76 48, 70 54 Z" fill="#b8f0d2" {...s} strokeWidth={2.5} />
          <ellipse cx="50" cy="68" rx="27" ry="27" fill="#7ad9a8" {...s} />
          <ellipse cx="50" cy="78" rx="15" ry="14" fill="#e9fff2" />
          {[70, 78, 86].map((y) => (
            <path key={y} d={`M42 ${y} q8 3 16 0`} fill="none" stroke="#a6e8c6" strokeWidth="2" strokeLinecap="round" />
          ))}
          <path d="M38 44 l-4 -12 l9 8 z M62 44 l4 -12 l-9 8 z" fill="#ffd23f" {...s} strokeWidth={2.2} />
          <path d="M44 41 l6 -6 l6 6" fill="#ff8fbf" {...s} strokeWidth={2.2} />
          <Face x={50} y={58} gap={15} />
          <circle cx="46" cy="65" r="1" fill={LINE} />
          <circle cx="54" cy="65" r="1" fill={LINE} />
        </g>
      );
    default:
      return null;
  }
}

/** Shop icon framing for a companion. */
export function CompanionIcon({ id, size }: { id: string; size: number }) {
  return (
    <svg viewBox="0 -4 100 108" width={size} height={size} aria-hidden style={{ overflow: "visible" }}>
      <CompanionArt id={id} />
    </svg>
  );
}

/** Floating companions hover beside Miu's head; the rest stand at its feet. */
const FLOATS = new Set(["starling"]);

function motionFor(mood: MascotMood, floats: boolean): { animate: Record<string, number[]>; transition: Transition } {
  if (mood === "happy") return { animate: { y: [0, -18, 0, -8, 0], rotate: [0, -8, 8, 0, 0] }, transition: { duration: 1, repeat: Infinity, repeatDelay: 0.35, ease: "easeOut" } };
  if (mood === "sad") return { animate: { y: [2, 4, 2], rotate: [6, 6, 6] }, transition: { duration: 2.2, repeat: Infinity, ease: "easeInOut" } };
  if (floats) return { animate: { y: [0, -8, 0], rotate: [-6, 6, -6] }, transition: { duration: 2.6, repeat: Infinity, ease: "easeInOut" } };
  return { animate: { y: [0, -3, 0], rotate: [0, -3, 0] }, transition: { duration: 1.8, repeat: Infinity, ease: "easeInOut", delay: 0.4 } };
}

/** The companion Miu brings along, placed in the mascot's box and moving with its own rhythm. */
export function Companion({ id, mood, size }: { id: string; mood: MascotMood; size: number }) {
  if (id === "none") return null;
  const floats = FLOATS.has(id);
  const m = motionFor(mood, floats);
  const w = size * (floats ? 0.28 : 0.38);
  return (
    <motion.svg
      key={`${id}-${mood}`}
      viewBox="0 -4 100 108"
      width={w}
      height={w * 1.08}
      aria-hidden
      className="pointer-events-none absolute z-[1] overflow-visible drop-shadow-[0_3px_0_rgba(0,0,0,0.08)]"
      style={floats ? { right: -size * 0.04, top: size * 0.14 } : { right: -size * 0.1, bottom: 0 }}
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{ opacity: 1, scale: 1, ...m.animate }}
      transition={{ opacity: { duration: 0.25 }, scale: { type: "spring", stiffness: 380, damping: 18 }, default: m.transition }}
    >
      <CompanionArt id={id} />
    </motion.svg>
  );
}
