// Mirrors public.level_for_xp in the database: level L starts at 50·L·(L−1) XP.
export function levelForXp(xp: number) {
  return Math.floor((1 + Math.sqrt(1 + 0.08 * Math.max(xp, 0))) / 2);
}

export function xpForLevel(level: number) {
  return 50 * level * (level - 1);
}

export function levelProgress(xp: number) {
  const level = levelForXp(xp);
  const start = xpForLevel(level);
  const end = xpForLevel(level + 1);
  return { level, current: xp - start, needed: end - start, ratio: (xp - start) / (end - start) };
}

const RANKS = [
  { min: 1, name: "Mầm non", emoji: "🌱" },
  { min: 3, name: "Tập sự", emoji: "🐣" },
  { min: 6, name: "Nhà thám hiểm", emoji: "🧭" },
  { min: 10, name: "Chiến binh", emoji: "⚔️" },
  { min: 15, name: "Cao thủ", emoji: "🔥" },
  { min: 21, name: "Huyền thoại", emoji: "👑" },
];

export function rankForLevel(level: number) {
  return [...RANKS].reverse().find((r) => level >= r.min) ?? RANKS[0];
}
