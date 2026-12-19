import type { ReactNode } from "react";

/**
 * Scenery for the journey board, drawn for it: flat soft colours with Miu's plum outline, on a 100 × 100 sheet.
 * Things that stand on the ground end near y = 92 and bring their own shadow.
 */
const LINE = "#4a2340";
const Shadow = ({ w = 30, x = 50 }: { w?: number; x?: number }) => <ellipse cx={x} cy="92" rx={w} ry="5" fill="#3a1a3a" opacity=".2" stroke="none" />;
/** Light or shade laid over a shape, without an outline. */
const Lit = ({ d, c = "#fff", o = 0.45 }: { d: string; c?: string; o?: number }) => <path d={d} fill={c} opacity={o} stroke="none" />;
const Eyes = ({ x, y, gap = 12, r = 2.4 }: { x: number; y: number; gap?: number; r?: number }) => (
  <g fill={LINE} stroke="none">
    <circle cx={x - gap / 2} cy={y} r={r} />
    <circle cx={x + gap / 2} cy={y} r={r} />
  </g>
);
const Blush = ({ x, y, gap = 24 }: { x: number; y: number; gap?: number }) => (
  <g fill="#ff8fb8" opacity=".75" stroke="none">
    <ellipse cx={x - gap / 2} cy={y} rx="3.6" ry="2.3" />
    <ellipse cx={x + gap / 2} cy={y} rx="3.6" ry="2.3" />
  </g>
);
const Smile = ({ x, y, w = 6 }: { x: number; y: number; w?: number }) => <path d={`M${x - w / 2} ${y}q${w / 2} ${w * 0.7} ${w} 0`} fill="none" strokeWidth="2" />;
const CLOUD = "M24 70a15 15 0 0 1 0-30 20 20 0 0 1 37-9 17 17 0 0 1 19 13 13.5 13.5 0 0 1-2 26z";
const STAR = "M50 14l10.5 22.5 24.500 3-18 17 4.700 24.500L50 69 28.300 81l4.700-24.500-18-17 24.500-3z";

const pine = (leaf: string, dark: string, snow = false) => (
  <>
    <Shadow w={24} />
    <rect x="44" y="76" width="12" height="16" rx="2" fill="#a5694a" />
    <path d="M50 42L78 74q2 5-4 5H26q-6 0-4-5z" fill={dark} />
    <path d="M50 24L72 54q2 5-4 5H32q-6 0-4-5z" fill={leaf} />
    <path d="M50 7L66 34q2 5-4 5H38q-6 0-4-5z" fill={leaf} />
    {snow ? <path d="M50 7l12 20q-4 6-8 1-4 6-8 0-4 5-8-1zM31 50q5 8 10 1 4 7 9 1 5 6 9-1 6 6 10-1l3 5q1 4-4 4H32q-6 0-4-5zM25 70q6 7 11 1 6 7 13 1 7 6 13-1 7 6 13-1l3 4q2 5-4 5H26q-6 0-4-5z" fill="#fff" strokeWidth="2" /> : <Lit d="M48 14L37 33q5 1 8-1zM46 33L33 53q6 1 10-2z" />}
  </>
);

const cactus = (
  <>
    <Shadow w={24} />
    <path d="M42 92V30a9 9 0 0 1 18 0v28h6q4 0 4-4v-9a6.500 6.500 0 0 1 13 0v12q0 14-14 14h-9v21z" fill="#6cc48d" />
    <path d="M42 68h-7Q21 68 21 54V45a6.500 6.500 0 0 1 13 0v6q0 4 4 4h4" fill="#6cc48d" />
    <Lit d="M46 30a5 5 0 0 1 3-4v62h-3z" />
    <path d="M54 34v6m0 8v6m0 10v6m0 8v6" strokeWidth="2" opacity=".5" />
    <path d="M51 21q-9-2-7-8 5-2 7 3 2-5 7-3 2 6-7 8z" fill="#ff8fb8" strokeWidth="2.500" />
  </>
);

