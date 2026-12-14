import { describe, expect, it } from "vitest";
import { activeLineIndex, diffDictation, parseTranscript, tokenize, youtubeIdFromUrl } from "./subtitles";

describe("parseTranscript", () => {
  it("parses SRT", () => {
    const srt = `1\n00:00:01,000 --> 00:00:03,500\nHello <i>there</i>!\n\n2\n00:00:04,000 --> 00:00:06,000\nHow are you?\n`;
    expect(parseTranscript(srt)).toEqual([
      { start: 1, end: 3.5, en: "Hello there!" },
      { start: 4, end: 6, en: "How are you?" },
    ]);
  });

  it("parses WebVTT and merges repeated auto-caption lines", () => {
    const vtt = `WEBVTT\n\n00:01.000 --> 00:02.000 align:start\nI love coffee\n\n00:02.000 --> 00:03.000\nI love coffee\n\n00:03.000 --> 00:05.000\nme too`;
    expect(parseTranscript(vtt)).toEqual([
      { start: 1, end: 3, en: "I love coffee" },
      { start: 3, end: 5, en: "me too" },
    ]);
  });

  it("parses YouTube transcript panel text", () => {
    const t = `0:00\nwelcome back everyone\n0:04\ntoday we talk about food\n1:02:03 the end`;
    const lines = parseTranscript(t);
    expect(lines.map((l) => [l.start, l.en])).toEqual([
      [0, "welcome back everyone"],
      [4, "today we talk about food"],
      [3723, "the end"],
    ]);
    expect(lines[0].end).toBe(4);
  });
});

describe("diffDictation", () => {
  it("scores words and ignores case and punctuation", () => {
    const r = diffDictation("Can I have an iced latte, please?", "can i have a iced latte please");
    expect(r.total).toBe(7);
    expect(r.correct).toBe(6);
    expect(r.words.find((w) => w.word === "an")?.correct).toBe(false);
  });

  it("keeps alignment after a missing word", () => {
    const r = diffDictation("Go straight ahead and turn left", "go ahead and turn left");
    expect(r.correct).toBe(5);
    expect(r.words[1]).toEqual({ word: "straight", correct: false });
  });

  it("treats curly and straight apostrophes alike", () => {
    expect(diffDictation("I’m running late", "I'm running late").correct).toBe(3);
  });
});

describe("helpers", () => {
  it("tokenizes words and punctuation", () => {
    expect(tokenize("Hi! I'm Miu.")).toEqual([
      { text: "Hi", word: true },
      { text: "! ", word: false },
      { text: "I'm", word: true },
      { text: " ", word: false },
      { text: "Miu", word: true },
      { text: ".", word: false },
    ]);
  });

  it("finds the active line", () => {
    const lines = [{ start: 0, end: 2, en: "a" }, { start: 2, end: 4, en: "b" }];
    expect(activeLineIndex(lines, 3)).toBe(1);
    expect(activeLineIndex(lines, -1)).toBe(-1);
  });

  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10", "dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://example.com/watch?v=x", null],
  ])("youtube id from %s", (url, id) => {
    expect(youtubeIdFromUrl(url)).toBe(id);
  });
});

describe("YouTube transcript with screen-reader labels", () => {
  it("drops the spoken time glued to each stamp", () => {
    const pasted = "5:565 minutes, 56 secondsIn other words, we need to be gritty about getting our kids grittier. Thank you.\n\n6:036 minutes, 3 seconds(Applause)";
    expect(parseTranscript(pasted).map((l) => [l.start, l.en])).toEqual([
      [356, "In other words, we need to be gritty about getting our kids grittier. Thank you."],
      [363, "(Applause)"],
    ]);
  });

  it("handles seconds only, a single unit, hours and the Vietnamese labels", () => {
    expect(parseTranscript("0:077 secondsImagine you're on a cruise")[0].en).toBe("Imagine you're on a cruise");
    expect(parseTranscript("1:001 minuteHello")[0].en).toBe("Hello");
    expect(parseTranscript("1:02:031 hour, 2 minutes, 3 secondsHi")[0]).toMatchObject({ start: 3723, en: "Hi" });
    expect(parseTranscript("5:565 phút, 56 giâyXin chào")[0].en).toBe("Xin chào");
  });

  it("keeps text that only happens to start with a duration", () => {
    expect(parseTranscript("0:10 5 minutes later, she came back")[0].en).toBe("5 minutes later, she came back");
  });
});
