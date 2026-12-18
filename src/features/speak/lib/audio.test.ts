import { describe, expect, it } from "vitest";
import { barsOf, downsampler } from "./audio";

describe("audio", () => {
  it("keeps time across blocks when bringing a rate down", () => {
    const down = downsampler(44_100);
    let n = 0;
    for (let i = 0; i < 100; i++) n += down(new Float32Array(2048).fill(0.5)).length;
    expect(Math.abs(n - (204_800 * 16_000) / 44_100)).toBeLessThan(2);
    expect(downsampler(48_000)(new Float32Array(6).fill(0.5))).toEqual(new Float32Array([0.5, 0.5]));
  });
  it("draws the loudest part at full height", () => {
    const s = new Float32Array(3000);
    s.fill(0.2, 0, 1500);
    const bars = barsOf(s, 10);
    expect(bars[0]).toBe(1);
    expect(bars[9]).toBe(0);
  });
});
