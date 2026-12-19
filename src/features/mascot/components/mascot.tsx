"use client";

import type { RefObject } from "react";
import Image from "next/image";
import { AnimatePresence, motion, type Transition } from "framer-motion";
import { cn } from "@/shared/lib/utils";
import { ACCESSORY_SLOT, DEFAULT_ART, NO_OUTFIT, SKINS, type MascotArt, type MascotConfig, type MascotMood } from "@/features/mascot/lib/mascot-data";
import { Accessory, EYE_L, EYE_R } from "./accessories";
import { Companion, CompanionIcon } from "./companions";
import { LiveFace, type FaceState } from "./live-face";
import { useSeason } from "@/features/seasons/components/season";

type Props = {
  mood?: MascotMood;
  config?: MascotConfig;
  size?: number;
  /** Kept for API compatibility; the illustrated mascot has no moving pupils. */
  track?: boolean;
  message?: string | null;
  bubbleSide?: "left" | "right" | "top";
  className?: string;
  /** Draw the soft shadow under the feet (off where the scene lights the floor itself). */
  groundShadow?: boolean;
  /** Wear the holiday accessory when nothing is equipped (default true). */
  seasonal?: boolean;
  /** Brings the face to life: blinking, and a mouth that follows this. */
  face?: RefObject<FaceState>;
};

const MOOD_LABEL: Record<MascotMood, string> = {
  idle: "chờ bạn",
  wave: "vẫy tay chào",
  happy: "nhảy múa vui mừng",
  sad: "buồn",
  listening: "lắng nghe",
  thinking: "suy nghĩ",
  talking: "nói chuyện",
};

// Accessories are drawn in the old 200×220 head space; map them onto the illustration's eyes.
function accessoryTransform(art: MascotArt) {
  // Follow the eyes, including the tilt of the head, so hats and glasses sit straight on it.
  const dx = art.eyeR.x - art.eyeL.x, dy = art.eyeR.y - art.eyeL.y;
  const k = Math.hypot(dx, dy) / (EYE_R.x - EYE_L.x);
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return `translate(${art.eyeL.x} ${art.eyeL.y}) rotate(${deg.toFixed(2)}) scale(${k.toFixed(4)}) translate(${-EYE_L.x} ${-EYE_L.y})`;
}
const LINE = "#4a2340";

type Pose = { y: number[]; rotate: number[]; scaleY: number[]; scaleX: number[] };

/**
 * Every mood sets all four values, even the ones that stay still. Then a change of mood replaces
 * every running loop at once; leaving one running from the old mood makes framer-motion 15.0.2
 * build a browser animation with a negative duration and throw.
 */
const pose = (p: Partial<Pose>): Pose => ({ y: [0, 0], rotate: [0, 0], scaleY: [1, 1], scaleX: [1, 1], ...p });

const MOTION: Record<MascotMood, Pose> = {
  idle: pose({ y: [0, -4, 0], scaleY: [1, 1.015, 1], scaleX: [1, 0.995, 1] }),
  wave: pose({ rotate: [0, -3, 2, -3, 0], y: [0, -3, 0] }),
  happy: pose({ y: [0, -26, 0, -12, 0], scaleY: [1, 1.05, 0.93, 1.02, 1], scaleX: [1, 0.96, 1.05, 0.99, 1], rotate: [0, -4, 4, 0] }),
  sad: pose({ y: [0, 3, 0], rotate: [-4, -4], scaleY: [0.98, 0.97, 0.98] }),
  listening: pose({ rotate: [5, 7, 5], y: [0, -2, 0] }),
  thinking: pose({ rotate: [-5, -7, -5], y: [0, -2, 0] }),
  talking: pose({ y: [0, -4, 0], scaleY: [1, 1.025, 1] }),
};

function transitionFor(mood: MascotMood): Transition {
  if (mood === "happy") return { duration: 1, repeat: Infinity, repeatDelay: 0.25, ease: "easeOut" };
  if (mood === "talking") return { duration: 0.42, repeat: Infinity };
  return { duration: mood === "idle" ? 3.2 : 2.2, repeat: Infinity, ease: "easeInOut" };
}

/**
 * Miu — the MiuLingo cat. An illustrated character brought to life with
 * Framer Motion: squash-and-stretch per mood, little effects, accessories
 * layered on top and fur colours applied as filters.
 */
