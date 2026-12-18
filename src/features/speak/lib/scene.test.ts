import { describe, expect, it } from "vitest";
import { freeTalk, manner, missionsNote, occasion } from "./scene";

describe("free talk", () => {
  const free = freeTalk("Beginner", 0);
  const cafe = { ...free, id: "cafe", setting: "A café.", mission: ["Gọi đồ uống", "Trả tiền"] };

  it("has no tasks and opens differently the next day", () => {
    expect(missionsNote(free)).toBe("");
    expect(freeTalk("Beginner", 1).opening).not.toEqual(free.opening);
  });
  it("keeps role-plays as they were", () => {
    expect(missionsNote(cafe)).toContain("0. Gọi đồ uống; 1. Trả tiền");
    expect(manner(cafe)).toContain("Stay in character");
    expect(occasion(cafe)).toBe("in a role-play: A café.");
  });
});
