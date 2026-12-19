import { describe, expect, it } from "vitest";
import { lockedUntil } from "@/features/security/lib/lock-text";
import { eventText } from "./security";

describe("eventText", () => {
  it("names the penalty of each strike", () => {
    expect(eventText({ kind: "burst", level: 1, hits: 61 })).toEqual({ what: "Gửi 61 yêu cầu trong một phút", done: "Đã khóa 15 phút" });
    expect(eventText({ kind: "burst", level: 2, hits: 61 }).done).toContain("24 giờ");
    expect(eventText({ kind: "burst", level: 3, hits: 61 }).done).toContain("tới khi bạn mở");
    expect(eventText({ kind: "burst", level: 0, hits: 61 }).done).toContain("quản trị");
  });
});

describe("lockedUntil", () => {
  it("gives the time in Vietnam, or says it has no end", () => {
    expect(lockedUntil("2026-12-19T07:30:00Z")).toContain("14:30");
    expect(lockedUntil(null)).toBe("cho tới khi quản trị viên mở lại");
  });
});
