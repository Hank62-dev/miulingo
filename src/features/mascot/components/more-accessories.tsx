// The second batch of accessories, in the same 200×220 head space as accessories.tsx (eyes at 72,100 and 128,100).

const PINK = "#ff5c9a";
const PINK_LIGHT = "#ffb3d1";
const GOLD = "#ffc83d";

const EYES = [72, 128];
const EYE_Y = 100;

export function MoreAccessory({ id, line }: { id: string; line: string }) {
  const s = { stroke: line, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  switch (id) {
    // ---- Head ----
    case "sprout":
      return (
        <g transform="translate(100 44)">
          <path d="M0 2 C -3 -10, 2 -18, 0 -28" fill="none" stroke={line} strokeWidth="9" strokeLinecap="round" />
          <path d="M0 2 C -3 -10, 2 -18, 0 -28" fill="none" stroke="#5cbf6a" strokeWidth="4" strokeLinecap="round" />
          <path d="M0 -26 C -8 -46, -32 -46, -38 -34 C -32 -20, -12 -18, 0 -26 Z" fill="#7ed986" {...s} />
          <path d="M0 -26 C 6 -50, 30 -54, 38 -42 C 34 -26, 14 -20, 0 -26 Z" fill="#9be89b" {...s} />
          <path d="M-8 -29 C -16 -35, -22 -36, -29 -34" fill="none" stroke="#3f9a50" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M8 -30 C 15 -38, 22 -42, 30 -41" fill="none" stroke="#3f9a50" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case "bunnyears":
      return (
        <g>
          {[
            [78, -12],
            [122, 12],
          ].map(([x, r]) => (
            <g key={x} transform={`translate(${x} 36) rotate(${r})`}>
              <path d="M-13 4 C -20 -28, -12 -58, 0 -58 C 12 -58, 20 -28, 13 4 Z" fill="#fff" {...s} />
              <path d="M-6 0 C -10 -24, -6 -45, 0 -45 C 6 -45, 10 -24, 6 0 Z" fill="#ffb3d1" />
            </g>
          ))}
          <path d="M42 62 C 60 28, 140 28, 158 62" fill="none" stroke={line} strokeWidth="12" strokeLinecap="round" />
          <path d="M42 62 C 60 28, 140 28, 158 62" fill="none" stroke={PINK} strokeWidth="6.5" strokeLinecap="round" />
          <path d="M62 43 C 72 37, 82 35, 90 34" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
        </g>
      );
    case "nonla":
      return (
        <g transform="rotate(-5 100 50)">
          <path d="M100 -22 C 112 -14, 172 32, 190 52 C 150 70, 50 70, 10 52 C 28 32, 88 -14, 100 -22 Z" fill="#f6e2ab" {...s} />
          <path d="M100 -20 C 84 4, 62 36, 52 62 C 34 60, 20 57, 12 52 C 30 32, 84 -10, 100 -20 Z" fill="#fff4d1" opacity="0.8" />
          <path d="M74 -2 Q100 6 126 -2 M54 15 Q100 29 146 15 M33 33 Q100 52 167 33" fill="none" stroke="#c99a4b" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M10 52 C 50 70, 150 70, 190 52" fill="none" stroke="#c99a4b" strokeWidth="5" strokeLinecap="round" />
          <path d="M10 52 C 50 70, 150 70, 190 52" fill="none" stroke={line} strokeWidth="2" strokeLinecap="round" transform="translate(0 3)" />
          {/* a lotus painted on the front */}
          <g transform="translate(108 42)">
            {[-44, 44, -22, 22, 0].map((a) => (
              <path key={a} d="M0 4 C -7 -4, -5 -14, 0 -19 C 5 -14, 7 -4, 0 4 Z" fill={a === 0 ? PINK_LIGHT : "#ff8fb8"} stroke={line} strokeWidth="1.8" strokeLinejoin="round" transform={`rotate(${a})`} />
            ))}
          </g>
        </g>
      );
    case "nightcap":
      return (
        <g transform="rotate(-4 100 50)">
          <path d="M46 52 C 50 6, 108 -22, 150 2 C 176 18, 184 46, 180 72 C 170 62, 160 44, 146 36 C 150 42, 153 48, 154 54 Z" fill="#b9a3ff" {...s} />
          <path d="M64 30 C 74 14, 94 2, 112 -1" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.5" />
          {[
            [86, 26, 5],
            [118, 14, 4],
            [124, 36, 5],
            [158, 30, 4],
          ].map(([x, y, r]) => (
            <path key={x} d={star(x, y, r)} fill="#fff3b8" />
          ))}
          <rect x="38" y="44" width="124" height="20" rx="10" fill="#fff" {...s} />
          <path d={star(179, 78, 14)} fill={GOLD} {...s} strokeWidth={2.6} />
        </g>
      );
    case "froghat":
      return (
        <g>
          {[68, 132].map((x) => (
            <g key={x}>
              <circle cx={x} cy="14" r="17" fill="#83d67c" {...s} />
              <circle cx={x} cy="13" r="10.5" fill="#fff" stroke={line} strokeWidth="2.2" />
              <circle cx={x + (x < 100 ? 2 : -2)} cy="14" r="6" fill={line} />
              <circle cx={x + (x < 100 ? 0 : -4)} cy="11" r="2.2" fill="#fff" />
            </g>
          ))}
          <path d="M40 60 C 38 14, 162 14, 160 60 C 122 50, 78 50, 40 60 Z" fill="#83d67c" {...s} />
          <path d="M56 40 C 60 32, 66 28, 73 27" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
          <path d="M86 37 Q93 44 100 37 Q107 44 114 37" fill="none" stroke={line} strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="76" cy="41" rx="6" ry="3.6" fill="#ff9cc0" />
          <ellipse cx="124" cy="41" rx="6" ry="3.6" fill="#ff9cc0" />
        </g>
      );
    case "mushroom":
      return (
        <g transform="rotate(6 100 50)">
          <path d="M66 50 C 64 62, 136 62, 134 50 Z" fill="#fff1dc" {...s} />
          <path d="M28 46 C 26 -2, 70 -22, 100 -22 C 130 -22, 174 -2, 172 46 C 166 60, 34 60, 28 46 Z" fill="#f2456e" {...s} />
          <path d="M44 18 C 52 4, 66 -5, 80 -9" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.5" />
          <g fill="#fff" stroke={line} strokeWidth="2">
            <ellipse cx="102" cy="2" rx="14" ry="11" />
            <ellipse cx="62" cy="28" rx="11" ry="10" />
            <ellipse cx="140" cy="24" rx="12" ry="11" />
            <ellipse cx="101" cy="39" rx="9" ry="7" />
          </g>
        </g>
      );
    case "chef":
      return (
        <g transform="rotate(8 100 50)">
          <path d="M62 34 C 34 30, 34 -8, 62 -8 C 66 -32, 98 -38, 108 -20 C 126 -34, 152 -14, 142 4 C 160 14, 152 36, 138 36 Z" fill="#fff" {...s} />
          <path d="M82 28 L80 8 M101 28 L101 4 M120 28 L122 10" fill="none" stroke="#dcd3e4" strokeWidth="3" strokeLinecap="round" />
          <path d="M56 30 C 80 24, 122 24, 146 30 L 143 54 C 120 48, 82 48, 59 54 Z" fill="#fff" {...s} />
          <path d="M57 42 C 82 36, 120 36, 144.500 42 L 143 54 C 120 48, 82 48, 59 54 Z" fill={PINK} {...s} strokeWidth={2.2} />
        </g>
      );
    case "grad":
      return (
        <g transform="rotate(-7 100 40)">
          <path d="M58 26 L58 54 C 78 64, 122 64, 142 54 L142 26 Z" fill="#3d3566" {...s} />
          <path d="M100 -16 L178 16 L100 46 L22 16 Z" fill="#544a8a" {...s} />
          <path d="M100 -9 L48 13" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.3" />
          <path d="M100 15 C 126 16, 150 22, 158 30 L158 54" fill="none" stroke={line} strokeWidth="6.5" strokeLinecap="round" />
          <path d="M100 15 C 126 16, 150 22, 158 30 L158 54" fill="none" stroke={GOLD} strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="100" cy="15" rx="6" ry="4" fill={GOLD} stroke={line} strokeWidth="2" />
          <path d="M152 54 L164 54 L168 76 L148 76 Z" fill={GOLD} {...s} strokeWidth={2.5} />
          <path d="M155 62 L154 74 M161 62 L162 74" stroke="#c98500" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    // ---- Face ----
    case "bandaid":
      return (
        <g transform="translate(151 121) rotate(-22)">
          <rect x="-18" y="-8" width="36" height="16" rx="8" fill="#ffc9a3" {...s} strokeWidth={2.6} />
          <rect x="-7" y="-6.700" width="14" height="13.400" fill="#ffe6d3" />
          <path d="M0 4 c -5 -3 -6 -5 -6 -7 c 0 -4 5 -4 6 -1 c 1 -3 6 -3 6 1 c 0 2 -1 4 -6 7 Z" fill={PINK} />
          <g fill="#d98f61">
            <circle cx="-12" cy="-2" r="1.200" />
            <circle cx="-12" cy="3" r="1.200" />
            <circle cx="12" cy="-2" r="1.200" />
            <circle cx="12" cy="3" r="1.200" />
          </g>
        </g>
      );
    case "moustache":
      return (
        <g transform="translate(100 117)">
          <path d="M0 -2 C -8 -11, -20 -8, -26 0 C -30 5, -37 4, -39 -1 C -40 12, -26 17, -15 12 C -8 9, -3 6, 0 4 C 3 6, 8 9, 15 12 C 26 17, 40 12, 39 -1 C 37 4, 30 5, 26 0 C 20 -8, 8 -11, 0 -2 Z" fill="#6b3f4f" {...s} strokeWidth={2.6} />
          <path d="M-20 -1 C -16 -4, -12 -4, -8 -2" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.4" />
        </g>
      );
    case "roundshades":
      return (
        <g>
          {EYES.map((x) => (
            <g key={x}>
              <circle cx={x} cy={EYE_Y} r="21" fill="#ff9a3d" fillOpacity="0.55" stroke={line} strokeWidth="7" />
              <circle cx={x} cy={EYE_Y} r="21" fill="none" stroke={GOLD} strokeWidth="3.4" />
              <path d={`M${x - 12} ${EYE_Y + 3} L${x + 2} ${EYE_Y - 12} M${x - 5} ${EYE_Y + 8} L${x + 9} ${EYE_Y - 7}`} stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
            </g>
          ))}
          <path d="M93 97 Q100 89 107 97" fill="none" stroke={line} strokeWidth="6.5" strokeLinecap="round" />
          <path d="M93 97 Q100 89 107 97" fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case "pixelshades": {
      // One silhouette on a 6-unit grid, so there are no seams between the blocks.
      const lens = (x: number) => `M${x} 90 h42 v12 h-6 v6 h-6 v6 h-18 v-6 h-6 v-6 h-6 Z`;
      return (
        <g>
          <path d={`M40 84 h120 v6 h-10 ${""}H40 Z`} fill="#2a1a33" stroke={line} strokeWidth="3" strokeLinejoin="miter" />
          <path d={`${lens(51)} ${lens(107)}`} fill="#2a1a33" stroke={line} strokeWidth="3" strokeLinejoin="miter" />
          <g fill="#ff8fbf">
            {[57, 113].map((x) => (
              <path key={x} d={`M${x} 90 h6 v6 h6 v6 h-6 v-6 h-6 Z M${x + 12} 90 h6 v6 h6 v6 h-6 v-6 h-6 Z`} />
            ))}
          </g>
        </g>
      );
    }
    default:
      return null;
  }
}

function star(x: number, y: number, r: number) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    const rr = i % 2 ? r * 0.48 : r;
    return `${(x + rr * Math.cos(a)).toFixed(1)} ${(y + rr * Math.sin(a)).toFixed(1)}`;
  });
  return `M${pts.join(" L")} Z`;
}

/** Where each one sits, to frame it as a shop icon. */
export const MORE_ICON_BOX: Record<string, string> = {
  sprout: "58 -10 84 60",
  bunnyears: "34 -26 132 94",
  nonla: "4 -28 192 104",
  nightcap: "34 -20 166 118",
  froghat: "34 -8 132 74",
  mushroom: "20 -28 160 94",
  chef: "36 -40 124 104",
  grad: "16 -24 168 104",
  bandaid: "128 102 46 38",
  moustache: "56 100 88 36",
  roundshades: "44 70 112 60",
  pixelshades: "36 78 128 42",
};
