import { describe, expect, it } from "vitest";
import { compareSpelling, normalizeSpelling } from "./spelling";

const wrongAt = (attempt: string, target: string) =>
  compareSpelling(attempt, target)
    .map((m, i) => (m.ok ? -1 : i))
    .filter((i) => i >= 0);

describe("compareSpelling", () => {
  it("accepts the same word whatever the case and spacing", () => {
    expect(normalizeSpelling("  Ice   Cream ")).toBe("ice cream");
    expect(wrongAt("ICE cream", "ice cream")).toEqual([]);
  });

  it("marks only the letters that differ", () => {
    const swapped = wrongAt("recieve", "receive");
    expect(swapped.length).toBeGreaterThan(0);
    expect(swapped.every((i) => i === 3 || i === 4)).toBe(true);
    expect(wrongAt("aple", "apple")).toHaveLength(1);
    expect(wrongAt("bananna", "banana")).toEqual([]);
  });

  it("marks everything when nothing was typed", () => {
    expect(wrongAt("", "cat")).toEqual([0, 1, 2]);
  });
});
