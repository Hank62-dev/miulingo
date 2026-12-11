"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, type Transition } from "framer-motion";
import { cn } from "@/lib/utils";
import { SKINS, type MascotConfig, type MascotMood } from "./mascot-data";

type Props = {
  mood?: MascotMood;
  config?: MascotConfig;
  size?: number;
  /** Follow the pointer with the eyes. */
  track?: boolean;
  message?: string | null;
  bubbleSide?: "left" | "right" | "top";
  className?: string;
};

const STROKE = "#111111";

/**
 * Miu — the PinkLingo space cat. Pure SVG + Framer Motion, so it scales,
 * themes and reacts without shipping animation files.
 */
export function Mascot({
  mood = "idle",
  config = { skin: "default", accessory: "none" },
  size = 160,
  track = true,
  message,
  bubbleSide = "top",
  className,
}: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const skin = SKINS[config.skin] ?? SKINS.default;

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const eyeX = useSpring(px, { stiffness: 220, damping: 18 });
  const eyeY = useSpring(py, { stiffness: 220, damping: 18 });

  useEffect(() => {
    if (!track) return;
    const onMove = (e: PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height * 0.43);
      const dist = Math.hypot(dx, dy) || 1;
      const reach = Math.min(dist / 120, 1) * 4.5;
      px.set((dx / dist) * reach);
      py.set((dy / dist) * reach);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [track, px, py]);

  const bodyAnim: Record<MascotMood, { y?: number[]; rotate?: number[]; scale?: number[] }> = {
    idle: { y: [0, -5, 0] },
    wave: { y: [0, -4, 0] },
    happy: { y: [0, -22, 0, -12, 0], rotate: [0, -4, 4, 0] },
    sad: { y: [0, 3, 0], rotate: [0, -3, -3, 0] },
    listening: { rotate: [0, 3, 0, -3, 0] },
    thinking: { rotate: [0, -4, -4, 0], y: [0, -2, 0] },
    talking: { y: [0, -3, 0], scale: [1, 1.02, 1] },
  };
  const bodyTransition: Transition =
    mood === "happy"
      ? { duration: 0.9, repeat: Infinity, repeatDelay: 0.4, ease: "easeOut" }
      : mood === "talking"
        ? { duration: 0.5, repeat: Infinity }
        : { duration: mood === "idle" ? 3.2 : 2, repeat: Infinity, ease: "easeInOut" };

  return (
    <div className={cn("relative inline-flex select-none", className)} style={{ width: size, height: size * 1.1 }}>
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
              bubbleSide === "right" && "left-[88%] top-2",
              bubbleSide === "left" && "right-[88%] top-2",
            )}
            role="status"
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.svg
        ref={ref}
        viewBox="0 0 200 220"
        width={size}
        height={size * 1.1}
        animate={bodyAnim[mood]}
        transition={bodyTransition}
        style={{ originX: "50%", originY: "90%" }}
        aria-label={`Mascot Miu đang ${MOOD_LABEL[mood]}`}
        role="img"
      >
        {/* shadow */}
        <ellipse cx="100" cy="212" rx="46" ry="6" fill="#111" opacity="0.12" />

        {/* antenna */}
        <motion.g
          animate={{ rotate: mood === "happy" ? [0, 18, -18, 0] : [0, 6, -6, 0] }}
          transition={{ duration: mood === "happy" ? 0.6 : 2.4, repeat: Infinity }}
          style={{ originX: 0.5, originY: 1 }}
        >
          <line x1="100" y1="40" x2="100" y2="14" stroke={STROKE} strokeWidth="4" strokeLinecap="round" />
          <circle cx="100" cy="12" r="7" fill={skin.accent} stroke={STROKE} strokeWidth="3.5" />
        </motion.g>

        {/* body */}
        <ellipse cx="100" cy="172" rx="50" ry="38" fill={skin.body} stroke={STROKE} strokeWidth="4" />
        <ellipse cx="100" cy="180" rx="28" ry="20" fill={skin.belly} />
        <circle cx="100" cy="166" r="6" fill={skin.accent} stroke={STROKE} strokeWidth="3" />

        {/* left arm */}
        <motion.ellipse
          cx="54" cy="164" rx="12" ry="20"
          fill={skin.body} stroke={STROKE} strokeWidth="4"
          animate={{ rotate: mood === "happy" ? [20, -40, 20] : 20 }}
          transition={{ duration: 0.5, repeat: mood === "happy" ? Infinity : 0 }}
          style={{ originX: 0.5, originY: 0.1 }}
        />
        {/* right arm (waves) */}
        <motion.ellipse
          cx="146" cy="164" rx="12" ry="20"
          fill={skin.body} stroke={STROKE} strokeWidth="4"
          animate={{
            rotate:
              mood === "wave" ? [-20, -130, -100, -130, -20]
              : mood === "happy" ? [-20, 40, -20]
              : mood === "thinking" ? -150
              : -20,
          }}
          transition={{ duration: mood === "wave" ? 1.4 : 0.5, repeat: mood === "wave" || mood === "happy" ? Infinity : 0, repeatDelay: mood === "wave" ? 0.6 : 0 }}
          style={{ originX: 0.5, originY: 0.1 }}
        />

        {/* head */}
        <motion.g
          animate={{ rotate: mood === "sad" ? -6 : mood === "listening" ? 5 : mood === "thinking" ? -8 : 0 }}
          transition={{ type: "spring", stiffness: 120, damping: 12 }}
          style={{ originX: 0.5, originY: 1 }}
        >
          {/* ears */}
          <path d="M50 70 L58 20 L92 48 Z" fill={skin.head} stroke={STROKE} strokeWidth="4" strokeLinejoin="round" />
          <path d="M150 70 L142 20 L108 48 Z" fill={skin.head} stroke={STROKE} strokeWidth="4" strokeLinejoin="round" />
          <path d="M60 58 L63 33 L80 48 Z" fill={skin.accent} />
          <path d="M140 58 L137 33 L120 48 Z" fill={skin.accent} />

          <circle cx="100" cy="96" r="58" fill={skin.head} stroke={STROKE} strokeWidth="4" />

          {/* eyes */}
          <Eyes mood={mood} eyeX={eyeX} eyeY={eyeY} pupil={skin.pupil} />

          {/* blush */}
          <ellipse cx="64" cy="116" rx="10" ry="6" fill={skin.accent} opacity={mood === "sad" ? 0.25 : 0.55} />
          <ellipse cx="136" cy="116" rx="10" ry="6" fill={skin.accent} opacity={mood === "sad" ? 0.25 : 0.55} />

          {/* nose */}
          <path d="M96 108 L104 108 L100 113 Z" fill={STROKE} />

          <Mouth mood={mood} />

          {/* whiskers */}
          <g stroke={STROKE} strokeWidth="2.5" strokeLinecap="round" opacity="0.8">
            <line x1="44" y1="106" x2="28" y2="102" />
            <line x1="44" y1="114" x2="28" y2="116" />
            <line x1="156" y1="106" x2="172" y2="102" />
            <line x1="156" y1="114" x2="172" y2="116" />
          </g>

          <Accessory id={config.accessory} mood={mood} />
        </motion.g>

        {/* sad tear */}
        <AnimatePresence>
          {mood === "sad" && (
            <motion.path
              d="M74 112 q-4 8 0 10 q4 -2 0 -10 Z"
              fill="#7dd3fc"
              stroke={STROKE}
              strokeWidth="1.5"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: [0, 1, 1, 0], y: [-4, 0, 14, 22] }}
              transition={{ duration: 1.6, repeat: Infinity }}
            />
          )}
        </AnimatePresence>

        {/* happy sparkles */}
        <AnimatePresence>
          {mood === "happy" && (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {[
                [30, 40],
                [172, 52],
                [24, 120],
                [178, 132],
              ].map(([x, y], i) => (
                <motion.path
                  key={i}
                  d={`M${x} ${y - 8} L${x + 2.5} ${y - 2.5} L${x + 8} ${y} L${x + 2.5} ${y + 2.5} L${x} ${y + 8} L${x - 2.5} ${y + 2.5} L${x - 8} ${y} L${x - 2.5} ${y - 2.5} Z`}
                  fill="#f59e0b"
                  stroke={STROKE}
                  strokeWidth="1.5"
                  animate={{ scale: [0.4, 1.2, 0.4], rotate: [0, 90] }}
                  transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.2 }}
                  style={{ originX: 0.5, originY: 0.5 }}
                />
              ))}
            </motion.g>
          )}
        </AnimatePresence>
      </motion.svg>
    </div>
  );
}