export const ART: Record<string, ReactNode> = {
  tree: (
    <>
      <Shadow />
      <path d="M43 62h14l3 30H40z" fill="#b0714f" />
      <path d="M50 8c14 0 20 9 20 15 10 2 16 10 14 20-2 12-12 16-19 15-5 7-24 8-30 0-9 1-18-5-19-15-1-10 5-18 14-20 0-7 7-15 20-15z" fill="#7fce7a" />
      <Lit d="M46 14c-9 1-11 8-11 13-9 1-14 7-12 14 4-7 9-8 16-8 0-8 2-13 7-19z" />
      <g fill="#ff6f91" strokeWidth="2">
        <circle cx="62" cy="33" r="4.500" />
        <circle cx="43" cy="46" r="4.500" />
        <circle cx="70" cy="48" r="4.500" />
      </g>
    </>
  ),
  bush: (
    <>
      <Shadow w={36} />
      <path d="M18 92q-9-15 6-23 1-17 18-15 9-14 24-4 13-1 12 14 13 5 8 28z" fill="#8bd67f" />
      <Lit d="M25 72q1-13 15-12-8 4-9 12z" />
      <g fill="#fff" strokeWidth="2">
        <circle cx="38" cy="76" r="4" />
        <circle cx="58" cy="66" r="4" />
        <circle cx="72" cy="80" r="4" />
      </g>
    </>
  ),
  tulips: (
    <>
      <Shadow w={28} />
      <path d="M30 91q0-16-3-34m23 34V46m20 45q0-16 4-32" stroke="#3f9a62" strokeWidth="5" fill="none" />
      <path d="M50 88q-15-2-18-18 14 2 18 18zm0 0q15-2 18-18-14 2-18 18z" fill="#6cc48d" />
      <path d="M16 36l6 5 5-8 5 8 6-5q4 23-11 23T16 36z" fill="#ffb44f" />
      <path d="M37 18l7 6 6-10 6 10 7-6q5 30-13 30T37 18z" fill="#ff6f9c" />
      <path d="M63 38l6 5 5-8 5 8 6-5q4 23-11 23T63 38z" fill="#b793ff" />
      <Lit d="M41 26q0 14 6 17-2-9-2-15z" />
    </>
  ),
  house: (
    <>
      <Shadow w={38} />
      <path d="M66 14h10v22H66z" fill="#ffb3c9" />
      <path d="M20 48h60v44H20z" fill="#fff6e6" />
      <path d="M50 12L90 50q0 5-5 5H15q-5 0-5-5z" fill="#ff7fa8" />
      <Lit d="M48 19L19 47q6 2 10-1z" />
      <path d="M42 92V73a8 8 0 0 1 16 0v19z" fill="#b0714f" />
      <circle cx="50" cy="38" r="6" fill="#bfe6ff" />
      <path d="M26 64h10v11H26zm38 0h10v11H64z" fill="#bfe6ff" />
    </>
  ),
  sheep: (
    <>
      <Shadow w={34} />
      <path d="M36 78v13m10-12v12m14-12v12m9-14v14" strokeWidth="6" />
      <path d="M24 72q-12-5-6-17-3-13 11-14 5-12 17-7 11-9 20 1 14-2 14 11 11 7 3 18 0 14-14 13-7 7-15 2-10 7-17 0-11 2-13-7z" fill="#fff" />
      <path d="M18 44q11-9 20 1 3 22-10 23T18 44z" fill="#ffdfd0" />
      <path d="M19 46q-9-2-10 6 8 3 11-1zm18-1q9-3 11 4-8 5-11 1z" fill="#ffc7bb" strokeWidth="2.500" />
      <Eyes x={28} y={53} gap={10} />
      <Smile x={28} y={59} />
      <Blush x={28} y={58} gap={17} />
    </>
  ),
  windmill: (
    <>
      <Shadow w={26} />
      <path d="M38 44h24l8 48H30z" fill="#fff6e6" />
      <path d="M34 44q2-17 16-17t16 17z" fill="#ff7fa8" />
      <path d="M44 92V80a6 6 0 0 1 12 0v12z" fill="#b0714f" />
      <g fill="#ffe08a">
        <path d="M50 40L47 8h12v20zM50 40l32-3v12H62zM50 40l3 32H41V52zM50 40l-32 3V31h20z" />
      </g>
      <circle cx="50" cy="40" r="4" fill="#fff" />
    </>
  ),

  palm: (
    <>
      <Shadow w={24} />
      <path d="M44 92q8-27 3-52l8-1q8 27 3 53z" fill="#c98a5e" />
      <path d="M50 58l7-1m-6 13l8-1m-10 13l9-1" strokeWidth="2" />
      <path d="M50 40Q36 18 12 30q4 4 8 4-8 4-10 14 23 0 40-8zm0 0Q60 14 86 24q-3 5-7 6 8 3 12 12-24 4-41-2zm0 0Q42 18 50 6q14 14 0 34z" fill="#69c98d" />
      <Lit d="M46 35Q34 24 20 31q14-1 26 4zM56 35q10-11 23-8-13 1-23 8z" />
      <g fill="#a5694a" strokeWidth="2.500">
        <circle cx="45" cy="44" r="5" />
        <circle cx="56" cy="44" r="5" />
      </g>
    </>
  ),
  umbrella: (
    <>
      <Shadow w={34} />
      <path d="M50 22l6 70" strokeWidth="5" stroke="#b0714f" />
      <path d="M10 52Q14 14 49 13t41 33q-7-5-13 1-7-6-14 1-6-6-13 1-7-5-13 2-7-5-13 1-7-5-14 0z" fill="#ff7fa8" />
      <path d="M49 13Q32 22 37 51q6-7 13-2 7-7 13-1-1-27-14-35z" fill="#fff" />
      <path d="M62 88h24q6 0 6-6H70q-8 0-8 6z" fill="#ffd257" />
    </>
  ),
  crab: (
    <>
      <Shadow w={34} />
      <path d="M26 76l-12 8m16-2l-8 9m52-15l12 8m-16-2l8 9M28 60Q16 56 18 44m54 16q12-4 10-16" fill="none" strokeWidth="4" />
      <path d="M18 46Q4 40 10 24q4 8 9 8 1-7 8-8 4 17-9 22zM82 46q14-6 8-22-4 8-9 8-1-7-8-8-4 17 9 22z" fill="#ff8a70" />
      <path d="M40 54V42m20 12V42" />
      <path d="M22 70q0-20 28-20t28 20-28 20-28-20z" fill="#ff8a70" />
      <Lit d="M30 64q4-9 17-9-11 3-13 10z" />
      <circle cx="40" cy="40" r="6" fill="#fff" />
      <circle cx="60" cy="40" r="6" fill="#fff" />
      <Eyes x={50} y={40} gap={20} r={2.6} />
      <Smile x={50} y={70} w={10} />
      <Blush x={50} y={72} gap={34} />
    </>
  ),
  boat: (
    <>
      <path d="M8 88q11-8 21 0t21 0 21 0 21 0v5H8z" fill="#8ad4ff" strokeWidth="2.500" />
      <path d="M50 10v58" strokeWidth="4" />
      <path d="M54 14q26 18 27 46H54z" fill="#fff" />
      <path d="M46 22Q26 38 22 60h24z" fill="#ff9dbd" />
      <path d="M12 66h76q-5 20-18 20H30Q17 86 12 66z" fill="#ffb44f" />
      <Lit d="M18 70h62l-1 4H20z" />
    </>
  ),
  sandcastle: (
    <>
      <Shadow w={40} />
      <path d="M16 92V54h7v6h7v-6h8v-18h7v6h10v-6h7v18h8v6h7v-6h7v38z" fill="#f6c983" />
      <Lit d="M20 60h4v28h-4zm22-14h4v10h-4z" />
      <path d="M42 92V78a8 8 0 0 1 16 0v14z" fill="#c98a5e" />
      <path d="M50 36V14" />
      <path d="M50 14l17 6-17 7z" fill="#ff6f9c" />
    </>
  ),
  shell: (
    <>
      <Shadow w={30} />
      <path d="M50 90Q14 76 18 44q5-9 12-4 3-13 13-8 7-9 14 0 10-5 13 8 7-5 12 4 4 32-32 46z" fill="#ffb9d2" />
      <path d="M50 84L30 44m20 40l-7-48m7 48l7-48m-7 48l20-40" strokeWidth="2" fill="none" />
      <path d="M38 84h24l-4 8H42z" fill="#ff8fb8" />
    </>
  ),

  pine: pine("#5fbf8c", "#46a577"),
  snowpine: pine("#6fc3a8", "#54ab92", true),
  tent: (
    <>
      <Shadow w={42} />
      <path d="M50 16L92 90H8z" fill="#ffb44f" />
      <path d="M50 16L72 90H28z" fill="#ffd98a" />
      <path d="M50 40L63 90H37z" fill="#6d3d63" />
      <path d="M50 40q-3 33-18 46l5 4q11-16 13-50zm0 0q3 33 18 46l-5 4Q52 74 50 40z" fill="#fff1d0" strokeWidth="2.500" />
      <path d="M50 16V6m0 0l12 4-12 4z" fill="#ff6f9c" strokeWidth="2.500" />
    </>
  ),
  mushroom: (
    <>
      <Shadow w={26} />
      <path d="M38 54h24q-2 14 4 31 0 7-16 7t-16-7q6-17 4-31z" fill="#fff3e2" />
      <path d="M50 12q36 4 38 40-1 8-38 8t-38-8Q14 16 50 12z" fill="#ff6f86" />
      <g fill="#fff" strokeWidth="2">
        <ellipse cx="36" cy="34" rx="8" ry="7" />
        <ellipse cx="64" cy="28" rx="6" ry="5" />
        <ellipse cx="70" cy="47" rx="6" ry="4.500" />
      </g>
      <Eyes x={50} y={69} />
      <Smile x={50} y={74} />
      <Blush x={50} y={74} gap={22} />
    </>
  ),
  fox: (
    <>
      <Shadow w={34} />
      <path d="M62 84q26 6 28-18 0-9-5-15-1 11-12 13-10 4-11 20z" fill="#ff9d5c" />
      <path d="M85 51q-1 8-8 12 5 5 12 1 1-8-4-13z" fill="#fff" strokeWidth="2.500" />
      <path d="M30 91q-2-28 18-30 21 2 20 30z" fill="#ff9d5c" />
      <path d="M41 91q-1-18 8-20 9 2 8 20z" fill="#fff" stroke="none" />
      <path d="M20 18l17 11q11-3 23 0l17-11q4 18-2 28-7 19-26 21-19-2-27-21-6-10-2-28z" fill="#ff9d5c" />
      <path d="M21 43q16-2 27 11 11-13 28-11-7 22-27 24-20-2-28-24z" fill="#fff" stroke="none" />
      <Eyes x={48} y={43} gap={25} r={3} />
      <ellipse cx="48" cy="55" rx="4" ry="3" fill={LINE} stroke="none" />
      <Blush x={48} y={52} gap={38} />
    </>
  ),
  campfire: (
    <>
      <Shadow w={34} />
      <path d="M50 14q4 14 14 22 12 12 6 28-6 14-20 14T30 64q-5-13 5-25 3 5 6 6-1-18 9-31z" fill="#ff8a4f" />
      <path d="M51 44q10 11 9 20-2 10-10 10t-10-9q0-7 6-11 2 3 3 3 0-6 2-13z" fill="#ffe27a" strokeWidth="2.500" />
      <path d="M18 78l62 13m2-13L20 91" strokeWidth="13" />
      <path d="M18 78l62 13m2-13L20 91" stroke="#b0714f" strokeWidth="7" />
    </>
  ),

  lollipop: (
    <>
      <Shadow w={18} />
      <path d="M50 58v33" strokeWidth="8" />
      <path d="M50 58v33" stroke="#fff" strokeWidth="3.500" />
      <circle cx="50" cy="36" r="29" fill="#ff9dbd" />
      <path d="M50 36q0-6 6-5 9 3 6 12-5 11-17 8-14-5-11-20 5-16 22-15 12 2 17 12" fill="none" stroke="#fff" strokeWidth="6" />
      <path d="M36 66q-9-5-12 2 4 7 13 2 12 6 13-2-2-8-14-2z" fill="#b793ff" strokeWidth="2.500" transform="translate(13 -1)" />
    </>
  ),
  cupcake: (
    <>
      <Shadow w={26} />
      <path d="M24 58h52l-8 34H32z" fill="#ffd98a" />
      <path d="M37 60l3 30m10-30v30m13-30l-3 30" strokeWidth="2" />
      <path d="M22 60q-9-12 5-18 0-13 13-12 3-13 12-14 11 4 9 14 13 0 12 13 13 6 4 17-28 6-55 0z" fill="#ff9dc4" />
      <Lit d="M30 50q-1-10 9-11-5 4-5 11z" />
      <circle cx="51" cy="14" r="7" fill="#ff4d6d" />
      <path d="M36 50l5-3m13 4l5 2m-7-15l5-2m10 15l3-4" stroke="#fff" strokeWidth="3.500" />
    </>
  ),
  donut: (
    <>
      <Shadow w={34} />
      <circle cx="50" cy="54" r="37" fill="#f2b877" />
      <path d="M50 18q35 1 35 35 0 8-6 6-5-2-7 5-2 8-9 4-6-4-10 4-5 7-11 1-5-7-11-2-7 4-9-5-2-7-8-6-9 1-9-8 2-33 45-34z" fill="#ff8fb8" strokeWidth="2.500" />
      <circle cx="50" cy="51" r="11" fill="#ffd3e2" />
      <path d="M30 40l5-5m13-9l6 1m13 9l4 5m-5 16l5-4M28 54l4 4" stroke="#fff" strokeWidth="4" />
    </>
  ),
  cane: (
    <>
      <Shadow w={18} x={40} />
      <path d="M40 88V34q0-18 17-18t17 18v6" strokeWidth="19" fill="none" />
      <path d="M40 88V34q0-18 17-18t17 18v6" stroke="#fff" strokeWidth="13" fill="none" />
      <path d="M40 88V34q0-18 17-18t17 18v6" stroke="#ff5f86" strokeWidth="13" strokeDasharray="9 11" strokeLinecap="butt" fill="none" />
    </>
  ),
  icecream: (
    <>
      <Shadow w={16} />
      <path d="M30 50h40L50 92z" fill="#f2b877" />
      <path d="M38 52l18 26m6-26L45 78" strokeWidth="2" />
      <path d="M26 50q-7-9 2-16Q30 10 50 10t22 24q9 7 2 16-6 5-12 0-6 6-12 0-6 6-12 0-6 5-12 0z" fill="#ffc6dc" />
      <Lit d="M35 34q1-14 12-17-5 6-5 17z" />
      <Eyes x={50} y={34} />
      <Smile x={50} y={39} />
      <Blush x={50} y={39} />
    </>
  ),
  gumdrop: (
    <>
      <Shadow w={30} />
      <path d="M20 84q2-54 30-56 28 2 30 56 0 8-30 8t-30-8z" fill="#8fdcc0" />
      <Lit d="M30 74q1-27 13-36-4 14-5 36z" />
      <Eyes x={50} y={64} />
      <Smile x={50} y={70} />
      <Blush x={50} y={70} />
    </>
  ),

  cactus,
  mesa: (
    <>
      <Shadow w={44} />
      <path d="M8 92q4-22 14-24l4-34q2-6 10-6h22q8 0 9 7l3 19h8q7 1 9 12 5 4 6 26z" fill="#f08a62" />
      <path d="M30 44h31m-34 19h47" stroke="#ffc59a" strokeWidth="6" />
      <Lit d="M30 34h9l-3 50h-9z" o={0.25} />
    </>
  ),
  pyramid: (
    <>
      <Shadow w={44} />
      <path d="M46 24L90 92H8z" fill="#ffd98a" />
      <path d="M46 24L90 92H58z" fill="#eeb05f" />
      <path d="M35 44h17M23 64h30m-40 14h41" strokeWidth="2" opacity=".5" />
    </>
  ),
  camel: (
    <>
      <Shadow w={36} />
      <path d="M32 66v25m9-22v22m22-22v22m9-25v25" strokeWidth="7" />
      <path d="M24 60q0-11 10-13 8-21 17 0 5 3 9 0 8-19 15 1 9-1 9-16V22q0-8 8-8 9 1 9 9-1 5-9 5-1 43-20 43H36q-12 0-12-11z" fill="#e9ad70" transform="translate(-4 2)" />
      <path d="M43 60h22v-9q-11 4-22 0z" fill="#ff7fa8" strokeWidth="2.500" transform="translate(-3 0)" />
      <path d="M20 62q-7 4-6 14" fill="none" />
      <circle cx="88" cy="22" r="2" fill={LINE} stroke="none" />
    </>
  ),
  balloon: (
    <>
      <path d="M40 66l3 14m17-14l-3 14" strokeWidth="2.500" />
      <path d="M50 6q32 2 32 32 0 17-21 30H39Q18 55 18 38 18 8 50 6z" fill="#ff8fb8" />
      <path d="M50 6q15 10 13 33 0 18-7 29H44q-7-11-7-29Q35 16 50 6z" fill="#fff" />
      <Lit d="M25 38q1-18 14-25-8 11-9 27z" />
      <path d="M39 79h22l-2 15H41z" fill="#c98a5e" />
    </>
  ),
  rock: (
    <>
      <Shadow w={38} />
      <path d="M12 88q0-21 15-27 5-23 25-22 19 1 22 22 15 5 14 27-2 4-38 4t-38-4z" fill="#d9a48c" />
      <Lit d="M33 62q3-16 17-17-8 6-9 17zM20 80q1-10 8-13-2 6-2 13z" />
      <path d="M62 66q8 4 9 12m-29 2q4 2 9 1" strokeWidth="2.500" fill="none" />
    </>
  ),

  mountain: (
    <>
      <Shadow w={46} />
      <path d="M66 36L94 92H40z" fill="#93a9dc" />
      <path d="M40 12L78 92H4z" fill="#aebff0" />
      <path d="M40 12l17 36q-5 5-9-2-5 9-10 0-5 8-12 1z" fill="#fff" strokeWidth="2.500" />
      <path d="M66 36l10 20q-5 4-9-2l-7-4z" fill="#fff" strokeWidth="2.500" />
    </>
  ),
  snowman: (
    <>
      <Shadow w={26} />
      <path d="M26 62L12 50m62 12l14-12" stroke="#a5694a" strokeWidth="4" />
      <circle cx="50" cy="69" r="23" fill="#fff" />
      <circle cx="50" cy="36" r="17" fill="#fff" />
      <path d="M36 23h28M41 22V7h18v15z" fill="#6d4fa3" />
      <path d="M34 49q16 8 32 0v7q-16 7-32 0z" fill="#ff6f9c" strokeWidth="2.500" />
      <Eyes x={50} y={33} />
      <path d="M49 38l13 3-12 3z" fill="#ffa04f" strokeWidth="2" />
      <Blush x={50} y={41} gap={25} />
      <circle cx="50" cy="69" r="2.500" fill={LINE} stroke="none" />
      <circle cx="50" cy="79" r="2.500" fill={LINE} stroke="none" />
    </>
  ),
  igloo: (
    <>
      <Shadow w={42} />
      <path d="M10 90q0-52 40-52t40 52z" fill="#eaf5ff" />
      <path d="M15 66h70M28 47h44M32 48v18m17-28v10m17 0v18M22 67v23m56-23v23" strokeWidth="2" opacity=".55" />
      <path d="M32 91q0-27 18-27t18 27z" fill="#bcdcff" />
      <path d="M39 91q0-19 11-19t11 19z" fill="#5a6cb0" />
    </>
  ),
  penguin: (
    <>
      <Shadow w={26} />
      <path d="M36 90q-8 4-11 0 2-7 11-6zm28 0q8 4 11 0-2-7-11-6z" fill="#ffb44f" />
      <path d="M26 50q-13 10-11 25 9-1 13-9zm48 0q13 10 11 25-9-1-13-9z" fill="#4f5b93" />
      <path d="M50 14q27 1 27 44 0 32-27 32T23 58q0-43 27-44z" fill="#5f6ca8" />
      <path d="M50 38q-6-10-14-6-6 5-3 15-4 8-3 16 2 22 20 22t20-22q1-8-3-16 3-10-3-15-8-4-14 6z" fill="#fff" stroke="none" />
      <Eyes x={50} y={42} gap={16} r={3} />
      <path d="M44 47h12l-6 8z" fill="#ffb44f" strokeWidth="2.500" />
      <Blush x={50} y={51} gap={28} />
    </>
  ),

  moon: (
    <>
      <path d="M60 8a42 42 0 1 0 32 62A36 36 0 0 1 60 8z" fill="#ffe27a" />
      <Lit d="M40 20a34 34 0 0 0-18 38q3-23 18-38z" />
      <Eyes x={37} y={56} gap={16} r={2.8} />
      <Smile x={38} y={63} w={8} />
      <Blush x={37} y={63} gap={30} />
    </>
  ),
  star: (
    <>
      <path d={STAR} fill="#ffd94f" strokeWidth="4" />
      <Lit d="M46 28l-7 14-14 2 6 4q4-13 15-20z" />
      <Eyes x={50} y={49} />
      <Smile x={50} y={55} />
      <Blush x={50} y={55} />
    </>
  ),
  rocket: (
    <g transform="rotate(28 50 50)">
      <path d="M42 76q-3 13 8 20 11-7 8-20z" fill="#ffb44f" />
      <path d="M36 52q-15 8-14 26l16-7zm28 0q15 8 14 26l-16-7z" fill="#ff6f9c" />
      <path d="M50 4q20 18 18 48-1 15-6 25H38q-5-10-6-25Q30 22 50 4z" fill="#fff" />
      <path d="M50 4q11 10 15 25H35Q39 14 50 4z" fill="#ff6f9c" />
      <circle cx="50" cy="46" r="9" fill="#8ad4ff" />
      <Lit d="M44 46a6 6 0 0 1 6-6l-4 9z" o={0.8} />
    </g>
  ),
  planet: (
    <>
      <path d="M22 60Q2 74 10 79q8 5 42-14t38-36q-5-7-25 2" fill="none" strokeWidth="13" />
      <path d="M22 60Q2 74 10 79q8 5 42-14t38-36q-5-7-25 2" fill="none" stroke="#ffd98a" strokeWidth="7" />
      <circle cx="50" cy="50" r="28" fill="#ff9dc4" />
      <path d="M24 44q22 8 48-9M29 66q20 6 42-9" stroke="#ffc9de" strokeWidth="5" fill="none" />
      <circle cx="50" cy="50" r="28" fill="none" />
      <path d="M16 78q10 2 36-13t36-32" fill="none" strokeWidth="13" />
      <path d="M10 79q8 5 42-14t38-36" fill="none" stroke="#ffd98a" strokeWidth="7" />
    </>
  ),
  ufo: (
    <>
      <Lit d="M36 60L22 96h56L64 60z" c="#fff3a8" o={0.55} />
      <path d="M30 44q0-26 20-26t20 26z" fill="#bfeaff" />
      <path d="M8 52q4-13 42-13t42 13q-4 14-42 14T8 52z" fill="#c9a8ff" />
      <Lit d="M18 49q10-6 28-6-14 3-20 8z" />
      <Eyes x={50} y={33} gap={11} />
      <g fill="#ffe27a" strokeWidth="2">
        <circle cx="27" cy="54" r="4" />
        <circle cx="50" cy="57" r="4" />
        <circle cx="73" cy="54" r="4" />
      </g>
    </>
  ),

  cloud: (
    <>
      <path d={CLOUD} fill="#fff" />
      <Lit d="M22 68q28 4 58-1-2 3-8 3H26z" c="#b9a8f0" o={0.5} />
    </>
  ),
  sleepycloud: (
    <>
      <path d={CLOUD} fill="#fff" />
      <path d="M39 52q4 4 8 0m10 0q4 4 8 0" fill="none" strokeWidth="2.500" />
      <Smile x={52} y={58} />
      <Blush x={52} y={59} gap={32} />
    </>
  ),
  gem: (
    <>
      <path d="M28 22h44l18 22-40 44L10 44z" fill="#a8d8ff" />
      <path d="M28 22l8 22 14-22 14 22 8-22M10 44h80M36 44l14 44 14-44" strokeWidth="2.500" fill="none" />
      <Lit d="M29 25l5 16H15z" o={0.7} />
    </>
  ),
  skyisland: (
    <>
      <path d="M12 58q38 12 76 0-6 22-22 27-8 12-16 12t-15-12Q17 80 12 58z" fill="#c99a86" />
      <path d="M8 56q4-14 42-14t42 14q-2 7-11 6-6 8-13 2-9 8-18 1-9 7-18-1-9 6-14-2-9 0-10-6z" fill="#8bd67f" />
      <path d="M44 34h12l2 18H42z" fill="#b0714f" />
      <path d="M50 4q17 2 16 15 8 8-1 16-15 6-30 0-9-8-1-16Q33 6 50 4z" fill="#ffa6c9" />
      <Lit d="M40 20q1-10 10-12-5 5-5 12z" />
    </>
  ),

  gift: (
    <>
      <Shadow w={34} />
      <path d="M20 46h60v46H20z" fill="#ff8fb8" />
      <path d="M43 46h14v46H43z" fill="#ffe27a" />
      <path d="M14 32h72v16H14z" fill="#ffb3cd" />
      <path d="M43 32h14v16H43z" fill="#ffe27a" />
      <path d="M50 32Q24 32 28 18q8-11 22 14Q64 7 72 18q4 14-22 14z" fill="#ffd257" />
    </>
  ),
  trophy: (
    <>
      <Shadow w={26} />
      <path d="M28 22H13q0 26 20 27m39-27h15q0 26-20 27" fill="none" strokeWidth="10" />
      <path d="M28 22H13q0 26 20 27m39-27h15q0 26-20 27" fill="none" stroke="#ffc53d" strokeWidth="4" />
      <path d="M44 60h12v18H44z" fill="#e7a52c" />
      <path d="M26 10h48q2 54-24 54T26 10z" fill="#ffd94f" />
      <Lit d="M33 16h7q-1 24 5 38-13-9-12-38z" />
      <path d="M30 77h40v15H30z" fill="#a5694a" />
      <path d="M50 22l4 8 8 1-6 6 2 9-8-5-8 5 2-9-6-6 8-1z" fill="#fff" strokeWidth="2" />
    </>
  ),
};

