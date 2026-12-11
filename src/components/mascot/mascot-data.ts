export type MascotMood = "idle" | "wave" | "happy" | "sad" | "listening" | "thinking" | "talking";

export type MascotConfig = { skin: string; accessory: string };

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
  /** CSS filter that recolours the illustrated mascot into this fur. */
  filter?: string;
};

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
    filter: "grayscale(0.6) brightness(0.62) contrast(1.15) hue-rotate(230deg)",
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
    filter: "saturate(0.12) brightness(1.08)",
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
    filter: "saturate(2.8) hue-rotate(-14deg) contrast(1.06) brightness(0.92)",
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
    filter: "hue-rotate(155deg) saturate(1.1)",
  },
};

export function parseMascotConfig(value: unknown): MascotConfig {
  const v = (value ?? {}) as Partial<MascotConfig>;
  return {
    skin: typeof v.skin === "string" ? v.skin : "default",
    accessory: typeof v.accessory === "string" ? v.accessory : "none",
  };
}
