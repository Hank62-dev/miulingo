import "server-only";
import { generateJson } from "@/shared/ai/gemini";
import type { createClient } from "@/shared/supabase/server";
import { GAME_MODES } from "@/features/vocab/lib/vocab";
import { levelProgress } from "@/features/progress/lib/level";
import type { WeekItem } from "./schedule";
import { FOCUS, GAP_KINDS, type GapItem, type PlanAnalysis, type PlanPrefs } from "./tasks";
import { appLevel, type PlacementResult } from "./placement";

/**
 * Plans and reviews race: the strong model gets 12s alone, then another joins every 12s, or at once when one
 * fails. The last of 4 starts by 36s and gets 45s, so this always ends inside the page's maxDuration (120s).
 */
const RACE = { hedgeAfterMs: 12_000, maxAttempts: 4, timeoutMs: 45_000 } as const;

type Db = Awaited<ReturnType<typeof createClient>>;

/** One piece of content the AI may put in a plan. `key` is what it answers with. */
export type CatalogEntry = {
  key: string;
  kind: WeekItem["kind"];
  ref: string;
  title: string;
  level: string;
  topic: string;
  minutes: number;
  done?: boolean;
};

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(n)));

/** Everything the learner can open: decks, lessons, videos and speaking scenarios. */
export async function loadCatalog(supabase: Db, userId: string): Promise<CatalogEntry[]> {
  const [decks, lessons, videos, scenarios, watched, sessions] = await Promise.all([
    supabase.from("decks").select("slug, title, level, topic, vocabularies(count)").eq("is_public", true).not("slug", "is", null).order("position"),
    supabase.from("lessons").select("slug, title, level, topic, body").eq("is_public", true).order("position"),
    supabase.from("videos").select("id, slug, title, level, category, source, duration_seconds, subtitles").eq("is_public", true).not("slug", "is", null),
    supabase.from("scenarios").select("id, title, level").eq("is_public", true).order("position"),
    supabase.from("video_progress").select("video_id, completed_at").eq("user_id", userId),
    supabase.from("ai_sessions").select("scenario_id").eq("user_id", userId),
  ]);
  const doneVideos = new Set((watched.data ?? []).filter((w) => w.completed_at).map((w) => w.video_id));
  const spoken = new Set((sessions.data ?? []).map((s) => s.scenario_id));
  const out: CatalogEntry[] = [];
  for (const d of decks.data ?? []) {
    const words = (d.vocabularies as unknown as { count: number }[])?.[0]?.count ?? 10;
    out.push({ key: `deck:${d.slug}`, kind: "deck", ref: d.slug!, title: d.title, level: d.level, topic: d.topic, minutes: clamp(words * 0.6, 5, 15) });
  }
  for (const l of lessons.data ?? []) {
    const words = l.body.split(/\s+/).length;
    out.push({ key: `lesson:${l.slug}`, kind: "lesson", ref: l.slug, title: l.title, level: l.level, topic: l.topic, minutes: clamp(words / 120 + 3, 5, 15) });
  }
  for (const v of videos.data ?? []) {
    const lines = Array.isArray(v.subtitles) ? v.subtitles.length : 30;
    const minutes = v.duration_seconds ? v.duration_seconds / 60 * 1.6 : lines * 0.25;
    out.push({
      key: `video:${v.slug}`,
      kind: "video",
      ref: v.slug!,
      title: v.title,
      level: v.level ?? "Intermediate",
      topic: `${v.source === "youtube" ? "YouTube" : "Hội thoại"}${v.category ? ` · ${v.category}` : ""}`,
      minutes: clamp(minutes, 5, 20),
      done: doneVideos.has(v.id),
    });
  }
  for (const s of scenarios.data ?? []) {
    out.push({ key: `speak:${s.id}`, kind: "speak", ref: s.id, title: s.title, level: s.level, topic: "Luyện nói", minutes: 8, done: spoken.has(s.id) });
  }
  return out;
}