const MOOD_LABEL: Record<MascotMood, string> = {
  idle: "chờ bạn",
  wave: "vẫy tay chào",
  happy: "nhảy múa vui mừng",
  sad: "buồn",
  listening: "lắng nghe",
  thinking: "suy nghĩ",
  talking: "nói chuyện",
};

function Eyes({
  mood,
  eyeX,
  eyeY,
  pupil,
}: {
  mood: MascotMood;
  eyeX: ReturnType<typeof useSpring>;
  eyeY: ReturnType<typeof useSpring>;
  pupil: string;
}) {
  if (mood === "happy") {
    // ^ ^ eyes
    return (
      <g stroke={STROKE} strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M68 96 Q78 82 88 96" />
        <path d="M112 96 Q122 82 132 96" />
      </g>
    );
  }
  return (
    <motion.g
      animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
      transition={{ duration: 4, repeat: Infinity, times: [0, 0.92, 0.95, 0.98, 1] }}
      style={{ originX: 0.5, originY: 0.5 }}
    >
      {[78, 122].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy="92" rx="13" ry="15" fill="#fff" stroke={STROKE} strokeWidth="3.5" />
          <motion.g style={{ x: eyeX, y: eyeY }}>
            <circle cx={cx} cy={mood === "sad" ? 96 : mood === "thinking" ? 88 : 93} r="7" fill={pupil} />
            <circle cx={cx + 2.5} cy={mood === "sad" ? 93 : mood === "thinking" ? 85 : 90} r="2.4" fill="#fff" />
          </motion.g>
        </g>
      ))}
      {mood === "sad" && (
        <g stroke={STROKE} strokeWidth="3.5" strokeLinecap="round">
          <line x1="66" y1="74" x2="86" y2="70" />
          <line x1="134" y1="74" x2="114" y2="70" />
        </g>
      )}
    </motion.g>
  );
}

