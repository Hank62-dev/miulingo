import { describe, expect, it } from "vitest";
import { NEW_CARD, review, type CardState } from "./sm2";

const now = new Date("2026-01-01T00:00:00Z");
const days = (d: Date) => Math.round((d.getTime() - now.getTime()) / 86_400_000);

describe("sm2 review", () => {
  it("schedules a new card for tomorrow when rated good", () => {
    const r = review(NEW_CARD, "good", now);
    expect(r.repetition).toBe(1);
    expect(r.intervalDays).toBe(1);
    expect(days(r.nextReviewAt)).toBe(1);
  });

  it("follows 1 → 6 → interval × ease on repeated good answers", () => {
    let c: CardState = NEW_CARD;
    const intervals: number[] = [];
    for (let i = 0; i < 4; i++) {
      const r = review(c, "good", now);
      intervals.push(r.intervalDays);
      c = r;
    }
    expect(intervals.slice(0, 2)).toEqual([1, 6]);
    expect(intervals[2]).toBe(15); // 6 × 2.5
    expect(intervals[3]).toBeGreaterThan(intervals[2]);
  });

  it("resets a forgotten card and shows it again in minutes", () => {
    const learned = { repetition: 4, intervalDays: 30, easeFactor: 2.5 };
    const r = review(learned, "again", now);
    expect(r.repetition).toBe(0);
    expect(r.intervalDays).toBe(0);
    expect(r.nextReviewAt.getTime() - now.getTime()).toBe(10 * 60_000);
    expect(r.easeFactor).toBeLessThan(2.5);
  });

  it("never lets ease drop below 1.3", () => {
    let c: CardState = NEW_CARD;
    for (let i = 0; i < 20; i++) c = review(c, "again", now);
    expect(c.easeFactor).toBeCloseTo(1.3);
  });

  it("orders intervals hard < good < easy", () => {
    const c = { repetition: 3, intervalDays: 10, easeFactor: 2.5 };
    const hard = review(c, "hard", now).intervalDays;
    const good = review(c, "good", now).intervalDays;
    const easy = review(c, "easy", now).intervalDays;
    expect(hard).toBeLessThan(good);
    expect(good).toBeLessThan(easy);
  });

  it("marks long intervals as mastered", () => {
    const r = review({ repetition: 5, intervalDays: 20, easeFactor: 2.6 }, "good", now);
    expect(r.status).toBe("mastered");
  });
});