export type Snapshot = {
  wordsLearning: number;
  wordsMastered: number;
  weakWords: number;
  dueNow: number;
  speakSessions: number;
  speakAvg: number | null;
  videosDone: number;
  streakDays: number;
  level: number;
  mistakes: string[];
};

/** What the learner has done so far, in numbers the AI can read. */
export async function loadSnapshot(supabase: Db, userId: string): Promise<Snapshot> {
  const now = new Date().toISOString();
  const [progress, weak, due, sessions, videos, profile, mistakes] = await Promise.all([
    supabase.from("user_vocab_progress").select("status").eq("user_id", userId),
    supabase.from("user_vocab_progress").select("id", { count: "exact", head: true }).eq("user_id", userId).gt("lapses", 0).lt("recent_correct", 3),
    supabase.from("user_vocab_progress").select("id", { count: "exact", head: true }).eq("user_id", userId).lte("next_review_at", now),
    supabase.from("ai_sessions").select("overall_score").eq("user_id", userId).order("created_at", { ascending: false }).limit(15),
    supabase.from("video_progress").select("video_id", { count: "exact", head: true }).eq("user_id", userId).not("completed_at", "is", null),
    supabase.from("profiles").select("streak_days, xp").eq("id", userId).maybeSingle(),
    supabase.from("speaking_mistakes").select("wrong, right_text").eq("user_id", userId).eq("mastered", false).order("created_at", { ascending: false }).limit(8),
  ]);
  const rows = progress.data ?? [];
  const scores = (sessions.data ?? []).map((s) => s.overall_score).filter((n): n is number => typeof n === "number");
  return {
    wordsLearning: rows.filter((r) => r.status !== "mastered").length,
    wordsMastered: rows.filter((r) => r.status === "mastered").length,
    weakWords: weak.count ?? 0,
    dueNow: due.count ?? 0,
    speakSessions: (sessions.data ?? []).length,
    speakAvg: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    videosDone: videos.count ?? 0,
    streakDays: profile.data?.streak_days ?? 0,
    level: levelProgress(profile.data?.xp ?? 0).level,
    mistakes: (mistakes.data ?? []).map((m) => `${m.wrong} → ${m.right_text}`),
  };
}

const MODE_IDS = GAME_MODES.map((m) => m.id);
const LEVEL_VI: Record<string, string> = {
  unknown: "chưa rõ (hãy tự đoán từ số liệu)",
  placement: "theo bài kiểm tra đầu vào",
  Beginner: "Cơ bản",
  Intermediate: "Trung cấp",
  Advanced: "Nâng cao",
};

type AiPlan = {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  start_level: string;
  gaps: { text: string; kind: string; topic: string; level: string }[];
  weeks: { theme: string; goal: string; items: { key: string; mode?: string; note?: string }[] }[];
};

/**
 * Asks the AI to read the learner and pick, week by week, which real content to study and in
 * what order. Days are filled in by `scheduleWeek`, not by the AI.
 */
