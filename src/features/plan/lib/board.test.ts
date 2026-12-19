import { describe, expect, it } from "vitest";
import { boardStops, layoutBoard, pawnStep, sceneOf, SCENES } from "./board";
import { ART } from "@/features/plan/components/journey-art";
import type { PlanTask } from "./tasks";

const task = (day: string, done: boolean, week = 1): PlanTask => ({ id: `${day}-${done}-${Math.random()}`, day, week, position: 0, kind: "review", ref: null, mode: null, title: "x", note: null, minutes: 5, done_at: done ? "2026-12-01T00:00:00Z" : null });

describe("journey board", () => {
  it("puts Miu on the first unfinished day, then at the castle", () => {
    const stops = boardStops([task("2026-12-03", false), task("2026-12-01", true), task("2026-12-03", true), task("2026-12-05", false)]);
    expect(stops.map((s) => [s.day, s.left])).toEqual([["2026-12-01", 0], ["2026-12-03", 1], ["2026-12-05", 1]]);
    expect(pawnStep(stops)).toBe(2);
    expect(pawnStep(boardStops([task("2026-12-01", true)]))).toBe(2);
    expect(pawnStep(boardStops([task("2026-12-01", false)]))).toBe(1);
  });

  it("has a drawing for everything in the scenery", () => {
    for (const s of SCENES) expect(s.props.filter((p) => !ART[p])).toEqual([]);
  });

  it("goes from the meadow to the clouds whatever the number of weeks", () => {
    for (const n of [2, 4, 8]) {
      expect(sceneOf(0, n)).toBe(SCENES[0]);
      expect(sceneOf(n - 1, n)).toBe(SCENES[7]);
      expect(new Set(Array.from({ length: n }, (_, i) => sceneOf(i, n))).size).toBe(n);
    }
  });

  for (const width of [300, 390, 720, 1080])
    for (const [weeks, days] of [[2, 3], [4, 5], [8, 7], [4, 1]])
      it(`lays out ${weeks} weeks of ${days} days at ${width}px without overlaps`, () => {
        const b = layoutBoard(Array.from({ length: weeks }, (_, i) => ({ week: i + 1, days })), width);
        const tile = width >= 640 ? 72 : 58;
        expect(b.points).toHaveLength(weeks * days + 2);
        expect(b.road).toHaveLength(weeks * days + 1);
        b.points.forEach((p, i) => {
          expect(p.x).toBeGreaterThanOrEqual(tile / 2);
          expect(p.x).toBeLessThanOrEqual(width - tile / 2);
          expect(p.y).toBeGreaterThan(0);
          expect(p.y).toBeLessThan(b.height);
          b.points.slice(i + 1).forEach((q) => expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(tile));
        });
        for (const l of b.lands)
          for (const o of l.props) {
            expect(o.y).toBeGreaterThan(l.top);
            expect(o.y).toBeLessThan(l.bottom);
            b.points.forEach((p) => expect(Math.hypot(p.x - o.x, p.y - o.y)).toBeGreaterThan(o.size / 2 + 20));
          }
      });
});
