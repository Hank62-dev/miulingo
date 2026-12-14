import { describe, expect, it } from "vitest";
import { placeExtras, scheduleWeek, topUpWeek, type WeekItem } from "./schedule";

const item = (ref: string, minutes: number): WeekItem => ({ kind: "deck", ref, mode: "flashcard", title: ref, note: null, minutes });
const days = ["2026-12-14", "2026-12-15", "2026-12-16"];

describe("scheduleWeek", () => {
  it("spreads items evenly over the week, in order", () => {
    const tasks = scheduleWeek({ week: 1, days, minutes: 20, items: [item("a", 10), item("b", 10), item("c", 10)], hasWords: false, hasWeakWords: false, first: true });
    const byDay = (d: string) => tasks.filter((t) => t.day === d).map((t) => t.ref ?? t.kind);
    // No words yet on the very first day, so no review there.
    // Three items over three days: one each, not two on the first day.
    expect(byDay(days[0])).toEqual(["a"]);
    expect(byDay(days[1])).toEqual(["review", "b"]);
    expect(byDay(days[2])).toEqual(["review", "c"]);
  });

  it("never drops an item: overflow goes to the lightest day", () => {
    const items = [item("a", 15), item("b", 15), item("c", 15), item("d", 15)];
    const tasks = scheduleWeek({ week: 2, days, minutes: 15, items, hasWords: true, hasWeakWords: false, first: false });
    expect(tasks.filter((t) => t.kind === "deck")).toHaveLength(4);
    expect(new Set(tasks.map((t) => t.week))).toEqual(new Set([2]));
  });

  it("adds one weak-word slot midweek when there are weak words", () => {
    const tasks = scheduleWeek({ week: 1, days, minutes: 20, items: [], hasWords: true, hasWeakWords: true, first: true });
    expect(tasks.filter((t) => t.kind === "weak").map((t) => t.day)).toEqual([days[1]]);
  });

  it("numbers positions within each day", () => {
    const tasks = scheduleWeek({ week: 1, days: [days[0]], minutes: 30, items: [item("a", 5), item("b", 5)], hasWords: true, hasWeakWords: false, first: true });
    expect(tasks.map((t) => t.position)).toEqual([0, 1, 2]);
  });

  it("skips reviews when the day is too short for them", () => {
    const tasks = scheduleWeek({ week: 1, days, minutes: 10, items: [item("a", 8)], hasWords: true, hasWeakWords: true, first: true });
    expect(tasks.map((t) => t.kind)).toEqual(["deck"]);
  });
});

describe("topUpWeek", () => {
  it("adds practice games of the week's decks until the week is about full", () => {
    const out = topUpWeek([item("a", 6), { ...item("x", 6), kind: "lesson", mode: null }], 30, (r) => r.toUpperCase());
    const added = out.slice(2);
    expect(added.map((t) => t.mode)).toEqual(["speed-match", "audio-sniper", "cloze"]);
    expect(added[0].title).toBe("A · Ghép cặp Siêu tốc");
    expect(out.reduce((s, t) => s + t.minutes, 0)).toBeLessThanOrEqual(33);
  });

  it("leaves a full week alone", () => {
    const items = [item("a", 10), item("b", 10)];
    expect(topUpWeek(items, 20, (r) => r)).toEqual(items);
  });

  it("does nothing without decks", () => {
    const items = [{ ...item("x", 6), kind: "video" as const, mode: null }];
    expect(topUpWeek(items, 60, (r) => r)).toEqual(items);
  });
});

describe("placeExtras", () => {
  const item = (ref: string, mode: string | null, minutes = 8) => ({ kind: "deck" as const, ref, mode, title: ref, note: null, minutes, group: ref });
  const upcoming = ["2026-12-15", "2026-12-16", "2026-12-17"];
  const weekOf = () => 1;

  it("puts each item on the lightest day, after what is already there", () => {
    const tasks = [
      { day: "2026-12-15", position: 0, minutes: 20, done_at: null },
      { day: "2026-12-16", position: 1, minutes: 5, done_at: null },
      { day: "2026-12-17", position: 0, minutes: 30, done_at: null },
    ];
    const [t] = placeExtras({ tasks, upcoming, weekOf, items: [{ ...item("a", null), kind: "lesson", group: "a" }] });
    expect(t.day).toBe("2026-12-16");
    expect(t.position).toBe(2);
  });

  it("keeps a deck's practice after its flashcards", () => {
    const tasks = [{ day: "2026-12-15", position: 0, minutes: 30, done_at: null }];
    const out = placeExtras({ tasks, upcoming, weekOf, items: [item("d", "flashcard"), item("d", "speed-match")] });
    expect(out.map((t) => t.day)).toEqual(["2026-12-16", "2026-12-17"]);
  });

  it("does nothing when the plan has no days left", () => {
    expect(placeExtras({ tasks: [], upcoming: [], weekOf, items: [item("d", "flashcard")] })).toEqual([]);
  });
});