export async function draftPlan(input: {
  goal: string;
  prefs: PlanPrefs;
  catalog: CatalogEntry[];
  snapshot: Snapshot;
  /** Minutes per week left for new items once reviews are counted. */
  weekBudget: number;
  /** The latest placement test, when the learner chose to go by it. */
  placement?: PlacementResult | null;
}): Promise<{ analysis: PlanAnalysis; weeks: WeekItem[][] }> {
  const p = input.placement;
  const { goal, prefs, catalog, snapshot: s } = input;
  const focus = prefs.focus.map((f) => FOCUS.find((x) => x.id === f)?.label).filter(Boolean).join(", ") || "cân bằng mọi kỹ năng";
  const list = catalog
    .map((c) => `${c.key} | ${c.title} | ${c.level} | ${c.topic} | ${c.minutes}'${c.done ? " | đã học" : ""}`)
    .join("\n");

  const r = await generateJson<AiPlan>({
    // Bigger job: stronger models first.
    tier: "smart",
    system: `You are Miu, a warm English coach for ONE Vietnamese learner. You build a study plan from the content that exists in the app, never anything else.
Content kinds: deck = vocabulary deck (practised with a game mode), lesson = grammar/usage article, video = listening with subtitles, speak = voice role-play with an AI.
Deck game modes: flashcard (learn new words first), speed-match, audio-sniper (listening), cloze (spelling in context), dictation (listen and type). A new deck should start with flashcard; later weeks may revisit the same deck with another mode.

Write in Vietnamese, friendly and concrete, addressing the learner as "bạn":
- "summary": 2–3 sentences: what the goal needs and how the plan gets there.
- "strengths", "weaknesses": up to 3 short points each, based on the numbers (if the learner is new, say what to watch for instead).
- "start_level": Beginner, Intermediate or Advanced: where the plan starts.
- "gaps": up to 3 things the goal needs that the catalogue lacks (empty if none). For each: "text" (Vietnamese, one short line shown to the learner), "kind" (what would fill it: deck = vocabulary deck, lesson = grammar/usage article, speak = speaking role-play, dialogue = listening dialogue), "topic" (English brief, max 20 words, of exactly what to write) and "level".
- "weeks": exactly ${prefs.weeks} weeks. Each has "theme" (2–6 words), "goal" (one sentence: what the learner can do by the end of the week) and "items": content keys from the catalogue in the order to study them, with "mode" for decks and an optional "note" (max 12 words, Vietnamese) saying why or what to pay attention to.
Rules for items:
- Use only keys from the catalogue, copied exactly.
- Each week's items must add up to about ${input.weekBudget} minutes (the minutes are in the catalogue); do not exceed it by more than 15%.
- Follow the focus areas, start at start_level and get harder week by week; prefer content not marked "đã học".
- Mix kinds within a week so days are varied; finish a week with a speak item when the catalogue has one that fits.`,
    contents: `Goal: ${goal}
Time: ${prefs.minutes} minutes a day, ${prefs.weekdays.length} days a week, ${prefs.weeks} weeks.
Focus: ${focus}. Self-assessed level: ${LEVEL_VI[prefs.level]}.
${p ? `Placement test (${p.created_at.slice(0, 10)}, CEFR): vocabulary ${p.vocab}, grammar ${p.grammar}, listening ${p.listening}${p.speaking ? `, speaking ${p.speaking}` : ""}; overall ${p.overall}. Trust this over the numbers below: start_level should be ${appLevel(p.overall)}, and give the weakest skills more practice.` : ""}
Learner so far: ${s.wordsLearning} words learning, ${s.wordsMastered} mastered, ${s.weakWords} weak words, ${s.dueNow} due for review; ${s.speakSessions} speaking sessions${s.speakAvg !== null ? `, average score ${s.speakAvg}/100` : ""}; ${s.videosDone} videos finished; streak ${s.streakDays} days; app level ${s.level}.
${s.mistakes.length ? `Recent speaking mistakes: ${s.mistakes.join("; ")}` : ""}

Catalogue (key | title | level | topic | minutes):
${list}`,
    schema: {
      type: "object",
      properties: {
        summary: { type: "string" },
        strengths: { type: "array", items: { type: "string" } },
        weaknesses: { type: "array", items: { type: "string" } },
        start_level: { type: "string", enum: ["Beginner", "Intermediate", "Advanced"] },
        gaps: {
          type: "array",
          items: {
            type: "object",
            properties: {
              text: { type: "string" },
              kind: { type: "string", enum: [...GAP_KINDS] },
              topic: { type: "string" },
              level: { type: "string", enum: ["Beginner", "Intermediate", "Advanced"] },
            },
            required: ["text", "kind", "topic", "level"],
          },
        },
        weeks: {
          type: "array",
          items: {
            type: "object",
            properties: {
              theme: { type: "string" },
              goal: { type: "string" },
              items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    key: { type: "string", enum: catalog.map((c) => c.key) },
                    mode: { type: "string", enum: MODE_IDS },
                    note: { type: "string" },
                  },
                  required: ["key"],
                },
              },
            },
            required: ["theme", "goal", "items"],
          },
        },
      },
      required: ["summary", "strengths", "weaknesses", "start_level", "gaps", "weeks"],
    },
    temperature: 0.6,
    ...RACE,
  });

  const byKey = new Map(catalog.map((c) => [c.key, c]));
  const cut = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
  const list3 = (v: unknown) => (Array.isArray(v) ? v.map((x) => cut(x, 200)).filter(Boolean).slice(0, 3) : []);
  const aiWeeks = Array.isArray(r.weeks) ? r.weeks.slice(0, prefs.weeks) : [];

  const weeks: WeekItem[][] = [];
  const themes: PlanAnalysis["weeks"] = [];
  for (let w = 0; w < prefs.weeks; w++) {
    const wk = aiWeeks[w];
    themes.push({ theme: cut(wk?.theme, 60) || `Tuần ${w + 1}`, goal: cut(wk?.goal, 200) });
    weeks.push(toItems(wk?.items ?? [], byKey));
  }

  const levels = ["Beginner", "Intermediate", "Advanced"];
  const gapItems: GapItem[] = (Array.isArray(r.gaps) ? r.gaps : []).flatMap((g) => {
    const text = cut(g?.text, 200);
    const topic = cut(g?.topic, 200);
    if (!text || !topic || !GAP_KINDS.includes(g.kind as never)) return [];
    return [{ text, topic, kind: g.kind as GapItem["kind"], level: (levels.includes(g.level) ? g.level : "Beginner") as GapItem["level"] }];
  }).slice(0, 3);

  return {
    analysis: {
      summary: cut(r.summary, 600),
      strengths: list3(r.strengths),
      weaknesses: list3(r.weaknesses),
      startLevel: p ? appLevel(p.overall) : levels.includes(r.start_level) ? r.start_level : "Beginner",
      gaps: gapItems.map((g) => g.text),
      gapItems,
      ...(p ? { placement: { overall: p.overall, vocab: p.vocab, grammar: p.grammar, listening: p.listening, speaking: p.speaking, at: p.created_at } } : {}),
      weeks: themes,
    },
    weeks,
  };
}

