import { describe, expect, it } from "vitest";
import { rollOver, upcomingDays, weekOf, weekToReview } from "./rollover";
import type { PlanTask } from "./tasks";

let n = 0;
const task = (day: string, kind: PlanTask["kind"], minutes = 6, done = false): PlanTask => ({
  id: `t${++n}`,
  day,
  week: 1,
  position: 0,
  kind,
  ref: kind === "review" ? null : "x",
  mode: null,
  title: kind,
  note: null,
  minutes,
  done_at: done ? "2026-12-14T10:00:00Z" : null,
});

// 2026-12-14 is a Monday; Mon–Fri study days.
const start = "2026-12-14";
const weekdays = [1, 2, 3, 4, 5];

describe("rollOver", () => {
  it("drops missed reviews and spreads missed tasks over the next study days", () => {
    const tasks = [
      task("2026-12-14", "review", 5),
      task("2026-12-14", "deck"),
      task("2026-12-14", "lesson"),
      task("2026-12-14", "video", 6, true),
      task("2026-12-16", "review", 5),
      task("2026-12-16", "speak", 8),
    ];
    const upcoming = upcomingDays(start, 2, weekdays, "2026-12-16");
    const { moves, drops } = rollOver({ tasks, today: "2026-12-16", upcoming, start, weeks: 2 });
    expect(drops).toEqual([tasks[0].id]);
    // Today already has 13 minutes, so the first missed task goes to Thursday, the next to Friday.
    expect(moves.map((m) => [m.id, m.day, m.moved_from])).toEqual([
      [tasks[1].id, "2026-12-17", "2026-12-14"],
      [tasks[2].id, "2026-12-18", "2026-12-14"],
    ]);
  });

  it("keeps the first due day when a task is moved twice, and sets the target week", () => {
    const t = { ...task("2026-12-18", "deck"), moved_from: "2026-12-15" };
    const upcoming = upcomingDays(start, 2, weekdays, "2026-12-21");
    const { moves } = rollOver({ tasks: [t], today: "2026-12-21", upcoming, start, weeks: 2 });
    expect(moves[0]).toMatchObject({ day: "2026-12-21", week: 2, moved_from: "2026-12-15", position: 0 });
  });

  it("does nothing after the plan's last study day", () => {
    const { moves } = rollOver({ tasks: [task("2026-12-14", "deck")], today: "2027-01-05", upcoming: [], start, weeks: 2 });
    expect(moves).toEqual([]);
  });
});

describe("weekToReview", () => {
  const base = { start, weeks: 2, weekdays };
  it("opens on the week's last study day", () => {
    expect(weekToReview({ ...base, today: "2026-12-17", reviewed: [] })).toBeNull();
    expect(weekToReview({ ...base, today: "2026-12-18", reviewed: [] })).toBe(1);
    expect(weekToReview({ ...base, today: "2026-12-20", reviewed: [] })).toBe(1);
  });
  it("moves on once a week is reviewed", () => {
    expect(weekToReview({ ...base, today: "2026-12-22", reviewed: ["1"] })).toBeNull();
    expect(weekToReview({ ...base, today: "2026-12-25", reviewed: ["1"] })).toBe(2);
    expect(weekToReview({ ...base, today: "2026-12-30", reviewed: ["1", "2"] })).toBeNull();
  });
});

it("counts weeks from the start", () => {
  expect(weekOf(start, "2026-12-20")).toBe(1);
  expect(weekOf(start, "2026-12-21")).toBe(2);
});