const tower = (x: number, top: number, w: number, bottom: number) => (
  <g>
    <path d={`M${x} ${top}h${w}V${bottom}H${x}z`} fill="#fff4ec" />
    <path d={`M${x + 3} ${top + 4}h${w * 0.2}V${bottom - 3}h-${w * 0.2}z`} fill="#fff" stroke="none" />
    <path d={`M${x + w - w * 0.28} ${top + 3}h${w * 0.22}V${bottom - 3}h-${w * 0.22}z`} fill="#f3cfd9" stroke="none" />
    <path d={`M${x + w / 2} ${top - w * 1.35}L${x + w + 5} ${top - 2}q-${w / 2 + 5} 8-${w + 10} 0z`} fill="#ff7fa8" />
    <path d={`M${x + w / 2 - 1} ${top - w * 1.1}L${x + 1} ${top - 3}q4 2 ${w * 0.25} 2z`} fill="#fff" opacity=".4" stroke="none" />
    <path d={`M${x + w / 2} ${top - w * 1.35}v-13`} />
    <path d={`M${x + w / 2} ${top - w * 1.35 - 13}l13 4.500-13 4.500z`} fill="#ffd94f" />
    <path d={`M${x + w / 2 - 4} ${top + 25}v-8a4 4 0 0 1 8 0v8z`} fill="#a98be8" />
  </g>
);

