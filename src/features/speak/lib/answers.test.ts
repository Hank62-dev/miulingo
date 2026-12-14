import { describe, expect, it } from "vitest";
import { acceptedAnswers, loose } from "./answers";

describe("acceptedAnswers", () => {
  it("splits an alternative written in brackets", () => {
    expect(acceptedAnswers("listen to music and code (hoặc: listening to music and coding)")).toEqual([
      "listen to music and code",
      "listening to music and coding",
    ]);
    expect(acceptedAnswers("went (or: have gone)")).toEqual(["went", "have gone"]);
  });

  it("splits slashes and 'hoặc' between answers", () => {
    expect(acceptedAnswers("a / the")).toEqual(["a", "the"]);
    expect(acceptedAnswers("I am a developer hoặc I'm a developer")).toEqual(["I am a developer", "I'm a developer"]);
  });

  it("keeps a plain answer, including one with 'or' inside it", () => {
    expect(acceptedAnswers("coffee or tea")).toEqual(["coffee or tea"]);
    expect(acceptedAnswers("I'm a software developer.")).toEqual(["I'm a software developer."]);
  });
});

it("compares loosely", () => {
  expect(loose("Listen to music, and coding!")).toBe("listen to music and coding");
});
