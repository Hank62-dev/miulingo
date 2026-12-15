import { describe, expect, it } from "vitest";
import { rankVoices, voiceLabel, voiceNote } from "./voices";

const v = (name: string, lang = "en-US") => ({ name, lang, voiceURI: name });
const first = (...list: ReturnType<typeof v>[]) => rankVoices(list)[0]?.name;

describe("rankVoices", () => {
  it("prefers a female voice to a deep male one on Windows", () => {
    expect(first(v("Microsoft David - English (United States)"), v("Microsoft Zira - English (United States)"))).toContain("Zira");
  });
  it("prefers a natural female voice in Edge", () => {
    expect(
      first(
        v("Microsoft Andrew Online (Natural) - English (United States)"),
        v("Microsoft Zira - English (United States)"),
        v("Microsoft Ava Online (Natural) - English (United States)"),
      ),
    ).toContain("Ava");
  });
  it("prefers Google US English in Chrome", () => {
    expect(first(v("Microsoft David - English (United States)"), v("Microsoft Zira - English (United States)"), v("Google UK English Male", "en-GB"), v("Google US English"))).toBe("Google US English");
  });
  it("skips joke voices and other languages, and reads Android's en_US", () => {
    const names = rankVoices([v("Zarvox"), v("Linh", "vi-VN"), v("English United States", "en_US"), v("Samantha")]).map((x) => x.name);
    expect(names).toEqual(["Samantha", "English United States"]);
  });
});

describe("labels", () => {
  it("shortens names and describes the voice", () => {
    const ava = v("Microsoft Ava Online (Natural) - English (United States)");
    expect(voiceLabel(ava)).toBe("Ava");
    expect(voiceNote(ava)).toBe("Giọng Mỹ, nữ, tự nhiên");
    expect(voiceNote(v("Google UK English Male", "en-GB"))).toBe("Giọng Anh, nam, tự nhiên");
  });
});
