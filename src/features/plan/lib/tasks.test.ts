import { describe, expect, it } from "vitest";
import { addDays, gapItemsOf, kindsForActivity, shortDate, studyDays, taskHref } from "./tasks";

describe("studyDays", () => {
  it("keeps the chosen weekdays, week by week from the start date", () => {
    // 2026-12-14 is a Monday.
    const weeks = studyDays("2026-12-14", 2, [1, 3, 5]);
    expect(weeks).toEqual([
      ["2026-12-14", "2026-12-16", "2026-12-18"],
      ["2026-12-21", "2026-12-23", "2026-12-25"],
    ]);
  });

  it("starts a week mid-week when the plan does", () => {
    // Thursday start: week 1 runs Thu..Wed.
    expect(studyDays("2026-12-17", 1, [1, 4])).toEqual([["2026-12-17", "2026-12-21"]]);
  });

  it("crosses month and year ends", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
});

describe("taskHref", () => {
  it("opens the right page for each kind", () => {
    expect(taskHref({ kind: "deck", ref: "o-san-bay", mode: "speed-match" })).toBe("/learn/o-san-bay/speed-match");
    expect(taskHref({ kind: "deck", ref: "o-san-bay", mode: "nonsense" })).toBe("/learn/o-san-bay/flashcard");
    expect(taskHref({ kind: "weak", ref: null, mode: null })).toBe("/learn/tu-yeu/flashcard");
    expect(taskHref({ kind: "review", ref: null, mode: null })).toBe("/learn/review");
    expect(taskHref({ kind: "video", ref: "hoi-duong", mode: null })).toBe("/watch/hoi-duong");
    expect(taskHref({ kind: "speak", ref: "cafe", mode: null })).toBe("/speak/cafe");
    expect(taskHref({ kind: "lesson", ref: "thi-hien-tai", mode: null })).toBe("/learn/lessons/thi-hien-tai");
  });
});

describe("kindsForActivity", () => {
  it("maps finished activities to the tasks they complete", () => {
    expect(kindsForActivity("flashcard", "review")).toEqual([{ kind: "review", ref: null }]);
    expect(kindsForActivity("speed_match", "tu-yeu")).toEqual([{ kind: "weak", ref: null }]);
    expect(kindsForActivity("speed_match", "o-san-bay")).toEqual([{ kind: "deck", ref: "o-san-bay" }]);
    expect(kindsForActivity("ai_session", "cafe")).toEqual([{ kind: "speak", ref: "cafe" }]);
    expect(kindsForActivity("video_watch", "hoi-duong")).toEqual([{ kind: "video", ref: "hoi-duong" }]);
    expect(kindsForActivity("dictation", "x")).toHaveLength(2);
    expect(kindsForActivity("flashcard", undefined)).toEqual([]);
    expect(kindsForActivity("lesson", "thi-hien-tai")).toEqual([{ kind: "lesson", ref: "thi-hien-tai" }]);
  });
});

it("formats a short Vietnamese date", () => {
  expect(shortDate("2026-12-15")).toBe("T3, 15/12");
  expect(shortDate("2026-12-20")).toBe("CN, 20/12");
});

describe("gapItemsOf", () => {
  it("infers draftable items from a plan's plain-text gaps", () => {
    const items = gapItemsOf({ gaps: ["Bài học chuyên sâu về viết CV bằng tiếng Anh", "Bộ từ vựng ngành IT", "Luyện nói phỏng vấn"] }, "unknown");
    expect(items.map((i) => i.kind)).toEqual(["lesson", "deck", "speak"]);
    expect(items[0]).toMatchObject({ topic: "Bài học chuyên sâu về viết CV bằng tiếng Anh", level: "Intermediate" });
  });
  it("keeps structured gaps as they are", () => {
    const g = { text: "x", kind: "dialogue" as const, topic: "x", level: "Advanced" as const };
    expect(gapItemsOf({ gaps: ["x"], gapItems: [g] }, "Beginner")).toEqual([g]);
  });
});
