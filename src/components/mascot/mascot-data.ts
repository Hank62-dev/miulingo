export type MascotMood = "idle" | "wave" | "happy" | "sad" | "listening" | "thinking" | "talking";

export type MascotConfig = { skin: string; accessory: string };

export const SKINS: Record<string, { head: string; body: string; belly: string; accent: string; pupil: string }> = {
  default: { head: "#ffb3cf", body: "#ff4d8d", belly: "#fff0f5", accent: "#ff4d8d", pupil: "#111111" },
  midnight: { head: "#2b2b2b", body: "#111111", belly: "#3a3a3a", accent: "#ff4d8d", pupil: "#ff4d8d" },
  snow: { head: "#ffffff", body: "#f1f1f1", belly: "#ffe4ee", accent: "#ff4d8d", pupil: "#111111" },
  strawberry: { head: "#ff7a9c", body: "#e8306f", belly: "#ffd6e2", accent: "#fff0f5", pupil: "#111111" },
  mint: { head: "#b8f2dc", body: "#10b981", belly: "#ecfdf5", accent: "#ff4d8d", pupil: "#111111" },
};

export function parseMascotConfig(value: unknown): MascotConfig {
  const v = (value ?? {}) as Partial<MascotConfig>;
  return {
    skin: typeof v.skin === "string" ? v.skin : "default",
    accessory: typeof v.accessory === "string" ? v.accessory : "none",
  };
}
