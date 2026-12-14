import Image from "next/image";
import { DEFAULT_ART, SKINS } from "@/features/mascot/lib/mascot-data";

// Eye centres of the mascot head, shared so glasses sit exactly on the eyes.
export const EYE_L = { x: 72, y: 100 };
export const EYE_R = { x: 128, y: 100 };

const PINK = "#ff5c9a";
const PINK_LIGHT = "#ffb3d1";
const GOLD = "#ffc83d";
const GOLD_DARK = "#e89a00";

/** Accessories drawn in the mascot's 200×220 coordinate space, on top of the head. */
export function Accessory({ id, line }: { id: string; line: string }) {
  const s = { stroke: line, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  switch (id) {
    case "bow":
      return (
        <g transform="translate(140 44) rotate(18)">
          {/* tails */}
          <path d="M-3 4 L-10 24 L-3 20 L2 26 L4 6 Z" fill={PINK} {...s} />
          <path d="M3 4 L12 22 L5 19 L1 26" fill={PINK} {...s} />
          {/* loops */}
          <path d="M0 0 C -10 -18, -30 -16, -28 0 C -30 14, -10 14, 0 0 Z" fill={PINK} {...s} />
          <path d="M0 0 C 10 -18, 30 -16, 28 0 C 30 14, 10 14, 0 0 Z" fill={PINK} {...s} />
          <path d="M-8 -2 C -14 -8, -22 -8, -22 -2" fill="none" stroke={PINK_LIGHT} strokeWidth="3" strokeLinecap="round" />
          <path d="M8 -2 C 14 -8, 22 -8, 22 -2" fill="none" stroke={PINK_LIGHT} strokeWidth="3" strokeLinecap="round" />
          {/* knot */}
          <ellipse cx="0" cy="0" rx="7" ry="8" fill="#ff7fb0" {...s} />
          <circle cx="-2" cy="-3" r="2" fill="#fff" opacity="0.8" />
          {/* polka dots */}
          <circle cx="-18" cy="-4" r="2" fill="#fff" opacity="0.85" />
          <circle cx="18" cy="2" r="2" fill="#fff" opacity="0.85" />
        </g>
      );
    case "flower":
      return (
        <g transform="translate(56 46)">
          {[0, 72, 144, 216, 288].map((a) => (
            <path
              key={a}
              d="M0 0 C -9 -6, -10 -18, -4 -22 L0 -18 L4 -22 C 10 -18, 9 -6, 0 0 Z"
              fill="#ffd3e3"
              transform={`rotate(${a})`}
              {...s}
              strokeWidth={2.5}
            />
          ))}
          {[0, 72, 144, 216, 288].map((a) => (
            <path key={`v${a}`} d="M0 -4 L0 -12" stroke="#ff7fb0" strokeWidth="2" strokeLinecap="round" transform={`rotate(${a})`} />
          ))}
          <circle r="5" fill={GOLD} stroke={line} strokeWidth="2.5" />
          <circle cx="-1.5" cy="-1.5" r="1.4" fill="#fff" />
        </g>
      );
    case "glasses":
      return (
        <g>
          {[EYE_L, EYE_R].map((e) => (
            <g key={e.x}>
              <circle cx={e.x} cy={e.y} r="20" fill="#ffffff" fillOpacity="0.22" stroke={PINK} strokeWidth="5" />
              <circle cx={e.x} cy={e.y} r="20" fill="none" stroke={line} strokeWidth="1.6" opacity="0.6" />
              <path d={`M${e.x - 12} ${e.y - 9} Q${e.x - 6} ${e.y - 15} ${e.x + 1} ${e.y - 15}`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
            </g>
          ))}
          <path d={`M${EYE_L.x + 20} ${EYE_L.y - 3} Q100 ${EYE_L.y - 10} ${EYE_R.x - 20} ${EYE_R.y - 3}`} fill="none" stroke={PINK} strokeWidth="4.5" strokeLinecap="round" />
        </g>
      );
    case "sunglasses":
      // heart-shaped shades
      return (
        <g>
          {[EYE_L, EYE_R].map((e) => (
            <g key={e.x} transform={`translate(${e.x} ${e.y - 12})`}>
              <path d="M0 4 C -4 -8, -24 -8, -22 6 C -20 16, -6 22, 0 30 C 6 22, 20 16, 22 6 C 24 -8, 4 -8, 0 4 Z" fill="#3b1530" {...s} />
              <path d="M-14 2 C -10 -2, -6 -1, -4 3" stroke="#ff8fbf" strokeWidth="3" fill="none" strokeLinecap="round" />
              <circle cx="10" cy="4" r="2" fill="#ff8fbf" />
            </g>
          ))}
          <path d={`M${EYE_L.x + 20} ${EYE_L.y - 8} Q100 ${EYE_L.y - 14} ${EYE_R.x - 20} ${EYE_R.y - 8}`} fill="none" stroke={line} strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case "cap":
      return (
        <g>
          {/* brim */}
          <path d="M112 46 C 140 36, 172 40, 186 54 C 170 60, 140 58, 118 56 Z" fill="#ff8fbf" {...s} />
          {/* crown of the cap */}
          <path d="M44 58 C 44 22, 156 22, 156 58 C 120 50, 80 50, 44 58 Z" fill={PINK} {...s} />
          <path d="M100 26 L100 54" stroke={line} strokeWidth="2" opacity="0.35" />
          <path d="M60 44 C 66 34, 76 30, 84 29" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.6" />
          <circle cx="100" cy="25" r="5" fill="#fff" {...s} strokeWidth={2.5} />
          {/* little heart logo */}
          <path d="M124 42 c -1 -3 -6 -3 -6 1 c 0 3 4 5 6 7 c 2 -2 6 -4 6 -7 c 0 -4 -5 -4 -6 -1 z" fill="#fff" />
        </g>
      );
    case "headphones":
      return (
        <g>
          <path d="M30 104 C 24 30, 176 30, 170 104" fill="none" stroke={line} strokeWidth="11" strokeLinecap="round" />
          <path d="M30 104 C 24 30, 176 30, 170 104" fill="none" stroke={PINK_LIGHT} strokeWidth="6" strokeLinecap="round" />
          {/* tiny cat ears on the band */}
          <path d="M70 36 L74 22 L84 32 Z" fill={PINK} {...s} strokeWidth={2.5} />
          <path d="M130 36 L126 22 L116 32 Z" fill={PINK} {...s} strokeWidth={2.5} />
          {[24, 176].map((x) => (
            <g key={x}>
              <rect x={x - 12} y="88" width="24" height="38" rx="12" fill={PINK} {...s} />
              <rect x={x - 6} y="94" width="12" height="26" rx="6" fill="#fff" opacity="0.85" />
              <circle cx={x} cy="107" r="3" fill={PINK_LIGHT} />
            </g>
          ))}
        </g>
      );
    case "crown":
      return (
        <g transform="translate(100 30) rotate(-8)">
          <path d="M-30 14 L-34 -18 L-16 -2 L0 -26 L16 -2 L34 -18 L30 14 Z" fill={GOLD} {...s} />
          <path d="M-30 14 L30 14 L29 22 L-29 22 Z" fill={GOLD_DARK} {...s} />
          {[-34, 0, 34].map((x, i) => (
            <circle key={x} cx={x} cy={[-18, -26, -18][i]} r="4" fill="#fff" {...s} strokeWidth={2} />
          ))}
          <path d="M0 2 l5 6 l-5 6 l-5 -6 z" fill="#ff4d8d" {...s} strokeWidth={2} />
          <circle cx="-17" cy="10" r="3.2" fill="#7cc8ff" stroke={line} strokeWidth="1.8" />
          <circle cx="17" cy="10" r="3.2" fill="#7cc8ff" stroke={line} strokeWidth="1.8" />
          <path d="M-24 6 L-26 -8" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        </g>
      );
    // ---- Head ----
    case "beret":
      return (
        <g transform="translate(98 56) rotate(-10) scale(0.8)">
          <path d="M-58 8 C -62 -14, -22 -32, 14 -30 C 50 -28, 68 -10, 60 6 C 40 16, -36 18, -58 8 Z" fill="#e64980" {...s} />
          <path d="M-40 -8 C -28 -20, -10 -24, 8 -25" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.45" />
          <path d="M-56 8 C -32 18, 38 16, 60 6 L 58 15 C 36 25, -30 27, -55 17 Z" fill="#a61e57" {...s} />
          <path d="M14 -30 L 16 -40" stroke={line} strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    case "party": {
      // A striped cone: each stripe is the slice of the cone between two heights.
      const H = 60, B = 22;
      const at = (y: number) => B * (1 - y / H);
      const band = (y1: number, y2: number) => `M${-at(y1)} ${-y1} L${at(y1)} ${-y1} L${at(y2)} ${-y2} L${-at(y2)} ${-y2} Z`;
      return (
        <g transform="translate(116 50) rotate(14)">
          <path d={`M${-B} 0 L0 ${-H} L${B} 0 Z`} fill="#ff8fbf" {...s} />
          {[
            [8, 18],
            [28, 38],
            [46, 54],
          ].map(([a, b]) => (
            <path key={a} d={band(a, b)} fill={GOLD} />
          ))}
          <path d={`M${-B} 0 L0 ${-H} L${B} 0 Z`} fill="none" {...s} />
          <path d={`M${-B - 4} 2 Q 0 10 ${B + 4} 2 Q 0 -4 ${-B - 4} 2 Z`} fill="#fff" {...s} strokeWidth={2.5} />
          <circle cx="0" cy={-H - 4} r="7" fill="#7cc8ff" {...s} strokeWidth={2.5} />
          <circle cx="-2" cy={-H - 6} r="2" fill="#fff" />
        </g>
      );
    }
    case "halo":
      return (
        <g>
          <ellipse cx="100" cy="22" rx="38" ry="8.5" fill="none" stroke={line} strokeWidth="10" />
          <ellipse cx="100" cy="22" rx="38" ry="8.5" fill="none" stroke={GOLD} strokeWidth="6" />
          <path d="M72 17 Q 86 13 98 13" stroke="#fff6c8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d={starPath(148, 10, 7)} fill="#fff6c8" stroke={line} strokeWidth="1.8" />
          <path d={starPath(54, 32, 5)} fill="#fff6c8" stroke={line} strokeWidth="1.6" />
        </g>
      );
    case "starclip":
      return (
        <g transform="translate(60 54) rotate(-16)">
          <path d={starPath(0, 0, 15, 5, 0.48)} fill={GOLD} {...s} strokeWidth={2.6} />
          <path d="M-4 -5 L -1 -9" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
          <path d={starPath(20, -12, 8, 5, 0.48)} fill="#ff8fbf" {...s} strokeWidth={2.2} />
        </g>
      );
    // ---- Face ----
    case "starshades":
      return (
        <g>
          {[EYE_L, EYE_R].map((e) => (
            <g key={e.x}>
              <path d={starPath(e.x, e.y + 1, 25, 5, 0.55)} fill="#8f3fae" fillOpacity="0.72" {...s} strokeWidth={3.2} />
              <path d={`M${e.x - 9} ${e.y - 7} L ${e.x - 3} ${e.y - 12}`} stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
            </g>
          ))}
          <path d={`M${EYE_L.x + 16} ${EYE_L.y - 4} Q100 ${EYE_L.y - 11} ${EYE_R.x - 16} ${EYE_R.y - 4}`} fill="none" stroke={line} strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case "monocle":
      return (
        <g>
          <path d={`M${EYE_R.x + 14} ${EYE_R.y + 16} C ${EYE_R.x + 26} ${EYE_R.y + 40}, ${EYE_R.x + 10} ${EYE_R.y + 52}, ${EYE_R.x + 22} ${EYE_R.y + 70}`} fill="none" stroke={GOLD_DARK} strokeWidth="2.5" strokeDasharray="1 5" strokeLinecap="round" />
          <circle cx={EYE_R.x} cy={EYE_R.y} r="21" fill="#ffffff" fillOpacity="0.2" stroke={line} strokeWidth="9" />
          <circle cx={EYE_R.x} cy={EYE_R.y} r="21" fill="none" stroke={GOLD} strokeWidth="5" />
          <path d={`M${EYE_R.x - 12} ${EYE_R.y - 10} Q${EYE_R.x - 6} ${EYE_R.y - 16} ${EYE_R.x + 2} ${EYE_R.y - 16}`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.85" />
        </g>
      );
    case "cheekhearts":
      return (
        <g>
          {[
            [52, 118, -16],
            [150, 118, 16],
          ].map(([x, y, r]) => (
            <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
              <path d={heartPath(0, 0, 1.25)} fill="#ff4d6d" {...s} strokeWidth={2.2} />
              <circle cx="-4" cy="3" r="1.8" fill="#fff" opacity="0.85" />
            </g>
          ))}
          <path d={starPath(38, 104, 4)} fill="#fff6c8" stroke={line} strokeWidth="1.4" />
          <path d={starPath(164, 104, 4)} fill="#fff6c8" stroke={line} strokeWidth="1.4" />
        </g>
      );
    // ---- Neck ----
    case "scarf":
      return (
        <g transform="translate(0 9)">
          <path d="M120 160 C 122 176, 120 190, 124 204 L 142 198 C 138 184, 140 170, 138 156 Z" fill="#ff6f9f" {...s} />
          {[126, 132, 138].map((x) => (
            <path key={x} d={`M${x} ${202 - (x - 126) * 0.35} l 1 7`} stroke={line} strokeWidth="2.5" strokeLinecap="round" />
          ))}
          <path d="M46 138 C 70 160, 130 162, 156 138 L 160 156 C 132 182, 68 180, 42 156 Z" fill="#ff8fbf" {...s} />
          {[60, 80, 100, 120, 140].map((x) => (
            <path key={x} d={`M${x} ${150 + (x === 60 || x === 140 ? 0 : 5)} q 3 6 0 12`} stroke="#ff5c9a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          ))}
          <path d="M60 146 C 74 154, 90 157, 104 157" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.5" />
        </g>
      );
    case "bowtie":
      return (
        <g transform="translate(97 164) rotate(4) scale(1.15)">
          <path d="M-4 -3 C -14 -16, -30 -14, -30 0 C -30 14, -14 16, -4 3 Z" fill="#2b1d33" {...s} />
          <path d="M4 -3 C 14 -16, 30 -14, 30 0 C 30 14, 14 16, 4 3 Z" fill="#2b1d33" {...s} />
          <path d="M-24 -6 C -20 -9, -14 -9, -10 -6" stroke="#ff8fbf" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M24 -6 C 20 -9, 14 -9, 10 -6" stroke="#ff8fbf" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <rect x="-7" y="-8" width="14" height="16" rx="5" fill="#45304f" {...s} />
        </g>
      );
    case "pearls": {
      // Pearls hung along a curve under the collar, with a heart pendant.
      const pts = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        return [(1 - t) ** 2 * 52 + 2 * (1 - t) * t * 98 + t * t * 150, (1 - t) ** 2 * 146 + 2 * (1 - t) * t * 196 + t * t * 146];
      });
      return (
        <g>
          {pts.map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="5" fill="#fffaf2" stroke={line} strokeWidth="1.8" />
              <circle cx={x - 1.5} cy={y - 1.5} r="1.6" fill="#fff" />
            </g>
          ))}
          <path d={heartPath(100, 178, 1.3)} fill="#ff4d8d" {...s} strokeWidth={2.2} />
        </g>
      );
    }
    case "lei": {
      const pts = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        return [(1 - t) ** 2 * 50 + 2 * (1 - t) * t * 98 + t * t * 152, (1 - t) ** 2 * 140 + 2 * (1 - t) * t * 180 + t * t * 140];
      });
      const colors = ["#ff8fbf", "#ffd23f", "#ffffff"];
      return (
        <g transform="translate(0 9)">
          {pts.map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${i * 23})`}>
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx="0" cy="-6.5" rx="5.5" ry="7" transform={`rotate(${a})`} fill={colors[i % 3]} stroke={line} strokeWidth="2" />
              ))}
              <circle r="3.2" fill={i % 3 === 1 ? "#ff8a00" : GOLD} stroke={line} strokeWidth="1.5" />
            </g>
          ))}
        </g>
      );
    }
    // ---- Seasonal accessories (worn automatically during holidays) ----
    case "santa":
      return (
        <g transform="translate(100 40) rotate(-10)">
          <path d="M-52 14 C -44 -34, 30 -46, 54 -6 C 62 8, 70 20, 66 30 L 50 14 C 30 -2, -20 -2, -52 14 Z" fill="#e8344e" {...s} />
          <path d="M-20 -24 C -6 -32, 12 -32, 24 -26" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.45" />
          <rect x="-60" y="8" width="118" height="22" rx="11" fill="#fff" {...s} />
          <circle cx="68" cy="34" r="11" fill="#fff" {...s} />
        </g>
      );
    case "witch":
      return (
        <g transform="translate(100 34) rotate(-6)">
          <ellipse cx="0" cy="18" rx="72" ry="13" fill="#5b3fa8" {...s} />
          <path d="M-36 16 C -24 -10, -12 -40, 14 -62 C 18 -40, 26 -10, 38 16 Z" fill="#6f4fd0" {...s} />
          <path d="M-34 8 C -10 14, 14 14, 36 8 L 38 16 C 14 22, -12 22, -36 16 Z" fill={GOLD} {...s} strokeWidth={2.5} />
          <path d="M-2 -20 l3 6 l6 1 l-5 4 l1 6 l-5 -3 l-5 3 l1 -6 l-5 -4 l6 -1 z" fill={GOLD} stroke={line} strokeWidth="1.5" />
        </g>
      );
    case "mai":
      return (
        <g transform="translate(150 44)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-12" rx="9" ry="13" transform={`rotate(${a})`} fill="#ffd23f" {...s} strokeWidth={2.5} />
          ))}
          <circle cx="0" cy="0" r="6" fill="#ff8a00" {...s} strokeWidth={2} />
          <g transform="translate(-34 8) scale(0.6) rotate(20)">
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="0" cy="-12" rx="9" ry="13" transform={`rotate(${a})`} fill="#ff9ec4" {...s} strokeWidth={3.5} />
            ))}
            <circle cx="0" cy="0" r="6" fill="#ff5c9a" {...s} strokeWidth={3} />
          </g>
        </g>
      );
    case "wreath":
      return (
        <g>
          <path d="M40 58 C 60 20, 140 20, 160 58" fill="none" stroke="#3d9a5b" strokeWidth="10" strokeLinecap="round" />
          {[48, 70, 100, 130, 152].map((x, i) => (
            <g key={x} transform={`translate(${x} ${[50, 36, 30, 36, 50][i]})`}>
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx="0" cy="-6" rx="5" ry="7" transform={`rotate(${a})`} fill={i % 2 ? "#ffd23f" : "#ff9ec4"} stroke={line} strokeWidth="2" />
              ))}
              <circle r="3" fill="#fff" stroke={line} strokeWidth="1.5" />
            </g>
          ))}
        </g>
      );
    case "hearts":
      return (
        <g>
          <path d="M44 60 C 60 26, 140 26, 156 60" fill="none" stroke={line} strokeWidth="9" strokeLinecap="round" />
          <path d="M44 60 C 60 26, 140 26, 156 60" fill="none" stroke="#ff7fb0" strokeWidth="5" strokeLinecap="round" />
          {[
            [70, 16],
            [130, 16],
          ].map(([x, y]) => (
            <path key={x} d={`M${x} ${y + 8} c -2 -8 -16 -8 -16 2 c 0 8 10 14 16 20 c 6 -6 16 -12 16 -20 c 0 -10 -14 -10 -16 -2 z`} fill="#ff4d6d" {...s} />
          ))}
        </g>
      );
    default:
      return null;
  }
}

/** A star with `n` points around (x, y); `inner` is the inner radius as a share of `r`. */
function starPath(x: number, y: number, r: number, n = 4, inner = 0.38) {
  const pts = Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const rr = i % 2 ? r * inner : r;
    return `${(x + rr * Math.cos(a)).toFixed(1)} ${(y + rr * Math.sin(a)).toFixed(1)}`;
  });
  return `M${pts.join(" L")} Z`;
}

/** A heart whose notch is at (x, y). */
function heartPath(x: number, y: number, k = 1) {
  return `M${x} ${y} c ${-1.5 * k} ${-5 * k} ${-9 * k} ${-5 * k} ${-9 * k} ${k} c 0 ${4 * k} ${6 * k} ${7 * k} ${9 * k} ${10 * k} c ${3 * k} ${-3 * k} ${9 * k} ${-6 * k} ${9 * k} ${-10 * k} c 0 ${-6 * k} ${-7.5 * k} ${-6 * k} ${-9 * k} ${-1 * k} z`;
}

/** Where each accessory sits in the mascot's coordinate space — used to frame it as a shop icon. */
const ICON_BOX: Record<string, string> = {
  bow: "104 8 72 72",
  flower: "26 16 60 60",
  glasses: "44 64 112 72",
  sunglasses: "44 62 112 76",
  cap: "38 10 152 60",
  headphones: "6 20 188 112",
  crown: "60 -6 80 64",
  beret: "44 20 110 56",
  party: "84 -26 68 84",
  halo: "52 2 100 34",
  starclip: "36 26 56 48",
  starshades: "40 68 120 64",
  monocle: "96 70 64 106",
  cheekhearts: "32 96 136 40",
  scarf: "36 136 130 88",
  bowtie: "58 140 78 50",
  pearls: "40 134 122 64",
  lei: "36 132 130 72",
  santa: "36 -10 140 84",
  witch: "24 -32 152 74",
  mai: "100 10 74 58",
  wreath: "34 14 132 52",
  hearts: "38 6 124 58",
};

/** A shop icon: the accessory itself, or the cat's face in that fur colour. */
export function ItemIcon({ id, category, size = 56 }: { id: string; category: "accessory" | "skin"; size?: number }) {
  if (category === "skin") {
    const skin = SKINS[id] ?? SKINS.default;
    const art = skin.art ?? DEFAULT_ART;
    // The cat's face, cropped around its eyes so every fur's portrait lines up the same way.
    const k = (0.459 * size) / (art.eyeR.x - art.eyeL.x);
    const midX = (art.eyeL.x + art.eyeR.x) / 2, midY = (art.eyeL.y + art.eyeR.y) / 2;
    return (
      <span className="relative inline-block overflow-hidden" style={{ width: size, height: size }} aria-hidden>
        <Image
          src={art.src}
          alt=""
          width={art.w}
          height={art.h}
          sizes={`${size * 2}px`}
          className="absolute max-w-none"
          style={{ width: art.w * k, height: "auto", left: 0.475 * size - midX * k, top: 0.642 * size - midY * k, filter: skin.art ? undefined : skin.filter }}
        />
      </span>
    );
  }
  if (id === "none") {
    return (
      <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden>
        <circle cx="30" cy="30" r="20" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="5 6" opacity="0.5" />
        <path d="M30 20 Q31 29 40 30 Q31 31 30 40 Q29 31 20 30 Q29 29 30 20 Z" fill="#ffcf33" />
      </svg>
    );
  }
  return (
    <svg viewBox={ICON_BOX[id] ?? "0 0 200 220"} width={size} height={size} aria-hidden style={{ overflow: "visible" }}>
      <Accessory id={id} line="#4a2340" />
    </svg>
  );
}
