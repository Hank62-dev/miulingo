import "server-only";
import { cache } from "react";
import { weekOf } from "@/features/plan/lib/rollover";
import type { PlanAnalysis, PlanPrefs } from "@/features/plan/lib/tasks";
import { todayVN } from "@/features/profile/lib/user-stats";
import { createClient, getProfile, getUser } from "@/shared/supabase/server";
import type { Learner } from "./learner";
import { addNotes, readNotes, type Note, type Remember } from "./notes";

type WithWord = { vocabularies: { word: string } | null };
type WithVideo = { videos: { title: string } | null };
const wordsOf = (rows: unknown) => ((rows ?? []) as WithWord[]).flatMap((r) => (r.vocabularies ? [r.vocabularies.word] : []));
const videosOf = (rows: unknown) => ((rows ?? []) as WithVideo[]).flatMap((r) => (r.videos ? [r.videos.title] : []));

/** The learner's notes and switch; null if they cannot be read, which callers treat as switched off. */
export async function getMemory(): Promise<{ enabled: boolean; notes: Note[] } | null> {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("learner_memory").select("enabled, notes").eq("user_id", user.id).maybeSingle();
  if (error) {
    console.error("[memory] not read", error.message);
    return null;
  }
  return { enabled: data?.enabled ?? true, notes: readNotes(data?.notes) };
}

/** What the app knows from studying. Everything is read at once, because a reply may be waiting for it. */
export async function getStudyFacts(): Promise<Omit<Learner, "notes"> | null> {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const today = todayVN();
  const words = () => supabase.from("user_vocab_progress").select("vocabularies(word)").eq("user_id", user.id);
  const [recent, weak, mistakes, plan, tasks, lessons, videos, profile] = await Promise.all([
    words().not("last_reviewed_at", "is", null).order("last_reviewed_at", { ascending: false }).limit(8),
    words().gt("lapses", 0).lt("recent_correct", 3).order("lapses", { ascending: false }).limit(6),
    supabase.from("speaking_mistakes").select("wrong, right_text, session_id").eq("user_id", user.id).eq("mastered", false).order("created_at", { ascending: false }).limit(5),
    supabase.from("learning_plans").select("id, goal, prefs, analysis, start_date").eq("user_id", user.id).eq("status", "active").maybeSingle(),
    supabase.from("plan_tasks").select("plan_id, title, done_at").eq("user_id", user.id).eq("day", today).order("position").limit(12),
    supabase.from("plan_tasks").select("title").eq("user_id", user.id).eq("kind", "lesson").not("done_at", "is", null).order("done_at", { ascending: false }).limit(3),
    supabase.from("video_progress").select("videos(title)").eq("user_id", user.id).not("completed_at", "is", null).order("completed_at", { ascending: false }).limit(2),
    getProfile(),
  ]);
  const p = plan.data;
  const weeks = p ? (p.prefs as unknown as PlanPrefs).weeks : 0;
  const week = p ? Math.max(1, Math.min(weeks, weekOf(p.start_date, today))) : 0;
  const mine = (tasks.data ?? []).filter((t) => t.plan_id === p?.id);
  const weakWords = wordsOf(weak.data);
  const wrongs = mistakes.data ?? [];
  const lastTalk = wrongs[0]?.session_id;
  return {
    today,
    plan: p && {
      goal: p.goal,
      week,
      weeks,
      theme: (p.analysis as unknown as PlanAnalysis)?.weeks?.[week - 1]?.theme ?? null,
      todo: mine.filter((t) => !t.done_at).map((t) => t.title).slice(0, 4),
      done: mine.filter((t) => t.done_at).map((t) => t.title).slice(0, 4),
    },
    words: wordsOf(recent.data).filter((w) => !weakWords.includes(w)),
    weak: weakWords,
    mistakes: wrongs.map((m) => ({ wrong: m.wrong, right: m.right_text })),
    fresh: wrongs.filter((m) => lastTalk && m.session_id === lastTalk).slice(0, 3).map((m) => ({ wrong: m.wrong, right: m.right_text })),
    finished: [...(lessons.data ?? []).map((t) => t.title), ...videosOf(videos.data)],
    streak: profile?.streak_days ?? 0,
  };
}

/** The learner as Miu may know them, or null when they switched memory off. Never throws: Miu can talk without it. */
export const getLearner = cache(async (): Promise<Learner | null> => {
  try {
    const [memory, facts] = await Promise.all([getMemory(), getStudyFacts()]);
    return memory?.enabled && facts ? { ...facts, notes: memory.notes } : null;
  } catch (e) {
    console.error("[memory] learner not loaded", e);
    return null;
  }
});

/**
 * Stores what the AI picked up and returns the new notes. The list is read again first: it may have
 * changed, or been switched off, since the AI was asked.
 */
export async function remember(found: Remember, known: Note[]): Promise<string[]> {
  if (!found.length) return [];
  try {
    const [user, memory] = await Promise.all([getUser(), getMemory()]);
    if (!user || !memory?.enabled) return [];
    // The AI counted in the list it was shown.
    const current = found.map((f) => ({ ...f, replaces: memory.notes.findIndex((n) => n.id === known[f.replaces]?.id) }));
    const { notes, added } = addNotes(memory.notes, current, "miu", Date.now(), () => crypto.randomUUID());
    if (!added.length) return [];
    const supabase = await createClient();
    const { error } = await supabase.from("learner_memory").upsert({ user_id: user.id, notes, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return added;
  } catch (e) {
    console.error("[memory] not saved", e);
    return [];
  }
}
