import { describe, expect, it } from "vitest";
import { closed, emptyLog, finalTurns, heard, said } from "./call-log";

const script = (log: ReturnType<typeof said>) => finalTurns(log).map((t) => `${t.role}: ${t.en}`);

describe("call log", () => {
  it("joins pieces into lines", () => {
    let log = said(said(emptyLog, "Hi "), "there!");
    log = heard(heard(closed(log), "I want"), " a coffee");
    log = closed(said(log, "Sure."));
    expect(script(log)).toEqual(["ai: Hi there!", "user: I want a coffee", "ai: Sure."]);
  });

  it("puts late words with the line being answered", () => {
    let log = heard(closed(said(emptyLog, "Hi!")), "I want a");
    log = heard(said(log, "Sure, "), " coffee");
    log = said(log, "what size?");
    expect(script(log)).toEqual(["ai: Hi!", "user: I want a coffee", "ai: Sure, what size?"]);
  });

  it("places words that only arrive after the answer began above it", () => {
    const log = heard(said(closed(said(emptyLog, "Hi!")), "Sure."), "Coffee please");
    expect(script(log)).toEqual(["ai: Hi!", "user: Coffee please", "ai: Sure."]);
  });

  it("starts a new line after Miu is talked over", () => {
    const log = heard(closed(said(heard(closed(said(emptyLog, "Hi!")), "Tea."), "We have many")), "Wait, coffee.");
    expect(script(log)).toEqual(["ai: Hi!", "user: Tea.", "ai: We have many", "user: Wait, coffee."]);
  });
});
