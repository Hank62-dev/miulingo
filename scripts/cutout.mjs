// Removes the flat white background from generated sticker illustrations.
// Flood-fills near-white pixels from the image border, so white areas inside
// the dark outline stay opaque. Usage: node scripts/cutout.mjs in.png out.webp [size]
import sharp from "sharp";

const [, , input, output, sizeArg] = process.argv;
const size = Number(sizeArg ?? 256);

const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const px = (x, y) => (y * w + x) * 4;
const isBg = (i) => data[i] > 232 && data[i + 1] > 232 && data[i + 2] > 232;

const seen = new Uint8Array(w * h);
const stack = [];
for (let x = 0; x < w; x++) stack.push([x, 0], [x, h - 1]);
for (let y = 0; y < h; y++) stack.push([0, y], [w - 1, y]);
while (stack.length) {
  const [x, y] = stack.pop();
  if (x < 0 || y < 0 || x >= w || y >= h) continue;
  const k = y * w + x;
  if (seen[k]) continue;
  seen[k] = 1;
  if (!isBg(px(x, y))) continue;
  data[px(x, y) + 3] = 0;
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
// Soften the edge: pixels next to removed background get partial alpha based on lightness.
for (let y = 1; y < h - 1; y++) {
  for (let x = 1; x < w - 1; x++) {
    const i = px(x, y);
    if (data[i + 3] === 0) continue;
    const nearBg = [px(x + 1, y), px(x - 1, y), px(x, y + 1), px(x, y - 1)].some((j) => data[j + 3] === 0);
    if (nearBg) {
      const light = (data[i] + data[i + 1] + data[i + 2]) / 3;
      if (light > 200) data[i + 3] = Math.round(255 * (1 - (light - 200) / 55));
    }
  }
}

await sharp(data, { raw: { width: w, height: h, channels: 4 } })
  .trim({ threshold: 1 })
  .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: "lanczos3" })
  .webp({ quality: 92, alphaQuality: 100 })
  .toFile(output);
console.log("ok", output);