/** The castle at the end, on a 200 × 180 sheet; its gate is at the middle of the bottom edge. */
export function Castle({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 200 180" aria-hidden className={className} style={style} stroke={LINE} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none">
      {tower(83, 62, 34, 120)}
      {tower(48, 88, 28, 170)}
      {tower(124, 88, 28, 170)}
      <path d="M66 174V100h10v8h10v-8h10v8h8v-8h10v8h10v-8h10v74z" fill="#ffe9e4" />
      {tower(18, 112, 28, 174)}
      {tower(154, 112, 28, 174)}
      <path d="M40 174v-38h9v7h10v-7h9v38zm92 0v-38h9v7h10v-7h9v38z" fill="#ffdbe2" />
      <path d="M82 175v-24a18 18 0 0 1 36 0v24z" fill="#8a5a9e" />
      <path d="M88 175v-23a12 12 0 0 1 24 0v23z" fill="#ffe9a8" />
      <path d="M100 131c-6-8-15 0-8 7l8 7 8-7c7-7-2-15-8-7z" fill="#ff5f86" transform="translate(0 -16)" />
      <path d="M12 176q8-13 20-5 8-8 17 1 5 1 5 5zm134 1q3-13 16-8 8-9 18 0 9 0 9 8z" fill="#8bd67f" />
    </svg>
  );
}

export function Art({ name, className, style }: { name: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className} style={style} stroke={LINE} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none">
      {ART[name]}
    </svg>
  );
}
