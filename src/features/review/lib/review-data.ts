import "server-only";
import { createClient } from "@/shared/supabase/server";
import { nowIso } from "@/features/profile/lib/user-stats";
import { VOCAB_COLUMNS, type ReviewCard, type Vocab } from "@/features/vocab/lib/vocab";
import { MISTAKE_COLUMNS } from "@/features/speak/lib/mistakes";
import { parseSubtitles, sayableLines } from "@/features/watch/lib/subtitles";
import { shuffle } from "@/shared/lib/utils";
import { AFTER_TALK, extraWords, interleave, mistakeLesson, type PracticeLine, type ReviewItem } from "./items";

const asCard = (v: Vocab, p?: { repetition: number; interval_days: number; ease_factor: number }): ReviewCard => ({
  ...v,
  repetition: p?.repetition ?? 0,
  intervalDays: p?.interval_days ?? 0,
  easeFactor: p?.ease_factor ?? 2.5,
});

/** What is due now, longest overdue first: learned words, words from the notebook and speaking mistakes. */
async function dueItems(userId: string, limit: number): Promise<ReviewItem[]> {
  const supabase = await createClient();
  const now = nowIso();
  const [words, notes, mistakes] = await Promise.all([
    supabase
      .from("user_vocab_progress")
      .select(`repetition, interval_days, ease_factor, next_review_at, vocabularies(${VOCAB_COLUMNS})`)
      .eq("user_id", userId)
      .lte("next_review_at", now)
      .order("next_review_at")
      .limit(limit),
    supabase
      .from("notebook_words")
      .select("id, word, phonetic, meaning_vi, part_of_speech, context_sentence, source, repetition, interval_days, ease_factor, next_review_at")
      .eq("user_id", userId)
      .not("meaning_vi", "is", null)
      .lte("next_review_at", now)
      .order("next_review_at")
      .limit(limit),
    supabase
      .from("speaking_mistakes")
      .select(MISTAKE_COLUMNS)
      .eq("user_id", userId)
      .eq("mastered", false)
      .lte("next_review_at", now)
      .order("next_review_at")
      .limit(limit),
  ]);

  const due: { at: string; item: ReviewItem }[] = [];
  for (const r of words.data ?? []) {
    const v = r.vocabularies as unknown as Vocab | null;
    if (v) due.push({ at: r.next_review_at, item: { kind: "word", id: v.id, card: asCard(v, r) } });
  }
  for (const n of notes.data ?? []) {
    const vocab: Vocab = {
      id: n.id,
      word: n.word,
      phonetic: n.phonetic,
      meaning_vi: n.meaning_vi ?? "",
      part_of_speech: n.part_of_speech,
      example_en: n.context_sentence,
      example_vi: null,
      audio_url: null,
      image_url: null,
    };
    due.push({ at: n.next_review_at, item: { kind: "note", id: n.id, card: asCard(vocab, n), source: n.source } });
  }
  for (const m of mistakes.data ?? []) due.push({ at: m.next_review_at, item: { kind: "mistake", id: m.id, mistake: m } });
  return due
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(0, limit)
    .map((d) => d.item);
}

const REVIEW_SIZE = 20;

export async function getReviewSession(userId: string) {
  return interleave(await dueItems(userId, REVIEW_SIZE));
}

/** The lesson made from the mistakes of one talk. */
export async function getTalkLesson(userId: string, sessionId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("speaking_mistakes").select(MISTAKE_COLUMNS).eq("user_id", userId).eq("session_id", sessionId).eq("mastered", false).limit(AFTER_TALK);
  return mistakeLesson(data ?? []);
}

const QUICK_CARDS = 6;
/** Of each: lines to hear and lines to say. */
const QUICK_LINES = 2;

/** Words to fill up a quick session: first the weak ones, then new ones. */
async function fillWords(userId: string, count: number, skip: Set<string>): Promise<ReviewItem[]> {
  const supabase = await createClient();
  const { data: known } = await supabase
    .from("user_vocab_progress")
    .select(`vocab_id, repetition, interval_days, ease_factor, lapses, recent_correct, vocabularies(${VOCAB_COLUMNS})`)
    .eq("user_id", userId)
    .order("lapses", { ascending: false });
  const weak = (known ?? [])
    .filter((r) => r.lapses > 0 && r.recent_correct < 3 && r.vocabularies && !skip.has(r.vocab_id))
    .slice(0, count)
    .map((r): ReviewItem => ({ kind: "word", id: r.vocab_id, card: asCard(r.vocabularies as unknown as Vocab, r) }));
  if (weak.length >= count) return weak;

  const { data: decks } = await supabase
    .from("decks")
    .select(`level, position, vocabularies(${VOCAB_COLUMNS}, position)`)
    .eq("is_public", true)
    .order("position");
  const seen = new Set((known ?? []).map((r) => r.vocab_id));
  const levels = ["Beginner", "Intermediate", "Advanced"];
  // A deck the learner is in the middle of comes first, so new words follow on from it.
  const started = (d: { vocabularies: { id: string }[] }) => d.vocabularies.some((v) => seen.has(v.id));
  const fresh = [...(decks ?? [])]
    .sort((a, b) => Number(started(b)) - Number(started(a)) || levels.indexOf(a.level) - levels.indexOf(b.level) || a.position - b.position)
    .flatMap((d) => [...d.vocabularies].sort((a, b) => a.position - b.position))
    .filter((v) => !seen.has(v.id))
    .slice(0, count - weak.length)
    .map((v): ReviewItem => ({ kind: "word", id: v.id, card: asCard(v as Vocab) }));
  return [...weak, ...fresh];
}

/** Lines from the videos the learner watched last, else from easy ones. */
async function practiceLines(userId: string): Promise<ReviewItem[]> {
  const supabase = await createClient();
  const { data: watched } = await supabase
    .from("video_progress")
    .select("videos(title, subtitles)")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(3);
  const toLines = (videos: { title: string; subtitles: unknown }[]): PracticeLine[] => {
    const lines = videos.flatMap((v) => {
      const all = parseSubtitles(v.subtitles);
      return sayableLines(all, 3, 9).map((i) => ({ en: all[i].en, vi: all[i].vi, from: v.title }));
    });
    return [...new Map(lines.map((l) => [l.en.toLowerCase(), l])).values()];
  };
  let lines = toLines((watched ?? []).flatMap((w) => (w.videos ? [w.videos as { title: string; subtitles: unknown }] : [])));
  if (lines.length < QUICK_LINES * 2) {
    const { data } = await supabase.from("videos").select("title, subtitles").eq("is_public", true).eq("level", "Beginner").limit(3);
    lines = toLines(data ?? []);
  }
  return shuffle(lines)
    .slice(0, QUICK_LINES * 2)
    .map((line, i): ReviewItem =>
      i % 2
        ? { kind: "say", id: `say-${i}`, line }
        : { kind: "listen", id: `listen-${i}`, line, extra: extraWords(line.en, lines.map((l) => l.en), 2) },
    );
}

/** About five minutes: cards that are due (or weak, or new), two lines to hear and two to say. */
export async function getQuickSession(userId: string) {
  const [due, lines] = await Promise.all([dueItems(userId, QUICK_CARDS), practiceLines(userId)]);
  const fill = due.length < QUICK_CARDS ? await fillWords(userId, QUICK_CARDS - due.length, new Set(due.map((d) => d.id))) : [];
  return interleave([...due, ...fill, ...lines]);
}
