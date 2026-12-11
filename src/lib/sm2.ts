// SM-2 spaced repetition (SuperMemo 2) with four buttons: Quên / Khó / Tốt / Dễ.

export type Rating = "again" | "hard" | "good" | "easy";

export type CardState = {
  repetition: number;
  intervalDays: number;
  easeFactor: number;
};

export type ReviewResult = CardState & {
  nextReviewAt: Date;
  status: "learning" | "mastered";
};

const QUALITY: Record<Rating, number> = { again: 1, hard: 3, good: 4, easy: 5 };
const MIN_EASE = 1.3;
const MASTERED_AFTER_DAYS = 21;
const RELEARN_MINUTES = 10;

export const NEW_CARD: CardState = { repetition: 0, intervalDays: 0, easeFactor: 2.5 };

export function review(card: CardState, rating: Rating, now: Date = new Date()): ReviewResult {
  const q = QUALITY[rating];
  const ease = Math.max(MIN_EASE, card.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));

  if (q < 3) {
    // Forgotten: start over and show it again in a few minutes.
    return {
      repetition: 0,
      intervalDays: 0,
      easeFactor: ease,
      nextReviewAt: new Date(now.getTime() + RELEARN_MINUTES * 60_000),
      status: "learning",
    };
  }

  const repetition = card.repetition + 1;
  let interval: number;
  if (repetition === 1) interval = rating === "easy" ? 3 : 1;
  else if (repetition === 2) interval = rating === "hard" ? 3 : 6;
  else interval = Math.round(card.intervalDays * (rating === "hard" ? 1.2 : ease));
  if (rating === "easy" && repetition > 1) interval = Math.round(interval * 1.3);
  interval = Math.max(interval, card.intervalDays + 1, 1);

  return {
    repetition,
    intervalDays: interval,
    easeFactor: ease,
    nextReviewAt: new Date(now.getTime() + interval * 86_400_000),
    status: interval >= MASTERED_AFTER_DAYS ? "mastered" : "learning",
  };
}

/** Human label for the next interval, shown under each rating button. */
export function previewLabel(card: CardState, rating: Rating) {
  const r = review(card, rating);
  if (r.intervalDays === 0) return "10 phút";
  if (r.intervalDays < 30) return `${r.intervalDays} ngày`;
  if (r.intervalDays < 365) return `${Math.round(r.intervalDays / 30)} tháng`;
  return `${(r.intervalDays / 365).toFixed(1)} năm`;
}
