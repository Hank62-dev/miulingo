/** Pastel colour families used to make cards and headers feel playful but consistent. */
export const TINTS = {
  pink: {
    hero: "from-[#ffe1ec] via-[#fff1f5] to-[#ffe9f6] dark:from-[#3a1f2c] dark:via-[#26202b] dark:to-[#33202e]",
    blob: "bg-[#ffd0e1] dark:bg-pink/10",
    card: "bg-[#fff0f5] dark:bg-[#2e1d26]",
    art: "bg-[#ffd9e6] dark:bg-[#43263a]",
    solid: "bg-pink text-white",
    text: "text-pink",
  },
  lilac: {
    hero: "from-[#efe6ff] via-[#f7f2ff] to-[#ffe9f3] dark:from-[#2a2440] dark:via-[#24202f] dark:to-[#33202e]",
    blob: "bg-[#ddd0ff] dark:bg-[#8b6cff]/10",
    card: "bg-[#f5f0ff] dark:bg-[#26213a]",
    art: "bg-[#e3d9ff] dark:bg-[#342c52]",
    solid: "bg-[#8b6cff] text-white",
    text: "text-[#7a5cf0] dark:text-[#b7a3ff]",
  },
  mint: {
    hero: "from-[#dcf7ec] via-[#f1fcf7] to-[#e6f6ff] dark:from-[#1c3329] dark:via-[#1f2727] dark:to-[#1c2a3a]",
    blob: "bg-[#c3f0dd] dark:bg-[#22b07d]/10",
    card: "bg-[#eefbf5] dark:bg-[#1c2c26]",
    art: "bg-[#c9f1df] dark:bg-[#234035]",
    solid: "bg-[#22b07d] text-white",
    text: "text-[#1a9a6b] dark:text-[#6fe0b4]",
  },
  peach: {
    hero: "from-[#fff0d6] via-[#fff8ec] to-[#ffe7ef] dark:from-[#3a2e16] dark:via-[#2a2520] dark:to-[#33202e]",
    blob: "bg-[#ffe0a8] dark:bg-[#ff9f2e]/10",
    card: "bg-[#fff7e8] dark:bg-[#2e2718]",
    art: "bg-[#ffe6bb] dark:bg-[#4a3a1c]",
    solid: "bg-[#ff9f2e] text-white",
    text: "text-[#e07f0b] dark:text-[#ffc46b]",
  },
  sky: {
    hero: "from-[#dff1ff] via-[#f0f8ff] to-[#efe6ff] dark:from-[#1c2a3a] dark:via-[#1f2430] dark:to-[#2a2440]",
    blob: "bg-[#c7e6ff] dark:bg-[#3a9bff]/10",
    card: "bg-[#eef7ff] dark:bg-[#1c2633]",
    art: "bg-[#cfe8ff] dark:bg-[#233549]",
    solid: "bg-[#3a9bff] text-white",
    text: "text-[#2a86e6] dark:text-[#8cc6ff]",
  },
} as const;

export type TintName = keyof typeof TINTS;
export const TINT_CYCLE: TintName[] = ["pink", "lilac", "mint", "peach", "sky"];
export const tintAt = (i: number) => TINTS[TINT_CYCLE[i % TINT_CYCLE.length]];