export type WeekStats = {
  week: number;
  done: number;
  total: number;
  /** "Từ vựng 3/4", "Nghe 1/2"… */
  byKind: string[];
  missed: string[];
  speakSessions: number;
  speakAvg: number | null;
  xp: number;
};

type AiReview = {
  summary: string;
  wins: string[];
  focus: string[];
  next_theme?: string;
  next_goal?: string;
  items?: { key: string; mode?: string; note?: string }[];
};

/**
 * Miu looks back on a finished week from what really happened, and (when a week follows)
 * re-plans it: easier or harder, more of what went badly, using only catalogue content.
 */
export async function reviewWeek(input: {
  goal: string;
  prefs: PlanPrefs;
  stats: WeekStats;
  snapshot: Snapshot;
  catalog: CatalogEntry[];
  /** Next week's planned theme and items, or null after the last week. */
  next: { week: number; theme: string; goal: string; planned: string[]; budget: number } | null;
  /** Catalogue keys already used in the plan, to avoid repeats. */
  used: string[];
}): Promise<{ summary: string; wins: string[]; focus: string[]; next: { theme: string; goal: string; items: WeekItem[] } | null }> {
  const { stats: w, snapshot: s, next } = input;
  const list = input.catalog
    .map((c) => `${c.key} | ${c.title} | ${c.level} | ${c.topic} | ${c.minutes}'${c.done ? " | đã học" : ""}`)
    .join("\n");

  const itemsSchema = {
    type: "array",
    items: {
      type: "object",
      properties: {
        key: { type: "string", enum: input.catalog.map((c) => c.key) },
        mode: { type: "string", enum: MODE_IDS },
        note: { type: "string" },
      },
      required: ["key"],
    },
  };

  const r = await generateJson<AiReview>({
    // Bigger job: stronger models first.
    tier: "smart",
    system: `You are Miu, a warm English coach for ONE Vietnamese learner following a study plan. Look back on the week that just ended, using only the numbers given, and write in Vietnamese addressing the learner as "bạn":
- "summary": 2–3 sentences: how the week went, honestly but kindly (if they did little, say so gently and suggest a realistic fix).
- "wins": up to 3 concrete things that went well (empty if nothing did).
- "focus": up to 3 concrete things to work on next.
${
  next
    ? `Then re-plan week ${next.week}: "next_theme" (2–6 words), "next_goal" (one sentence) and "items": catalogue keys in study order, with "mode" for decks and an optional short Vietnamese "note".
Rules: only catalogue keys; about ${next.budget} minutes in total (within 15%); if the learner finished under half the week, make next week lighter and repeat what was missed; if they did well and speaking scores are high, step up the level; give more practice to what "focus" names; prefer content not used yet.`
    : "This was the last week: make the summary a short wrap-up of the whole plan and suggest what to do next."
}`,
    contents: `Goal: ${input.goal}
Plan: ${input.prefs.minutes} minutes a day, ${input.prefs.weekdays.length} days a week, ${input.prefs.weeks} weeks.
Week ${w.week}: ${w.done}/${w.total} tasks done (${w.byKind.join(", ")}). ${w.missed.length ? `Not done: ${w.missed.join("; ")}.` : ""}
XP this week: ${w.xp}. Speaking this week: ${w.speakSessions} sessions${w.speakAvg !== null ? `, average ${w.speakAvg}/100` : ""}.
Overall: ${s.wordsLearning} words learning, ${s.wordsMastered} mastered, ${s.weakWords} weak words; streak ${s.streakDays} days.
${s.mistakes.length ? `Recent speaking mistakes: ${s.mistakes.join("; ")}` : ""}
${
  next
    ? `Week ${next.week} as first planned — ${next.theme}: ${next.goal}. Items: ${next.planned.join(", ") || "none"}.
Already used in the plan: ${input.used.join(", ")}

Catalogue (key | title | level | topic | minutes):
${list}`
    : ""
}`,
    schema: {
      type: "object",
      properties: {
        summary: { type: "string" },
        wins: { type: "array", items: { type: "string" } },
        focus: { type: "array", items: { type: "string" } },
        ...(next ? { next_theme: { type: "string" }, next_goal: { type: "string" }, items: itemsSchema } : {}),
      },
      required: next ? ["summary", "wins", "focus", "next_theme", "next_goal", "items"] : ["summary", "wins", "focus"],
    },
    temperature: 0.6,
    ...RACE,
  });

  const cut = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
  const list3 = (v: unknown) => (Array.isArray(v) ? v.map((x) => cut(x, 200)).filter(Boolean).slice(0, 3) : []);
  const byKey = new Map(input.catalog.map((c) => [c.key, c]));
  return {
    summary: cut(r.summary, 600),
    wins: list3(r.wins),
    focus: list3(r.focus),
    next: next
      ? {
          theme: cut(r.next_theme, 60) || next.theme,
          goal: cut(r.next_goal, 200) || next.goal,
          items: toItems(r.items ?? [], byKey),
        }
      : null,
  };
}

/** The AI's picks as week items, dropping anything not in the catalogue. */
function toItems(picked: { key: string; mode?: string; note?: string }[], byKey: Map<string, CatalogEntry>): WeekItem[] {
  return picked.flatMap((it) => {
    const c = byKey.get(it.key);
    if (!c) return [];
    const mode = c.kind === "deck" ? (MODE_IDS.includes(it.mode as never) ? it.mode! : "flashcard") : null;
    const modeLabel = mode ? GAME_MODES.find((m) => m.id === mode)?.title : null;
    const note = String(it.note ?? "").trim().slice(0, 200);
    return [{ kind: c.kind, ref: c.ref, mode, title: modeLabel ? `${c.title} · ${modeLabel}` : c.title, note: note || null, minutes: c.minutes }];
  });
}
