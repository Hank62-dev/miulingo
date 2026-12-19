/**
 * Compares what the browser heard with the line the learner repeated. Speech recognition writes
 * words its own way ("7" for "seven", "I am" for "I'm"), so both sides are put into one form first.
 * A real slip, such as a missing "s" at the end of a word, still shows.
 */

/** "name": the browser can't be trusted to spell a name, so a missed one is left out of the count. */
export type HeardWord = { word: string; state: "ok" | "miss" | "name" };
export type HeardResult = { words: HeardWord[]; correct: number; total: number };

const WHOLE: Record<string, string> = {
  "can't": "can not",
  cannot: "can not",
  "won't": "will not",
  "shan't": "shall not",
  "let's": "let us",
  "y'all": "you all",
  gonna: "going to",
  wanna: "want to",
  gotta: "got to",
  ok: "okay",
  "o.k": "okay",
  mr: "mister",
  mrs: "missus",
  dr: "doctor",
};
const ENDINGS: [RegExp, string][] = [
  [/n't$/, " not"],
  [/'re$/, " are"],
  [/'ll$/, " will"],
  [/'ve$/, " have"],
  [/'d$/, " would"],
  [/'m$/, " am"],
  [/'s$/, " is"],
];
/** Words that sound the same: hearing one for the other is not the learner's slip. */
const SAME = [
  "to too two", "there their", "your you", "hear here", "know no", "right write", "buy by bye", "see sea", "for four", "one won",
  "eight ate", "son sun", "week weak", "meet meat", "wear where", "its it", "our hour", "new knew", "through threw", "whole hole",
  "pair pear", "wait weight", "road rode", "mail male", "blue blew", "flour flower", "peace piece", "than then", "oh o",
];
const GROUP = new Map(SAME.flatMap((g) => g.split(" ").map((w) => [w, g.split(" ")[0]] as const)));
// "your/you" and "its/it" do differ by ear; only "you're" = "your" and "it's" = "its" should pass, handled below.
for (const w of ["your", "you", "its", "it"]) GROUP.delete(w);

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

export function numberWords(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : "");
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${numberWords(n % 100)}` : ""}`;
  // Years are read in pairs: 2026 is "twenty twenty six", 2000 "two thousand".
  if (n >= 1100 && n < 10_000 && n % 1000 >= 10 && n % 100 >= 10) return `${numberWords(Math.floor(n / 100))} ${numberWords(n % 100)}`;
  if (n < 1_000_000) return `${numberWords(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${numberWords(n % 1000)}` : ""}`;
  return String(n);
}

/** One written word as the plain words it is said with. */
function spoken(raw: string): string[] {
  let w = raw.toLowerCase().replace(/[’`]/g, "'").replace(/^[^a-z0-9$£€]+|[^a-z0-9%']+$/g, "").replace(/'+$/, "");
  if (!w) return [];
  if (/\d/.test(w)) {
    const money = /^[$£€]/.test(w) ? ({ $: " dollars", "£": " pounds", "€": " euros" }[w[0]] ?? "") : "";
    const percent = w.endsWith("%") ? " percent" : "";
    w = w.replace(/[$£€%]/g, "").replace(/(\d),(?=\d{3})/g, "$1").replace(/:00\b/, "").replace(/(\d)([a-z])/g, "$1 $2").replace(/\d+/g, (d) => ` ${numberWords(Number(d))} `);
    w = `${w}${money}${percent}`;
  } else if (WHOLE[w]) w = WHOLE[w];
  else for (const [end, full] of ENDINGS) if (end.test(w)) { w = w.replace(end, full); break; }
  return w.replace(/[^a-z ]+/g, " ").split(" ").filter(Boolean).map((x) => GROUP.get(x) ?? x);
}

const split = (text: string) => text.replace(/[—–]/g, " ").split(/[\s-]+/).filter((w) => /[A-Za-z0-9]/.test(w));

/** Aligns one transcript with the line and says which words were heard. */
function compareOne(expected: string[], heard: string): HeardResult {
  const tokens = expected.flatMap((word, i) => spoken(word).map((t) => ({ t, i })));
  // "you're" heard as "your", "it's" heard as "its": the same sound.
  const got = split(heard).flatMap((w) => {
    const lw = w.toLowerCase();
    if (lw === "your" && expected.some((e) => /^you['’]re\b/i.test(e)) && !expected.some((e) => /^your\b/i.test(e))) return ["you", "are"];
    if (lw === "its" && expected.some((e) => /^it['’]s\b/i.test(e))) return ["it", "is"];
    return spoken(w);
  });
  const dp = Array.from({ length: tokens.length + 1 }, () => new Array<number>(got.length + 1).fill(0));
  for (let i = tokens.length - 1; i >= 0; i--)
    for (let j = got.length - 1; j >= 0; j--) dp[i][j] = tokens[i].t === got[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const missed = new Set<number>();
  for (let i = 0, j = 0; i < tokens.length; ) {
    if (j < got.length && tokens[i].t === got[j]) {
      i++;
      j++;
    } else if (j >= got.length || dp[i + 1][j] >= dp[i][j + 1]) missed.add(tokens[i++].i);
    else j++;
  }
  const words = expected.map((word, i): HeardWord => {
    if (!missed.has(i)) return { word, state: "ok" };
    const startsSentence = i === 0 || /[.!?]["”']?$/.test(expected[i - 1]);
    return { word, state: !startsSentence && /^[A-Z][a-z]/.test(word) ? "name" : "miss" };
  });
  const counted = words.filter((w) => w.state !== "name");
  return { words, correct: counted.filter((w) => w.state === "ok").length, total: counted.length };
}

/** Compares the line with every transcript the browser offers and keeps the kindest one. */
export function compareHeard(line: string, transcripts: string[]): HeardResult {
  const expected = split(line);
  return (transcripts.length ? transcripts : [""])
    .map((t) => compareOne(expected, t))
    .reduce((best, r) => (r.correct / Math.max(1, r.total) > best.correct / Math.max(1, best.total) ? r : best));
}
