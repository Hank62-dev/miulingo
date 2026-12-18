import { describe, expect, it } from "vitest";
import { eyePatch, mouthPatch, warp, type Patch } from "./face-warp";

/** A painting whose red channel is the row number, so a result says which row it shows. */
const rows = (p: Patch) => {
  const src = new Uint8ClampedArray(p.w * p.h * 4);
  for (let i = 0; i < src.length; i++) src[i] = Math.floor(i / 4 / p.w);
  return src;
};
const run = (p: Patch, amount: number) => {
  const src = rows(p);
  const out = new Uint8ClampedArray(src.length);
  warp(p, amount, src, out);
  return { src, out, at: (x: number, y: number) => out[((y - p.y) * p.w + (x - p.x)) * 4] };
};

describe("face warp", () => {
  const mouth = mouthPatch({ outline: [[0, 10, 10], [10, 10, 30], [20, 10, 10]], chin: 50 });
  const eye = eyePatch({ x: 20, y: 40, rx: 10, ry: 10, top: 20 });

  it("leaves the painting alone at its own expression", () => {
    const m = run(mouth, 1);
    const e = run(eye, 0);
    expect(m.out).toEqual(m.src);
    expect(e.out.every((v, i) => Math.abs(v - e.src[i]) <= 1)).toBe(true);
  });

  it("shuts the mouth to a line and fills below with the chin", () => {
    const { at } = run(mouth, 0);
    expect(at(10, 14)).toBeGreaterThanOrEqual(20); // just under the lip: already past the old mouth
    expect(at(0, 20)).toBe(10); // the corner does not move
  });

  it("covers a shut eye with the fur above it", () => {
    const { at } = run(eye, 1);
    expect(at(20, 40)).toBeLessThanOrEqual(10); // the middle of the eye now shows what was above it
  });
});
