import { GAME_MODES, type GameMode } from "@/features/vocab/lib/vocab";

/** What a day's task can be. Each points at a page the learner can open. */
export const TASK_KINDS = ["review", "weak", "deck", "lesson", "video", "speak"] as const;
export type TaskKind = (typeof TASK_KINDS)[number];

/** Short Vietnamese name of each kind, for summaries. */
export const KIND_LABEL: Record<TaskKind, string> = {
  review: "Ôn tập",
  weak: "Từ yếu",
  deck: "Từ vựng",
  lesson: "Bài giảng",
  video: "Nghe",
  speak: "Nói",
};

export const PLAN_WEEKS = [2, 4, 8] as const;
export const PLAN_MINUTES = [10, 20, 30, 45] as const;
export const FOCUS = [
  { id: "listening", label: "Nghe" },
  { id: "speaking", label: "Nói" },
  { id: "vocabulary", label: "Từ vựng" },
  { id: "grammar", label: "Ngữ pháp" },
] as const;
export type Focus = (typeof FOCUS)[number]["id"];

/** Monday first, as in Vietnam. `day` matches Date.getUTCDay(). */
export const WEEKDAYS = [
  { day: 1, short: "T2" },
  { day: 2, short: "T3" },
  { day: 3, short: "T4" },
  { day: 4, short: "T5" },
  { day: 5, short: "T6" },
  { day: 6, short: "T7" },
  { day: 0, short: "CN" },
] as const;

export type PlanPrefs = {
  minutes: number;
  weekdays: number[];
  weeks: number;
  focus: Focus[];
  /** "placement": go by the latest placement test. */
  level: "unknown" | "placement" | "Beginner" | "Intermediate" | "Advanced";
};

/** Content the plan needs that the app lacks, in a form Miu can write a draft from. */
export const GAP_KINDS = ["deck", "lesson", "speak", "dialogue"] as const;
export type GapKind = (typeof GAP_KINDS)[number];
export type GapItem = {
  /** What is missing, in Vietnamese, as shown to the learner. */
  text: string;
  kind: GapKind;
  /** What to write about, in English, as a brief for the AI. */
  topic: string;
  level: "Beginner" | "Intermediate" | "Advanced";
};

export const GAP_KIND_LABEL: Record<GapKind, string> = { deck: "Bộ từ", lesson: "Bài giảng", speak: "Tình huống nói", dialogue: "Hội thoại nghe" };

export type PlanAnalysis = {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  startLevel: string;
  weeks: { theme: string; goal: string }[];
  /** Things the goal needs that the app doesn't have yet. */
  gaps: string[];
  /** The same gaps with what to write for each (plans made before round 3 have none). */
  gapItems?: GapItem[];
  /** The placement result the plan was built on. */
  placement?: { overall: string; vocab: string; grammar: string; listening: string; speaking: string | null; at: string };
  /** Miu's look back at each finished week, keyed by week number. */
  reviews?: Record<string, WeekReview>;
};

export type WeekReview = {
  summary: string;
  wins: string[];
  focus: string[];
  done: number;
  total: number;
  /** The next week was re-planned from this review. */
  adjusted: boolean;
  at: string;
};

export type PlanTask = {
  id: string;
  day: string;
  week: number;
  position: number;
  kind: TaskKind;
  ref: string | null;
  mode: string | null;
  title: string;
  note: string | null;
  minutes: number;
  done_at: string | null;
  moved_from?: string | null;
};

const MODE_IDS = new Set<string>(GAME_MODES.map((m) => m.id));
export const isGameMode = (m: string | null | undefined): m is GameMode => Boolean(m && MODE_IDS.has(m));

/** Where a task takes the learner. */
export function taskHref(t: Pick<PlanTask, "kind" | "ref" | "mode">): string {
  const mode = isGameMode(t.mode) ? t.mode : "flashcard";
  switch (t.kind) {
    case "review":
      return "/learn/review";
    case "weak":
      return `/learn/tu-yeu/${mode}`;
    case "deck":
      return `/learn/${t.ref}/${mode}`;
    case "lesson":
      return `/learn/lessons/${t.ref}`;
    case "video":
      return `/watch/${t.ref}`;
    case "speak":
      return `/speak/${t.ref}`;
  }
}

/** "2026-12-14" plus n days, in plain calendar terms (no time zones involved). */
export function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const weekdayOf = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

/**
 * The study days of a plan, grouped by week. Week 1 starts on `start`; each week is 7 calendar
 * days and keeps only the chosen weekdays. Weeks with no study day (impossible unless no weekday
 * is chosen) come back empty.
 */
export function studyDays(start: string, weeks: number, weekdays: number[]): string[][] {
  const pick = new Set(weekdays);
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => addDays(start, w * 7 + i)).filter((d) => pick.has(weekdayOf(d))),
  );
}

/** Vietnamese short date: "T3, 15/12". */
export function shortDate(iso: string) {
  const [, m, d] = iso.split("-");
  const wd = WEEKDAYS.find((w) => w.day === weekdayOf(iso))?.short ?? "";
  return `${wd}, ${Number(d)}/${Number(m)}`;
}

/** Which kinds count when the learner finishes an activity on `refId`. */
export function kindsForActivity(activity: string, refId: string | undefined): { kind: TaskKind; ref: string | null }[] {
  if (!refId) return [];
  if (refId === "review") return [{ kind: "review", ref: null }];
  if (refId === "tu-yeu") return [{ kind: "weak", ref: null }];
  if (activity === "lesson") return [{ kind: "lesson", ref: refId }];
  if (activity === "ai_session") return [{ kind: "speak", ref: refId }];
  if (activity === "video_watch" || activity === "shadowing") return [{ kind: "video", ref: refId }];
  // Dictation is both a vocabulary game and the video exercise: the ref tells them apart.
  if (activity === "dictation") return [{ kind: "deck", ref: refId }, { kind: "video", ref: refId }];
  return [{ kind: "deck", ref: refId }];
}

/** Guesses what kind of content a plain-text gap asks for (plans made before gaps were structured). */
export function guessGapKind(text: string): GapKind {
  const t = text.toLowerCase();
  if (/từ vựng|bộ từ|vocab/.test(t)) return "deck";
  if (/luyện nói|phỏng vấn|nói chuyện|speaking|tình huống/.test(t)) return "speak";
  if (/hội thoại|nghe|listening|dialogue/.test(t)) return "dialogue";
  return "lesson";
}

/** The plan's gaps as draftable items: the structured ones, or ones inferred from the old plain text. */
export function gapItemsOf(analysis: Pick<PlanAnalysis, "gaps" | "gapItems">, level: PlanPrefs["level"]): GapItem[] {
  if (analysis.gapItems?.length) return analysis.gapItems;
  const lv = level === "Beginner" || level === "Advanced" ? level : "Intermediate";
  return analysis.gaps.map((text) => ({ text, kind: guessGapKind(text), topic: text, level: lv }));
}
