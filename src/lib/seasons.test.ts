import { describe, expect, it } from "vitest";
import { resolveSeason, seasonForDate, seasonRanges } from "./seasons";

describe("seasonForDate", () => {
  it("detects fixed-date holidays", () => {
    expect(seasonForDate("2026-12-24")).toBe("christmas");
    expect(seasonForDate("2026-10-31")).toBe("halloween");
    expect(seasonForDate("2026-11-20")).toBe("teacher");
    expect(seasonForDate("2026-03-08")).toBe("women");
    expect(seasonForDate("2027-01-01")).toBe("newyear");
    expect(seasonForDate("2026-12-31")).toBe("newyear");
  });

  it("follows the lunar calendar for Tết and Trung Thu", () => {
    expect(seasonForDate("2027-02-06")).toBe("tet");
    expect(seasonForDate("2027-01-28")).toBe("tet");
    expect(seasonForDate("2026-09-25")).toBe("midautumn");
    expect(seasonForDate("2027-09-15")).toBe("midautumn");
  });

  it("lets Tết win over Valentine when they overlap", () => {
    expect(seasonForDate("2026-02-14")).toBe("tet");
    expect(seasonForDate("2028-02-14")).toBe("valentine");
  });

  it("returns null on ordinary days", () => {
    expect(seasonForDate("2026-06-15")).toBeNull();
    expect(seasonForDate("2026-12-27")).toBeNull();
  });

  it("keeps every range ordered", () => {
    for (const [start, end] of seasonRanges(2027)) expect(start <= end).toBe(true);
  });
});

describe("resolveSeason", () => {
  it("respects the learner's preference", () => {
    expect(resolveSeason("off", "2026-12-24")).toBeNull();
    expect(resolveSeason("auto", "2026-12-24")).toBe("christmas");
    expect(resolveSeason("tet", "2026-06-15")).toBe("tet");
  });
});