function Mouth({ mood }: { mood: MascotMood }) {
  switch (mood) {
    case "happy":
      return <path d="M86 118 Q100 138 114 118 Z" fill="#ff7aa8" stroke={STROKE} strokeWidth="3.5" strokeLinejoin="round" />;
    case "sad":
      return <path d="M90 128 Q100 118 110 128" fill="none" stroke={STROKE} strokeWidth="3.5" strokeLinecap="round" />;
    case "talking":
      return (
        <motion.ellipse
          cx="100" cy="122" rx="7" ry="5"
          fill="#ff7aa8" stroke={STROKE} strokeWidth="3"
          animate={{ ry: [2, 7, 3, 6, 2] }}
          transition={{ duration: 0.6, repeat: Infinity }}
        />
      );
    case "thinking":
      return <path d="M93 122 Q100 119 108 121" fill="none" stroke={STROKE} strokeWidth="3.5" strokeLinecap="round" />;
    default:
      return (
        <path d="M90 116 Q95 123 100 116 Q105 123 110 116" fill="none" stroke={STROKE} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      );
  }
}

function Accessory({ id, mood }: { id: string; mood: MascotMood }) {
  const showHeadphones = id === "headphones" || mood === "listening";
  return (
    <g>
      {showHeadphones && (
        <g>
          <path d="M42 96 Q42 30 100 30 Q158 30 158 96" fill="none" stroke={STROKE} strokeWidth="7" strokeLinecap="round" />
          <rect x="32" y="84" width="20" height="34" rx="9" fill="#ff4d8d" stroke={STROKE} strokeWidth="4" />
          <rect x="148" y="84" width="20" height="34" rx="9" fill="#ff4d8d" stroke={STROKE} strokeWidth="4" />
        </g>
      )}
      {id === "sunglasses" && (
        <g>
          <rect x="60" y="80" width="34" height="22" rx="8" fill="#111" stroke={STROKE} strokeWidth="3" />
          <rect x="106" y="80" width="34" height="22" rx="8" fill="#111" stroke={STROKE} strokeWidth="3" />
          <line x1="94" y1="88" x2="106" y2="88" stroke={STROKE} strokeWidth="4" />
          <path d="M66 86 L76 86" stroke="#ff4d8d" strokeWidth="3" strokeLinecap="round" />
          <path d="M112 86 L122 86" stroke="#ff4d8d" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {id === "cap" && (
        <g>
          <path d="M52 62 Q100 10 148 62 Z" fill="#ff4d8d" stroke={STROKE} strokeWidth="4" strokeLinejoin="round" />
          <path d="M120 58 Q160 50 176 64 Q150 70 128 64 Z" fill="#111" stroke={STROKE} strokeWidth="3" />
          <circle cx="100" cy="30" r="5" fill="#111" />
        </g>
      )}
      {id === "crown" && (
        <path d="M68 50 L72 18 L86 36 L100 12 L114 36 L128 18 L132 50 Z" fill="#f59e0b" stroke={STROKE} strokeWidth="4" strokeLinejoin="round" />
      )}
      {id === "bow" && (
        <g transform="translate(128 46) rotate(20)">
          <path d="M0 0 L-20 -12 L-20 12 Z" fill="#ff4d8d" stroke={STROKE} strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M0 0 L20 -12 L20 12 Z" fill="#ff4d8d" stroke={STROKE} strokeWidth="3.5" strokeLinejoin="round" />
          <circle r="6" fill="#111" />
        </g>
      )}
      {id === "glasses" && (
        <g fill="none" stroke={STROKE} strokeWidth="3.5">
          <circle cx="78" cy="92" r="17" />
          <circle cx="122" cy="92" r="17" />
          <line x1="95" y1="90" x2="105" y2="90" />
        </g>
      )}
      {id === "flower" && (
        <g transform="translate(60 50)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-9" rx="6" ry="9" fill="#fff" stroke={STROKE} strokeWidth="2.5" transform={`rotate(${a})`} />
          ))}
          <circle r="6" fill="#f59e0b" stroke={STROKE} strokeWidth="2.5" />
        </g>
      )}
    </g>
  );
}
