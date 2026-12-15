import { describe, expect, it } from "vitest";
import { floatToPcmBase64, floatToWav, pcmBase64ToFloat } from "./live";

describe("Live audio conversion", () => {
  it("round-trips samples, also past one encoding chunk", () => {
    const samples = Float32Array.from({ length: 10_000 }, (_, i) => Math.sin(i / 20));
    const back = pcmBase64ToFloat(floatToPcmBase64(samples));
    expect(back.length).toBe(samples.length);
    expect(Math.max(...back.map((v, i) => Math.abs(v - samples[i])))).toBeLessThan(0.001);
  });
  it("writes a WAV header that matches the samples", async () => {
    const v = new DataView(await floatToWav(new Float32Array(1600), 16_000).arrayBuffer());
    expect(v.byteLength).toBe(44 + 3200);
    expect(v.getUint32(0)).toBe(0x52494646); // "RIFF"
    expect(v.getUint32(24, true)).toBe(16_000);
    expect(v.getUint32(40, true)).toBe(3200);
  });
  it("clips samples that are too loud instead of wrapping around", () => {
    const [hi, lo] = pcmBase64ToFloat(floatToPcmBase64(Float32Array.of(1.5, -1.5)));
    expect(hi).toBeCloseTo(1, 3);
    expect(lo).toBe(-1);
  });
});
