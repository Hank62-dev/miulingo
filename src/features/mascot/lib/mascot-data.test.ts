import { describe, expect, it } from "vitest";
import { ACCESSORY_SLOT, parseMascotConfig } from "./mascot-data";
import { SEASONS } from "@/features/seasons/lib/seasons";

describe("parseMascotConfig", () => {
  it("moves an old single accessory into its slot", () => {
    expect(parseMascotConfig({ skin: "mint", accessory: "glasses" })).toEqual({ skin: "mint", head: "none", face: "glasses", neck: "none" });
    expect(parseMascotConfig({ skin: "default", accessory: "crown" })).toMatchObject({ head: "crown", face: "none" });
  });

  it("keeps a full outfit and drops pieces in the wrong slot", () => {
    expect(parseMascotConfig({ skin: "snow", head: "beret", face: "monocle", neck: "pearls" })).toEqual({ skin: "snow", head: "beret", face: "monocle", neck: "pearls" });
    expect(parseMascotConfig({ head: "scarf", face: "crown", neck: 3 })).toEqual({ skin: "default", head: "none", face: "none", neck: "none" });
  });

  it("knows the slot of every holiday accessory", () => {
    for (const s of Object.values(SEASONS)) expect(ACCESSORY_SLOT[s.accessory]).toBeDefined();
  });
});