export function Mascot({ mood = "idle", config = NO_OUTFIT, size = 160, message, bubbleSide = "top", className, seasonal = true, groundShadow = true, face }: Props) {
  const skin = SKINS[config.skin] ?? SKINS.default;
  const art = skin.art ?? DEFAULT_ART;
  // Fur with its own illustration needs no recolouring filter.
  const furFilter = skin.art ? undefined : skin.filter;
  const season = useSeason();
  const worn = { head: config.head, face: config.face };
  // Nothing on? Put on the holiday piece; headphones go on while Miu listens.
  const seasonSlot = season ? ACCESSORY_SLOT[season.accessory] : undefined;
  if (worn.head === "none" && worn.face === "none" && seasonal && season) worn[seasonSlot === "face" ? "face" : "head"] = season.accessory;
  if (mood === "listening" && worn.head === "none") worn.head = "headphones";
  const height = size * 1.1;

  return (
    <div className={cn("relative inline-flex select-none justify-center", className)} style={{ width: size, height }}>
      <AnimatePresence>
        {message && (
          <motion.div
            key={message}
            initial={{ opacity: 0, scale: 0.6, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: "spring", stiffness: 400, damping: 22 }}
            className={cn(
              "absolute z-10 w-max max-w-[220px] rounded-2xl border-2 border-line bg-surface px-3 py-2 text-sm font-semibold text-ink shadow-brut-sm",
              bubbleSide === "top" && "bottom-[100%] left-1/2 mb-1 -translate-x-1/2",
              bubbleSide === "right" && "left-[88%] top-2 max-md:bottom-[100%] max-md:left-1/2 max-md:top-auto max-md:mb-1 max-md:-translate-x-1/2",
              // On phones Miu stands at the right edge, so the bubble hangs above it and grows leftwards instead of off-screen.
              bubbleSide === "left" && "right-[88%] top-2 max-md:bottom-[100%] max-md:right-0 max-md:top-auto max-md:mb-1 max-md:max-w-[min(260px,calc(100vw-2.5rem))] max-md:line-clamp-2",
            )}
            role="status"
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* soft ground shadow */}
      {groundShadow && <motion.span
        aria-hidden
        className="absolute bottom-0 left-1/2 h-[6%] w-[55%] -translate-x-1/2 rounded-[50%] bg-black/15 blur-[2px]"
        animate={mood === "happy" ? { scaleX: [1, 0.7, 1, 0.85, 1], opacity: [1, 0.5, 1, 0.7, 1] } : { scaleX: 1, opacity: 1 }}
        // Looping only while it hops: an endless tween to a single value makes the browser's animation engine throw.
        transition={mood === "happy" ? transitionFor(mood) : { duration: 0.3 }}
      />}

      <Companion id={config.pet} mood={mood} size={size} />

      <motion.div
        className="relative h-full"
        style={{ aspectRatio: `${art.w} / ${art.h}`, originX: 0.5, originY: 1 }}
        animate={MOTION[mood]}
        transition={transitionFor(mood)}
        role="img"
        aria-label={`Mascot Miu đang ${MOOD_LABEL[mood]}`}
      >
        <Image
          src={art.src}
          alt=""
          width={art.w}
          height={art.h}
          sizes={`${Math.ceil(size)}px`}
          draggable={false}
          className="pointer-events-none h-full w-full object-contain drop-shadow-[0_4px_0_rgba(0,0,0,0.08)] transition-[filter] duration-500"
          style={{ filter: [furFilter, mood === "sad" ? "saturate(0.7)" : ""].filter(Boolean).join(" ") || undefined }}
          priority={size >= 140}
        />
        {face && <LiveFace art={art} face={face} />}
        <svg viewBox={`0 0 ${art.w} ${art.h}`} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <g transform={accessoryTransform(art)}>
            {/* glasses go over head pieces */}
            <Accessory id={worn.head} line={LINE} />
            <Accessory id={worn.face} line={LINE} />
          </g>
          <MoodEffects mood={mood} art={art} />
        </svg>
      </motion.div>
    </div>
  );
}

/** Miu standing still in an outfit: for small pictures, where many moving ones would be busy and slow. */
export function MascotStill({ config, size }: { config: MascotConfig; size: number }) {
  const skin = SKINS[config.skin] ?? SKINS.default;
  const art = skin.art ?? DEFAULT_ART;
  return (
    <span className="relative inline-flex justify-center" style={{ width: size, height: size * 1.1 }} aria-hidden>
      <span className="relative h-full" style={{ aspectRatio: `${art.w} / ${art.h}` }}>
        <Image src={art.src} alt="" width={art.w} height={art.h} sizes={`${size * 2}px`} draggable={false} className="h-full w-full object-contain" style={{ filter: skin.art ? undefined : skin.filter }} />
        <svg viewBox={`0 0 ${art.w} ${art.h}`} className="absolute inset-0 h-full w-full overflow-visible">
          <g transform={accessoryTransform(art)}>
            <Accessory id={config.head} line={LINE} />
            <Accessory id={config.face} line={LINE} />
          </g>
        </svg>
      </span>
      {config.pet !== "none" && (
        <span className="absolute bottom-0 left-[-12%]">
          <CompanionIcon id={config.pet} size={Math.round(size * 0.42)} />
        </span>
      )}
    </span>
  );
}

function star(x: number, y: number, r: number) {
  const k = r * 0.17;
  return `M${x} ${y - r} Q${x + k} ${y - k} ${x + r} ${y} Q${x + k} ${y + k} ${x} ${y + r} Q${x - k} ${y + k} ${x - r} ${y} Q${x - k} ${y - k} ${x} ${y - r} Z`;
}

function heart(x: number, y: number, s = 2.4) {
  return `M${x} ${y} c ${-1.5 * s} ${-5 * s} ${-9 * s} ${-5 * s} ${-9 * s} ${s} c 0 ${4 * s} ${6 * s} ${7 * s} ${9 * s} ${10 * s} c ${3 * s} ${-3 * s} ${9 * s} ${-6 * s} ${9 * s} ${-10 * s} c 0 ${-6 * s} ${-7.5 * s} ${-6 * s} ${-9 * s} ${-1 * s} z`;
}

/** Little effects around the character, in image pixel space (576×720). */
function MoodEffects({ mood, art }: { mood: MascotMood; art: MascotArt }) {
  return (
    <AnimatePresence>
      {mood === "sad" && (
        <motion.path
          key="tear"
          d={`M${art.eyeL.x - 18} ${art.eyeL.y + 34} q-12 22 0 28 q12 -6 0 -28 Z`}
          fill="#9bd7ff"
          stroke={LINE}
          strokeWidth="3"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: [0, 1, 1, 0], y: [-6, 0, 40, 64] }}
          transition={{ duration: 1.6, repeat: Infinity }}
        />
      )}
      {mood === "happy" && (
        <motion.g key="sparkles" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          {(
            [
              [40, 120, "#ffcf33"],
              [540, 140, "#ff6f9f"],
              [20, 420, "#ff6f9f"],
              [556, 400, "#ffcf33"],
            ] as const
          ).map(([x, y, c], i) => (
            <motion.path
              key={i}
              d={star(x, y, 26)}
              fill={c}
              stroke={LINE}
              strokeWidth="3"
              animate={{ scale: [0.3, 1.15, 0.3], rotate: [0, 45] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.22 }}
              style={{ originX: 0.5, originY: 0.5 }}
            />
          ))}
          {[110, 470].map((x, i) => (
            <motion.path
              key={`h${x}`}
              d={heart(x, 60)}
              fill="#ff4d8d"
              stroke={LINE}
              strokeWidth="3"
              animate={{ y: [30, -40], opacity: [0, 1, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.7 }}
            />
          ))}
        </motion.g>
      )}
      {mood === "thinking" && (
        <motion.g key="think" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          {[
            [470, 90, 11],
            [508, 52, 16],
            [552, 6, 24],
          ].map(([x, y, r], i) => (
            <motion.circle
              key={i}
              cx={x}
              cy={y}
              r={r}
              fill="#fff"
              stroke={LINE}
              strokeWidth="4"
              animate={{ opacity: [0.25, 1, 0.25] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.25 }}
            />
          ))}
        </motion.g>
      )}
      {(mood === "listening" || mood === "talking") && (
        <motion.g key="notes" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          {[0, 1].map((i) => (
            <motion.text
              key={i}
              x={i ? 520 : 10}
              y="200"
              fontSize="64"
              fontWeight="800"
              fill={mood === "talking" ? "#ffcf33" : "#ff4d8d"}
              stroke={LINE}
              strokeWidth="2"
              animate={{ y: [220, 130], opacity: [0, 1, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.8 }}
            >
              {mood === "talking" ? "✦" : "♪"}
            </motion.text>
          ))}
        </motion.g>
      )}
    </AnimatePresence>
  );
}
