export type SubtitleLine = { start: number; end: number; en: string; vi?: string; speaker?: string };

export function parseSubtitles(value: unknown): SubtitleLine[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((l): l is SubtitleLine => typeof l?.en === "string" && typeof l?.start === "number")
    .map((l) => ({ start: l.start, end: typeof l.end === "number" ? l.end : l.start + 3, en: l.en, vi: l.vi, speaker: l.speaker }));
}

function toSeconds(stamp: string) {
  const m = stamp.trim().replace(",", ".").match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/);
  if (!m) return NaN;
  return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Parses SRT or WebVTT text, or a simple "0:05 Hello there" per-line transcript
 * (the format YouTube's "Show transcript" panel copies as).
 */
export function parseTranscript(text: string): SubtitleLine[] {
  const src = text.replace(/\r/g, "").replace(/^\uFEFF/, "");
  const cue = /(\d{1,2}:)?\d{1,2}:\d{1,2}[.,]\d{1,3}\s*-->\s*(\d{1,2}:)?\d{1,2}:\d{1,2}[.,]\d{1,3}/;
  const lines: SubtitleLine[] = [];

  if (cue.test(src)) {
    for (const block of src.split(/\n{2,}/)) {
      const rows = block.split("\n");
      const ti = rows.findIndex((r) => cue.test(r));
      if (ti < 0) continue;
      const [a, b] = rows[ti].split("-->");
      const textPart = decode(rows.slice(ti + 1).join(" "));
      const start = toSeconds(a);
      const end = toSeconds(b.trim().split(/\s+/)[0]);
      if (!textPart || Number.isNaN(start)) continue;
      // Auto-captions repeat the previous line; skip exact repeats.
      if (lines.at(-1)?.en === textPart) {
        lines.at(-1)!.end = end;
        continue;
      }
      lines.push({ start, end: Number.isNaN(end) ? start + 3 : end, en: textPart });
    }
    return lines;
  }

  // "0:05" on its own line or at the start of a line, followed by text.
  const rows = src.split("\n").map((r) => r.trim()).filter(Boolean);
  let pending: number | null = null;
  for (const row of rows) {
    const m = row.match(/^((?:\d+:)?\d{1,2}:\d{2})\s*(.*)$/);
    if (m) {
      pending = toSeconds(m[1]);
      const rest = stripSpokenTime(m[2], pending);
      if (rest) {
        lines.push({ start: pending, end: pending + 3, en: decode(rest) });
        pending = null;
      }
    } else if (pending !== null) {
      lines.push({ start: pending, end: pending + 3, en: decode(row) });
      pending = null;
    }
  }
  for (let i = 0; i < lines.length - 1; i++) lines[i].end = Math.max(lines[i].start + 0.5, lines[i + 1].start);
  return lines;
}

const SPOKEN_UNIT: Record<string, number> = { hour: 3600, hours: 3600, giờ: 3600, minute: 60, minutes: 60, phút: 60, second: 1, seconds: 1, giây: 1 };
const SPOKEN_TIME = /^(?:\d+\s*(?:hours?|minutes?|seconds?|giờ|phút|giây)(?:,\s*|\s+(?=\d))?)+/i;

/**
 * Copying YouTube's transcript panel also copies the label read out to screen readers, glued
 * to the time stamp: "5:56" + "5 minutes, 56 seconds" + "In other words…". Drops that label,
 * but only when it says the same time as the stamp, so a line that really starts with
 * "5 minutes" stays intact.
 */
export function stripSpokenTime(text: string, seconds: number): string {
  const m = text.match(SPOKEN_TIME);
  if (!m) return text;
  let total = 0;
  for (const [, n, unit] of m[0].matchAll(/(\d+)\s*([a-zà-ỹ]+)/gi)) total += Number(n) * (SPOKEN_UNIT[unit.toLowerCase()] ?? NaN);
  return total === seconds ? text.slice(m[0].length).trim() : text;
}

/** Places of the lines with a number of words that suits an exercise: not too short, not too long. */
export function sayableLines(lines: SubtitleLine[], min: number, max: number): number[] {
  return lines.flatMap((l, i) => {
    const n = l.en.split(/\s+/).filter((w) => /[A-Za-z]/.test(w)).length;
    return n >= min && n <= max ? [i] : [];
  });
}

export type Token = { text: string; word: boolean };

export function tokenize(sentence: string): Token[] {
  return sentence
    .split(/([A-Za-z]+(?:['’][A-Za-z]+)*)/)
    .filter(Boolean)
    .map((text) => ({ text, word: /^[A-Za-z]/.test(text) }));
}

export function normalizeWord(w: string) {
  return w.toLowerCase().replace(/’/g, "'").replace(/[^a-z']/g, "");
}

export type DiffWord = { word: string; correct: boolean; typed?: string };

/** Word-level comparison for dictation, aligned with a small LCS so one missed word doesn't fail the rest. */
export function diffDictation(expected: string, typed: string): { words: DiffWord[]; correct: number; total: number } {
  const exp = expected.split(/\s+/).filter((w) => normalizeWord(w));
  const got = typed.split(/\s+/).map(normalizeWord).filter(Boolean);
  const e = exp.map(normalizeWord);
  const dp = Array.from({ length: e.length + 1 }, () => new Array<number>(got.length + 1).fill(0));
  for (let i = e.length - 1; i >= 0; i--)
    for (let j = got.length - 1; j >= 0; j--)
      dp[i][j] = e[i] === got[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const matched = new Set<number>();
  for (let i = 0, j = 0; i < e.length && j < got.length; ) {
    if (e[i] === got[j]) {
      matched.add(i);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  const words = exp.map((word, i) => ({ word, correct: matched.has(i) }));
  return { words, correct: matched.size, total: exp.length };
}

export function activeLineIndex(lines: SubtitleLine[], t: number) {
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].start <= t + 0.05) idx = i;
    else break;
  }
  return idx;
}

export function youtubeIdFromUrl(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.hostname === "youtu.be") return u.pathname.slice(1, 12) || null;
    if (u.hostname.endsWith("youtube.com")) {
      if (u.searchParams.get("v")) return u.searchParams.get("v")!.slice(0, 11);
      const m = u.pathname.match(/\/(?:embed|shorts|live)\/([\w-]{11})/);
      return m?.[1] ?? null;
    }
  } catch {}
  return null;
}
