import { describe, expect, it } from "vitest";
import { floatToPcmBase64, pcmBase64ToFloat } from "./live";

describe("Live audio conversion", () => {
  it("round-trips samples, also past one encoding chunk", () => {
    const samples = Float32Array.from({ length: 10_000 }, (_, i) => Math.sin(i / 20));
    const back = pcmBase64ToFloat(floatToPcmBase64(samples));
    expect(back.length).toBe(samples.length);
    expect(Math.max(...back.map((v, i) => Math.abs(v - samples[i])))).toBeLessThan(0.001);
  });
  it("clips samples that are too loud instead of wrapping around", () => {
    const [hi, lo] = pcmBase64ToFloat(floatToPcmBase64(Float32Array.of(1.5, -1.5)));
    expect(hi).toBeCloseTo(1, 3);
    expect(lo).toBe(-1);
  });
});
