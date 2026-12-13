/** Lowercases, trims and collapses spaces, so "  Ice  cream " matches "ice cream". */
export function normalizeSpelling(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

export type LetterMark = { ch: string; ok: boolean };

/**
 * Lines the learner's attempt up with the right word (edit distance) and marks
 * each letter of the right word: ok when the learner typed it in that place.
 * "recieve" against "receive" marks the swapped i/e, not everything after them.
 */
export function compareSpelling(attempt: string, target: string): LetterMark[] {
  const a = normalizeSpelling(attempt);
  const t = normalizeSpelling(target);
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: t.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= t.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === t[j - 1] ? 0 : 1));

  const marks: LetterMark[] = t.split("").map((ch) => ({ ch, ok: false }));
  let i = a.length;
  let j = t.length;
  while (i > 0 && j > 0) {
    if (a[i - 1] === t[j - 1] && d[i][j] === d[i - 1][j - 1]) {
      marks[j - 1].ok = true;
      i--;
      j--;
    } else if (d[i][j] === d[i - 1][j - 1] + 1) {
      i--;
      j--;
    } else if (d[i][j] === d[i - 1][j] + 1) i--;
    else j--;
  }
  return marks;
}
