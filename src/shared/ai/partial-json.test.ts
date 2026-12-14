import { describe, expect, it } from "vitest";
import { partialJsonString } from "./partial-json";

describe("partialJsonString", () => {
  it("reads a field once its closing quote has arrived", () => {
    expect(partialJsonString('{"transcript": "I want a coffee", "reply": "Sure! Hot or', "transcript")).toBe("I want a coffee");
    expect(partialJsonString('{"transcript": "I want a coffee", "reply": "Sure! Hot or', "reply")).toBeUndefined();
  });

  it("unescapes quotes and newlines", () => {
    expect(partialJsonString('{"reply": "She said \\"hi\\"\\nthen left", "x"', "reply")).toBe('She said "hi"\nthen left');
  });

  it("keeps an empty transcript distinct from a missing one", () => {
    expect(partialJsonString('{"transcript": "", "reply": "Sorry?"}', "transcript")).toBe("");
    expect(partialJsonString('{"reply": "Sorry?"}', "transcript")).toBeUndefined();
  });

  it("does not stop at an escaped quote", () => {
    expect(partialJsonString('{"reply": "a \\"quoted', "reply")).toBeUndefined();
  });
});
