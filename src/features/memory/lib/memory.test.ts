import { describe, expect, it } from "vitest";
import { coachNote, friendNote, hintNote, roleNote, type Learner } from "./learner";
import { addNotes, looksPrivate, MAX_NOTES, readNotes, Remember, type Note } from "./notes";

let n = 0;
const id = () => `n${++n}`;
const note = (text: string, by: Note["by"] = "miu"): Note => ({ id: id(), text, by, at: 1 });

describe("notes", () => {
  it("adds new facts and skips ones already known", () => {
    const r = addNotes([note("Thích mèo.")], [{ text: "thích mèo", replaces: -1 }, { text: " đang học  đại học ", replaces: -1 }], "miu", 2, id);
    expect(r.added).toEqual(["đang học đại học"]);
    expect(r.notes).toHaveLength(2);
  });
  it("updates Miu's note but never one the learner wrote", () => {
    const old = [note("sắp phỏng vấn"), note("thích trà", "me")];
    const r = addNotes(old, [{ text: "đã đậu phỏng vấn", replaces: 0 }, { text: "thích cà phê", replaces: 1 }], "miu", 2, id);
    expect(r.notes.map((x) => x.text)).toEqual(["thích trà", "đã đậu phỏng vấn", "thích cà phê"]);
  });
  it("refuses contact details but keeps dates", () => {
    for (const t of ["số 0901 234 567", "mail a@b.com", "xem https://x.y"]) expect(looksPrivate(t)).toBe(true);
    for (const t of ["thi IELTS ngày 20/12/2026", "thi ngày 2026-12-20"]) expect(looksPrivate(t)).toBe(false);
  });
  it("drops Miu's oldest notes first when full", () => {
    const full = [note("của tôi", "me"), ...Array.from({ length: MAX_NOTES - 1 }, (_, i) => note(`ý ${i}`))];
    const r = addNotes(full, [{ text: "mới", replaces: -1 }], "miu", 2, id);
    expect(r.notes).toHaveLength(MAX_NOTES);
    expect(r.notes[0].text).toBe("của tôi");
    expect(r.notes.some((x) => x.text === "ý 0")).toBe(false);
  });
  it("treats a malformed answer or row as nothing", () => {
    expect(Remember.parse("oops")).toEqual([]);
    expect(Remember.parse(undefined)).toEqual([]);
    expect(readNotes([{ text: 1 }, note("ok")])).toHaveLength(1);
  });
});

describe("what the AI is told", () => {
  const l: Learner = {
    notes: [note("thích mèo")],
    today: "2026-12-18",
    plan: { goal: "Đi phỏng vấn", week: 2, weeks: 4, theme: "Công việc", todo: ["Ôn từ"], done: [] },
    words: ["latte"],
    weak: ["receipt"],
    mistakes: [{ wrong: "I goed", right: "I went" }],
    fresh: [{ wrong: "he go", right: "he goes" }],
    finished: ["Thì quá khứ"],
    streak: 4,
  };
  it("gives a friend the whole picture and a role only the English", () => {
    for (const s of ["thích mèo", "Đi phỏng vấn", "latte", "receipt", "I went", "Thì quá khứ"]) expect(friendNote(l)).toContain(s);
    expect(roleNote(l)).toContain("receipt");
    for (const f of [friendNote, roleNote]) expect(f(l)).toContain("he goes");
    expect(friendNote({ ...l, fresh: [] })).not.toContain("latest talk");
    expect(roleNote(l)).not.toContain("thích mèo");
    expect(roleNote(l)).not.toContain("phỏng vấn");
  });
  it("says nothing when memory is off or there is nothing yet", () => {
    const empty: Learner = { ...l, notes: [], plan: null, words: [], weak: [], mistakes: [], fresh: [], finished: [], streak: 0 };
    for (const f of [friendNote, roleNote, coachNote, hintNote]) {
      expect(f(null)).toBe("");
      expect(f(empty)).toBe("");
    }
  });
});
