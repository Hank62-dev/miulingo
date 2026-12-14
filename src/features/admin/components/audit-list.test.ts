import { describe, expect, it } from "vitest";
import { pageList } from "./audit-list";

describe("pageList", () => {
  it("shows every page when there are few", () => {
    expect(pageList(1, 4)).toEqual([1, 2, 3, 4]);
  });
  it("keeps the ends and two either side, with gaps", () => {
    expect(pageList(10, 20)).toEqual([1, null, 8, 9, 10, 11, 12, null, 20]);
    expect(pageList(1, 20)).toEqual([1, 2, 3, null, 20]);
    expect(pageList(4, 20)).toEqual([1, 2, 3, 4, 5, 6, null, 20]);
  });
});
