import { describe, expect, it } from "vitest";
import { parseBlocks } from "./markdown";

describe("parseBlocks", () => {
  it("groups headings, lists, tips and tables", () => {
    const b = parseBlocks("## Present simple\nUsed for habits.\n\n- I work\n- She works\n> Add -s for he/she/it\n| Subject | Verb |\n|---|---|\n| I | work |\n1. one\n2. two");
    expect(b.map((x) => x.t)).toEqual(["h2", "p", "ul", "tip", "table", "ol"]);
    expect(b[2]).toEqual({ t: "ul", items: ["I work", "She works"] });
    expect(b[4]).toEqual({ t: "table", rows: [["Subject", "Verb"], ["I", "work"]] });
  });
  it("joins wrapped paragraph lines", () => {
    expect(parseBlocks("a\nb\n\nc")).toEqual([{ t: "p", text: "a b" }, { t: "p", text: "c" }]);
  });
});
