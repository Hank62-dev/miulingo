import { describe, expect, it } from "vitest";
import { activityText, daysAgo, liveStreak } from "./learners";

// 00:30 on 19 December in Vietnam, still 18 December in UTC.
const now = Date.parse("2026-12-18T17:30:00Z");

describe("learner helpers", () => {
  it("counts days by the Vietnamese calendar", () => {
    expect(daysAgo("2026-12-18T17:05:00Z", now)).toBe("Hôm nay");
    expect(daysAgo("2026-12-18T16:00:00Z", now)).toBe("Hôm qua");
    expect(daysAgo("2026-12-14T03:00:00Z", now)).toBe("5 ngày trước");
    expect(daysAgo(null, now)).toBe("Chưa học lần nào");
  });
  it("drops a streak that has been broken", () => {
    expect(liveStreak({ streak_days: 9, last_study_date: "2026-12-18" }, now)).toBe(9);
    expect(liveStreak({ streak_days: 9, last_study_date: "2026-12-17" }, now)).toBe(0);
  });
  it("names an activity, and leaves private content unnamed", () => {
    expect(activityText({ activity: "mix", ref_id: "family", title: "Gia đình" })).toBe("Kết hợp 5 game: Gia đình");
    expect(activityText({ activity: "flashcard", ref_id: "review", title: null })).toBe("Lật thẻ: từ đến hạn ôn");
    expect(activityText({ activity: "video_watch", ref_id: "my-own", title: null })).toBe("Nghe");
  });
});
