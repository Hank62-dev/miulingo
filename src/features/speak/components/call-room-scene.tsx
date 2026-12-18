"use client";

import { useState } from "react";

const BOOKS = [
  [0, 62, "#ff7aa8"],
  [24, 74, "#7fd5b2"],
  [48, 56, "#ffcf66"],
  [70, 68, "#9aa8ff"],
  [98, 60, "#ff9f80"],
  [122, 72, "#f7eef4"],
] as const;
const STARS = [[60, 70], [100, 150], [210, 210], [70, 240], [130, 60]] as const;
const BULBS = [[70, 118], [180, 141], [300, 138], [420, 119], [540, 92], [660, 78], [790, 76]] as const;

/** Miu's room behind it on a call, a little out of focus, with the learner's own time of day in the window. */
export function CallRoomScene() {
  const [night] = useState(() => {
    const h = new Date().getHours();
    return h < 6 || h >= 18;
  });
  const c = night
    ? { wall: "#4b2a4f", wall2: "#33203f", sky: "#1d1b45", sky2: "#4a3f86", wood: "#7a4a5c", frame: "#8c5a70", floor: "#2a1830" }
    : { wall: "#ffd9e4", wall2: "#ffc3d5", sky: "#a9dcff", sky2: "#e8f7ff", wood: "#d99a86", frame: "#fff6f2", floor: "#e7a79b" };
  return (
    <svg viewBox="0 0 900 1200" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 h-full w-full scale-105 blur-[3px]" aria-hidden>
      <defs>
        <linearGradient id="cr-wall" x2="0" y2="1">
          <stop stopColor={c.wall} />
          <stop offset="1" stopColor={c.wall2} />
        </linearGradient>
        <linearGradient id="cr-sky" x2="0" y2="1">
          <stop stopColor={c.sky} />
          <stop offset="1" stopColor={c.sky2} />
        </linearGradient>
        <radialGradient id="cr-lamp">
          <stop stopColor="#ffe2a8" stopOpacity={night ? 0.75 : 0.4} />
          <stop offset="1" stopColor="#ffe2a8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="900" height="1200" fill="url(#cr-wall)" />
      {/* window */}
      <g transform="translate(70 190)">
        <rect width="280" height="360" rx="26" fill={c.frame} />
        <rect x="18" y="18" width="244" height="324" rx="14" fill="url(#cr-sky)" />
        {night ? (
          <>
            <circle cx="180" cy="100" r="34" fill="#ffeec2" />
            {STARS.map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="4" fill="#fff" />
            ))}
          </>
        ) : (
          <g fill="#fff">
            <ellipse cx="90" cy="120" rx="52" ry="20" />
            <ellipse cx="120" cy="104" rx="34" ry="22" />
            <ellipse cx="190" cy="220" rx="44" ry="16" />
          </g>
        )}
        <path d="M140 18v324M18 180h244" stroke={c.frame} strokeWidth="14" />
      </g>
      {/* shelf */}
      <g transform="translate(590 400)">
        {BOOKS.map(([x, h, fill]) => (
          <rect key={x} x={x + 20} y={-h} width="20" height={h} rx="4" fill={fill} />
        ))}
        <path d="M196 0c-4-40-40-46-34-74 22 4 36 24 36 44 2-30 22-46 42-46 2 30-28 38-32 76Z" fill="#66b98f" />
        <rect x="178" y="-28" width="46" height="30" rx="8" fill="#fff" opacity=".85" />
        <rect width="250" height="20" rx="8" fill={c.wood} />
      </g>
      {/* lamp */}
      <circle cx="770" cy="720" r="300" fill="url(#cr-lamp)" />
      <path d="M770 760v250" stroke={c.wood} strokeWidth="12" />
      <path d="M715 770 742 670h56l27 100Z" fill="#fff1cf" />
      {/* string lights */}
      <path d="M-10 90Q220 190 450 110T910 80" fill="none" stroke={c.frame} strokeWidth="5" />
      {BULBS.map(([x, y], i) => (
        <circle key={x} cx={x} cy={y + 12} r="11" fill={["#ffcf66", "#ff8fb5", "#9be3c6"][i % 3]} />
      ))}
      <rect y="1000" width="900" height="200" fill={c.floor} />
    </svg>
  );
}
