/**
 * The placement test: three multiple-choice parts (vocabulary, grammar, listening) that adapt to
 * the learner, plus an optional speaking part judged by the AI.
 *
 * Each part is a staircase: it starts at A2, goes one level up after a right answer and one
 * down after a wrong one. A part's result is the highest level the learner got right more often
 * than wrong.
 */

export const CEFR = ["A1", "A2", "B1", "B2", "C1"] as const;
export type Cefr = (typeof CEFR)[number];

export const SKILLS = ["vocab", "grammar", "listening"] as const;
export type Skill = (typeof SKILLS)[number];

export const SKILL_LABEL: Record<Skill | "speaking", string> = {
  vocab: "Từ vựng",
  grammar: "Ngữ pháp",
  listening: "Nghe",
  speaking: "Nói",
};

/** Questions per part. Three parts of six take about five minutes. */
export const PER_SKILL = 6;
const START = 1;

export type Question = {
  id: string;
  skill: Skill;
  level: Cefr;
  /** What the learner reads: a sentence (vocabulary, grammar) or the question (listening). */
  prompt: string;
  /** Listening only: the English the browser reads aloud. */
  audio?: string;
  /** Vocabulary only: the word being asked about. */
  word?: string;
  /** The right answer always comes first here; the screen shuffles them. */
  options: [string, string, string, string];
};

/** One answered question. A skipped question ("Mình không biết") has choice null. */
export type Answer = { id: string; choice: string | null };

export type SkillRecord = { level: Cefr; right: boolean };

export const cefrIndex = (c: Cefr) => CEFR.indexOf(c);

export function isRight(q: Question, choice: string | null) {
  return choice !== null && choice === q.options[0];
}

/** The staircase: one level up after a right answer, one down after a wrong one. */
export function nextLevel(level: Cefr, right: boolean): Cefr {
  const i = cefrIndex(level) + (right ? 1 : -1);
  return CEFR[Math.max(0, Math.min(CEFR.length - 1, i))];
}

export const startLevel = (): Cefr => CEFR[START];

/** An unused question of the part at `level`, or at the nearest level that still has one (lower first). */
export function pickQuestion(bank: readonly Question[], skill: Skill, level: Cefr, used: ReadonlySet<string>): Question | null {
  const at = cefrIndex(level);
  for (let d = 0; d < CEFR.length; d++) {
    for (const i of d === 0 ? [at] : [at - d, at + d]) {
      if (i < 0 || i >= CEFR.length) continue;
      const q = bank.find((x) => x.skill === skill && x.level === CEFR[i] && !used.has(x.id));
      if (q) return q;
    }
  }
  return null;
}

/**
 * A part's level: the highest level answered right more often than wrong. If there is none, one
 * below the highest level answered right at all; if nothing was right, A1.
 */
export function skillLevel(records: readonly SkillRecord[]): Cefr {
  const net = CEFR.map((c) => records.filter((r) => r.level === c).reduce((n, r) => n + (r.right ? 1 : -1), 0));
  for (let i = CEFR.length - 1; i >= 0; i--) if (net[i] > 0) return CEFR[i];
  for (let i = CEFR.length - 1; i >= 0; i--) if (records.some((r) => r.level === CEFR[i] && r.right)) return CEFR[Math.max(0, i - 1)];
  return "A1";
}

/** The overall level: the mean of the parts, rounded down so the plan doesn't start too hard. */
export function overallLevel(levels: readonly Cefr[]): Cefr {
  if (!levels.length) return "A1";
  const mean = levels.reduce((s, c) => s + cefrIndex(c), 0) / levels.length;
  return CEFR[Math.floor(mean + 1e-9)];
}

/** The app's three content levels. */
export function appLevel(c: Cefr): "Beginner" | "Intermediate" | "Advanced" {
  const i = cefrIndex(c);
  return i <= 1 ? "Beginner" : i <= 3 ? "Intermediate" : "Advanced";
}

export type Scored = {
  levels: Record<Skill, Cefr>;
  records: Record<Skill, SkillRecord[]>;
};

/**
 * Scores a finished test from the answers alone (the server does this again rather than trusting
 * the screen). Unknown ids, repeats and answers past a part's length are ignored.
 */
export function scoreAnswers(bank: readonly Question[], answers: readonly Answer[]): Scored {
  const byId = new Map(bank.map((q) => [q.id, q]));
  const seen = new Set<string>();
  const records: Record<Skill, SkillRecord[]> = { vocab: [], grammar: [], listening: [] };
  for (const a of answers) {
    const q = byId.get(a.id);
    if (!q || seen.has(a.id) || records[q.skill].length >= PER_SKILL) continue;
    seen.add(a.id);
    records[q.skill].push({ level: q.level, right: isRight(q, a.choice) });
  }
  return {
    records,
    levels: { vocab: skillLevel(records.vocab), grammar: skillLevel(records.grammar), listening: skillLevel(records.listening) },
  };
}

/** The same order every time for a question, but not with the answer always first. */
export function shuffledOptions(q: Question): string[] {
  let h = 0;
  for (const ch of q.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const out = [...q.options];
  for (let i = out.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** What the learner talks about in the speaking part, matched to their level so far. */
export function speakingPrompt(level: Cefr): { en: string; vi: string } {
  const i = cefrIndex(level);
  if (i <= 1) return { en: "Please introduce yourself. What is your name, where do you live, and what do you do every day?", vi: "Giới thiệu bản thân: tên, nơi sống và việc bạn làm mỗi ngày." };
  if (i <= 2) return { en: "Tell me about a trip or a weekend you really enjoyed. What did you do, and why did you like it?", vi: "Kể về một chuyến đi hoặc một ngày cuối tuần bạn thích: bạn đã làm gì, vì sao thích." };
  return { en: "Some people say working from home is better than working in an office. Do you agree? Give your reasons and an example.", vi: "Làm việc ở nhà có tốt hơn ở văn phòng không? Nêu ý kiến, lý do và một ví dụ." };
}

/** A saved result, as the screens use it. */
export type PlacementResult = {
  id: string;
  vocab: Cefr;
  grammar: Cefr;
  listening: Cefr;
  speaking: Cefr | null;
  overall: Cefr;
  comment: string | null;
  created_at: string;
};
