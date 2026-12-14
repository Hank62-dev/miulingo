import { describe, expect, it } from "vitest";
import { callName, personalize } from "./call-name";

describe("callName", () => {
  it("uses the given name of Vietnamese names", () => {
    expect(callName("Võ Gia Huy")).toBe("Huy");
    expect(callName("Nguyen Van An")).toBe("An");
    expect(callName("trần thị mai")).toBe("Mai");
  });

  it("uses the first name otherwise", () => {
    expect(callName("Hank")).toBe("Hank");
    expect(callName("Anna Lee")).toBe("Anna");
  });

  it("falls back to bạn", () => {
    expect(callName("")).toBe("bạn");
    expect(callName(null)).toBe("bạn");
    expect(callName("🐱🐱")).toBe("bạn");
  });

  it("fills the {ten} slot", () => {
    expect(personalize("Tuyệt vời quá, {ten} ơi!", "Võ Gia Huy")).toBe("Tuyệt vời quá, Huy ơi!");
    expect(personalize("Đã lưu!", "Huy")).toBe("Đã lưu!");
  });
});
