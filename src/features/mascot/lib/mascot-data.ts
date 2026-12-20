import type { FaceMap } from "./face-warp";

export type MascotMood = "idle" | "wave" | "happy" | "sad" | "listening" | "thinking" | "talking";

/** Miu wears one fur and up to one accessory in each slot, and can bring one companion (pet). */
export const ACCESSORY_SLOTS = ["head", "face", "pet"] as const;
export type AccessorySlot = (typeof ACCESSORY_SLOTS)[number];
export type MascotConfig = { skin: string } & Record<AccessorySlot, string>;

export const NO_OUTFIT: MascotConfig = { skin: "default", head: "none", face: "none", pet: "none" };

/** Which slot each accessory is worn in (shop items and the seasonal ones). */
export const ACCESSORY_SLOT: Record<string, AccessorySlot> = {
  bow: "head", flower: "head", cap: "head", headphones: "head", crown: "head", beret: "head", party: "head", halo: "head", starclip: "head",
  santa: "head", witch: "head", mai: "head", wreath: "head", hearts: "head",
  sprout: "head", bunnyears: "head", nonla: "head", nightcap: "head", froghat: "head", mushroom: "head", chef: "head", grad: "head",
  glasses: "face", sunglasses: "face", starshades: "face", monocle: "face", cheekhearts: "face",
  bandaid: "face", moustache: "face", roundshades: "face", pixelshades: "face",
  chick: "pet", bunny: "pet", penguin: "pet", starling: "pet", dragon: "pet",
  frog: "pet", fox: "pet", owl: "pet", panda: "pet",
};

export type Skin = {
  /** Fur base, its lit top and its shaded edge (for the glossy gradient). */
  head: string;
  light: string;
  shade: string;
  belly: string;
  /** Inside of the ears and paw beans. */
  inner: string;
  blush: string;
  /** Outline — a soft dark tone instead of pure black looks friendlier. */
  line: string;
  /** Colour glint at the bottom of the eyes. */
  iris: string;
  /** CSS filter that recolours the default illustration into this fur (used when there is no art). */
  filter?: string;
  /** Its own illustration, drawn for this fur. */
  art?: MascotArt;
};

/** An illustration of Miu and where its eyes are, in image pixels (accessories are placed by the eyes). */
export type MascotArt = { src: string; w: number; h: number; eyeL: { x: number; y: number }; eyeR: { x: number; y: number }; face: FaceMap };

export const DEFAULT_ART: MascotArt = { src: "/images/mascot/miu-wave.webp", w: 576, h: 720, eyeL: { x: 206, y: 223 }, eyeR: { x: 357, y: 226 }, face: {
  mouth: { outline: [[240, 274, 274], [244, 276, 284], [250, 276, 297], [259, 273, 306], [268, 269, 309], [272, 267, 309], [280, 271, 307], [288, 278, 301], [294, 281, 292], [299, 283, 283]], chin: 336 },
  eyes: [{ x: 203, y: 205, rx: 37, ry: 35, top: 148 }, { x: 357, y: 226, rx: 38, ry: 36, top: 170 }],
} };

const FUR_FACE: FaceMap = {
  mouth: { outline: [[254, 278, 278], [258, 280, 288], [264, 280, 300], [273, 277, 309], [282, 273, 312], [286, 271, 312], [294, 275, 310], [302, 282, 304], [308, 285, 295], [313, 287, 287]], chin: 339 },
  eyes: [{ x: 218, y: 211, rx: 37, ry: 35, top: 152 }, { x: 369, y: 233, rx: 38, ry: 36, top: 178 }],
};
// The four fur illustrations share one layout (same pose, cropped to the same box).
const furArt = (id: string): MascotArt => ({ src: `/images/mascot/miu-${id}.webp`, w: 600, h: 728, eyeL: { x: 220, y: 213 }, eyeR: { x: 367, y: 232 }, face: FUR_FACE });

export const SKINS: Record<string, Skin> = {
  default: {
    head: "#ffc2d9",
    light: "#ffe9f2",
    shade: "#f28db6",
    belly: "#fff5f9",
    inner: "#ff8fbb",
    blush: "#ff6f9f",
    line: "#4a2340",
    iris: "#ff7aa8",
  },
  midnight: {
    head: "#4a4466",
    light: "#6e6790",
    shade: "#2b273d",
    belly: "#625b82",
    inner: "#ff8fbb",
    blush: "#ff6f9f",
    line: "#1b1828",
    iris: "#b69cff",
    art: furArt("midnight"),
  },
  snow: {
    head: "#ffffff",
    light: "#ffffff",
    shade: "#e2dcef",
    belly: "#fff3f8",
    inner: "#ffc2d9",
    blush: "#ffa3c4",
    line: "#4a3a55",
    iris: "#8fb8ff",
    art: furArt("snow"),
  },
  strawberry: {
    head: "#ff8fb1",
    light: "#ffc4d6",
    shade: "#e0507c",
    belly: "#ffe3ed",
    inner: "#ffe0ea",
    blush: "#ff3d77",
    line: "#5a1630",
    iris: "#ff4d6d",
    art: furArt("strawberry"),
  },
  mint: {
    head: "#bdf0db",
    light: "#e9fff5",
    shade: "#7fd5b2",
    belly: "#f4fffa",
    inner: "#ffb3cf",
    blush: "#ff8fb1",
    line: "#1f4a3c",
    iris: "#3ccf9c",
    art: furArt("mint"),
  },
};

export function parseMascotConfig(value: unknown): MascotConfig {
  const v = (value ?? {}) as Partial<Record<string, unknown>>;
  const str = (x: unknown, slot: AccessorySlot) => (typeof x === "string" && (x === "none" || ACCESSORY_SLOT[x] === slot) ? x : "none");
  const config: MascotConfig = {
    skin: typeof v.skin === "string" ? v.skin : "default",
    head: str(v.head, "head"),
    face: str(v.face, "face"),
    pet: str(v.pet, "pet"),
  };
  // Older saves kept a single `accessory`: move it into its slot.
  if (typeof v.accessory === "string" && ACCESSORY_SLOT[v.accessory] && config[ACCESSORY_SLOT[v.accessory]] === "none") {
    config[ACCESSORY_SLOT[v.accessory]] = v.accessory;
  }
  return config;
}
