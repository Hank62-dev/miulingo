import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { SKINS } from "./themes";

const css = readFileSync("src/app/globals.css", "utf8");
/** Commas outside brackets separate the layers. */
const layers = (v: string) => v.replace(/\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, "").split(",").length;

it("gives every theme its colours, dark or light as listed", () => {
  for (const s of SKINS) {
    const block = css.split(`[data-skin="${s.id}"] {`).slice(1).map((b) => b.slice(0, b.indexOf("}"))).find((b) => b.includes("--bg:"));
    expect(block, s.id).toBeTruthy();
    expect(block, s.id).toContain(`color-scheme: ${s.dark ? "dark" : "light"}`);
    const size = block!.match(/--skin-size: ([^;]+);/)?.[1];
    if (size) expect(layers(size), s.id).toBe(layers(block!.match(/--skin-bg: ([^;]+);/)![1]));
  }
});

it("gives every season three background layers", () => {
  for (const m of css.matchAll(/--season-bg: ([^;]+);/g)) expect(layers(m[1])).toBe(3);
});
