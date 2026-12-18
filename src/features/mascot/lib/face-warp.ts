/**
 * Moves the mouth and eyelids of a painted face by stretching the painting itself, one column of
 * pixels at a time, so every fur keeps its own brushwork and no extra drawings are needed.
 */
export type Mouth = {
  /** x, lip line and lower edge of the open mouth at that x, left to right. Straight in between. */
  outline: [x: number, lip: number, bottom: number][];
  /** The chin below takes up the slack down to here. */
  chin: number;
};
/** The eye's outline as an ellipse; `top` is as high as the fur above may stretch from (below the brow). */
export type Eye = { x: number; y: number; rx: number; ry: number; top: number };
export type FaceMap = { mouth: Mouth; eyes: [Eye, Eye] };

type Span = { to: number; from0: number; from1: number };
/** One column: where each stretch of the result ends, and which part of the painting it shows. */
export type Column = Span[];
export type Patch = { x: number; y: number; w: number; h: number; column: (x: number, amount: number) => Column | null };

const CLOSED_PX = 3; // a shut mouth is still a line
const LID_PX = 5; // the dark edge carried down by the eyelid

/** amount: 0 shut, 1 as painted, a little more than 1 wide open. */
export function mouthPatch({ outline, chin }: Mouth): Patch {
  const x0 = outline[0][0];
  const x1 = outline[outline.length - 1][0];
  const y = Math.min(...outline.map((p) => p[1]));
  return {
    x: x0,
    y,
    w: x1 - x0 + 1,
    h: chin - y,
    column(x, amount) {
      const i = outline.findIndex((p) => p[0] >= x);
      if (i < 0) return null;
      const b = outline[i];
      const a = outline[Math.max(0, i - 1)];
      const t = b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0]);
      const lip = a[1] + (b[1] - a[1]) * t;
      const bottom = a[2] + (b[2] - a[2]) * t;
      const open = bottom - lip;
      if (open < 0.5) return null;
      const end = lip + Math.max(Math.min(CLOSED_PX, open), open * amount);
      return [
        { to: lip, from0: y, from1: lip },
        { to: end, from0: lip, from1: bottom },
        { to: chin, from0: bottom, from1: chin },
      ];
    },
  };
}

/** amount: 0 open, 1 shut. The fur above slides down over the eye with the dark lid line at its edge. */
export function eyePatch(e: Eye): Patch {
  const bottom = Math.ceil(e.y + e.ry);
  return {
    x: Math.ceil(e.x - e.rx),
    y: e.top,
    w: Math.floor(e.rx * 2),
    h: bottom - e.top + 1,
    column(x, amount) {
      const u = (x - e.x) / e.rx;
      if (Math.abs(u) >= 1) return null;
      const half = e.ry * Math.sqrt(1 - u * u);
      const a0 = e.y - half;
      const a1 = e.y + half;
      const edge = Math.min(LID_PX, a1 - a0);
      const lid = a0 + (a1 - edge - a0) * amount;
      return [
        { to: lid, from0: e.top, from1: a0 },
        { to: lid + edge, from0: a0, from1: a0 + edge },
        { to: bottom + 1, from0: lid + edge, from1: bottom + 1 },
      ];
    },
  };
}

/** Fills `out` with the patch at this amount, reading from `src` (the same rectangle of the painting, RGBA). */
export function warp(patch: Patch, amount: number, src: Uint8ClampedArray, out: Uint8ClampedArray) {
  const { x, y, w, h } = patch;
  for (let cx = 0; cx < w; cx++) {
    const col = patch.column(x + cx, amount);
    let s = 0;
    let start = y;
    for (let cy = 0; cy < h; cy++) {
      const o = (cy * w + cx) * 4;
      let from = y + cy;
      if (col) {
        while (s < col.length - 1 && y + cy >= col[s].to) start = col[s++].to;
        const { to, from0, from1 } = col[s];
        from = to > start ? from0 + ((y + cy - start) / (to - start)) * (from1 - from0) : from0;
      }
      const f = Math.min(h - 1, Math.max(0, from - y));
      const top = Math.floor(f);
      const k = f - top;
      const p = (top * w + cx) * 4;
      const q = (Math.min(h - 1, top + 1) * w + cx) * 4;
      for (let c = 0; c < 4; c++) out[o + c] = src[p + c] * (1 - k) + src[q + c] * k;
    }
  }
}
