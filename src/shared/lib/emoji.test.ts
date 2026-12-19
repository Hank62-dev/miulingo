import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { EMOJI_GROUPS } from "@/features/admin/lib/emoji-data";
import { DRAWN, emojiUrl } from "./emoji";

it("has a drawing file for every icon the admin can pick", () => {
  const all = [...DRAWN, ...EMOJI_GROUPS.flatMap((g) => g.items.map(([e]) => e))];
  expect(all.filter((e) => !existsSync(`public${emojiUrl(e)}`))).toEqual([]);
});

it("treats an emoji the same with and without its variation mark", () => {
  expect(emojiUrl("✈")).toBe(emojiUrl("✈️"));
  expect(emojiUrl("🦑")).toContain("fluent-emoji-3d");
});
