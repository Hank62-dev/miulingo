"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit, requireAdmin, run, slugify, LEVELS } from "@/features/admin/lib/admin";
import { AiGroup, completeWords, generateDeck, generateDialogue, generateLesson, generateMoreWords, generateScenario } from "@/features/admin/lib/admin-ai";
import { hasGemini, describeGeminiError, translateLines } from "@/shared/ai/gemini";
import { parseTranscript, youtubeIdFromUrl } from "@/features/watch/lib/subtitles";

const Level = z.enum(LEVELS);
const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);

function refresh(...paths: string[]) {
  for (const p of ["/admin", ...paths]) revalidatePath(p);
}

type Supa = Awaited<ReturnType<typeof requireAdmin>>["supabase"];
type Ordered = "decks" | "lessons" | "scenarios";

/** A new item goes to the end of its list. */
async function nextPosition(supabase: Supa, table: Ordered) {
  const { data } = await supabase.from(table).select("position").order("position", { ascending: false }).limit(1).maybeSingle();
  return Math.min(9999, (data?.position ?? -1) + 1);
}

const ORDERED = {
  decks: { entity: "deck", id: z.uuid(), paths: ["/admin/decks", "/learn"] },
  lessons: { entity: "lesson", id: z.uuid(), paths: ["/admin/lessons", "/learn/lessons"] },
  scenarios: { entity: "scenario", id: z.string().regex(/^[a-z0-9-]{2,48}$/), paths: ["/admin/scenarios", "/speak"] },
} as const;

/** Saves the order an admin dragged a list into: each item's position becomes its place in `ids`. */
export async function reorder(table: Ordered, ids: string[]) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const t = ORDERED[table];
    const list = z.array(t.id).min(1).max(500).parse(ids);
    const results = await Promise.all(list.map((id, position) => supabase.from(table).update({ position }).eq("id", id)));
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
    await audit(supabase, "update", t.entity, null, `Sắp xếp lại ${list.length} mục`);
    refresh(...t.paths);
  });
}

/** Shows an item to learners or hides it, straight from a list. */
export async function setPublic(table: Ordered, id: string, isPublic: boolean) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const t = ORDERED[table];
    const { data, error } = await supabase.from(table).update({ is_public: isPublic }).eq("id", t.id.parse(id)).select("title").single();
    if (error) throw error;
    await audit(supabase, "update", t.entity, id, `${data.title}: ${isPublic ? "hiện" : "ẩn"}`);
    refresh(...t.paths);
  });
}

function needGemini() {
  if (!hasGemini()) throw new Error("Chưa cấu hình GEMINI_API_KEY nên không dùng được AI.");
}

async function ai<T>(fn: () => Promise<T>) {
  needGemini();
  try {
    return await fn();
  } catch (e) {
    throw new Error(describeGeminiError(e));
  }
}

/* ───────────────────────── Decks ───────────────────────── */

const DeckInput = z.object({
  id: z.uuid().optional(),
  title: z.string().trim().min(2, "Tên bộ từ quá ngắn").max(80),
  slug: z.string().trim().max(60).optional(),
  topic: z.string().trim().min(1).max(40),
  level: Level,
  emoji: z.string().trim().max(8).optional(),
  description: opt(300),
  is_public: z.boolean(),
  position: z.number().int().min(0).max(9999).optional(),
});

export async function saveDeck(input: z.input<typeof DeckInput>) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const d = DeckInput.parse(input);
    const row = {
      title: d.title,
      slug: slugify(d.slug || d.title),
      topic: d.topic,
      level: d.level,
      emoji: d.emoji || "📚",
      description: d.description,
      is_public: d.is_public,
      ...(d.position === undefined ? {} : { position: d.position }),
    };
    if (d.id) {
      const { error } = await supabase.from("decks").update(row).eq("id", d.id);
      if (error) throw error;
      await audit(supabase, "update", "deck", d.id, d.title);
      refresh("/admin/decks", `/admin/decks/${d.id}`, "/learn");
      return d.id;
    }
    const position = d.position ?? (await nextPosition(supabase, "decks"));
    const { data, error } = await supabase.from("decks").insert({ ...row, position, created_by: null }).select("id").single();
    if (error) throw error;
    await audit(supabase, "create", "deck", data.id, d.title);
    refresh("/admin/decks", "/learn");
    return data.id;
  });
}

export async function deleteDeck(id: string) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { data } = await supabase.from("decks").select("title").eq("id", z.uuid().parse(id)).single();
    const { error } = await supabase.from("decks").delete().eq("id", id);
    if (error) throw error;
    await audit(supabase, "delete", "deck", id, data?.title ?? id);
    refresh("/admin/decks", "/learn");
  });
}

const WordInput = z.object({
  id: z.uuid().optional(),
  word: z.string().trim().min(1, "Thiếu từ").max(80),
  phonetic: opt(80),
  part_of_speech: opt(30),
  meaning_vi: z.string().trim().min(1, "Thiếu nghĩa tiếng Việt").max(200),
  example_en: opt(300),
  example_vi: opt(300),
  image_url: opt(500),
});

/** Saves the whole word table of a deck: updates edited rows, inserts new ones, keeps the order shown. */
export async function saveWords(deckId: string, words: z.input<typeof WordInput>[]) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    z.uuid().parse(deckId);
    const rows = z.array(WordInput).max(500).parse(words);
    const all = rows.map((w, position) => ({ ...w, deck_id: deckId, position }));
    const existing = all.flatMap(({ id, ...w }) => (id ? [{ ...w, id }] : []));
    const fresh = all.flatMap(({ id, ...w }) => (id ? [] : [w]));
    if (existing.length) {
      const { error } = await supabase.from("vocabularies").upsert(existing);
      if (error) throw error;
    }
    if (fresh.length) {
      const { error } = await supabase.from("vocabularies").insert(fresh);
      if (error) throw error;
    }
    await audit(supabase, "update", "deck_words", deckId, `${existing.length} sửa, ${fresh.length} thêm`);
    refresh(`/admin/decks/${deckId}`, "/learn");
    return { updated: existing.length, added: fresh.length };
  });
}

export async function deleteWord(id: string) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { data, error } = await supabase.from("vocabularies").delete().eq("id", z.uuid().parse(id)).select("word, deck_id").single();
    if (error) throw error;
    await audit(supabase, "delete", "word", id, data.word);
    refresh(`/admin/decks/${data.deck_id}`, "/learn");
  });
}

/** AI fills phonetic, part of speech, examples (and meaning if empty) for the given words. */
export async function aiCompleteWords(words: { word: string; meaning_vi?: string }[]) {
  return run(async () => {
    await requireAdmin();
    const list = z.array(z.object({ word: z.string().trim().min(1).max(80), meaning_vi: z.string().max(200).optional() })).min(1).max(60).parse(words);
    return ai(() => completeWords(list));
  });
}

/** AI writes a new deck about a topic; returned as a preview, nothing is saved yet. */
export async function aiGenerateDeck(input: { topic: string; level: string; count: number }) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const p = z.object({ topic: z.string().trim().min(2).max(120), level: Level, count: z.number().int().min(5).max(40) }).parse(input);
    const { data: known } = await supabase.from("vocabularies").select("word").limit(2000);
    return ai(() => generateDeck(p.topic, p.level, p.count, (known ?? []).map((w) => w.word)));
  });
}

/** AI writes more words for an open deck; returned as new rows, nothing is saved yet. */
export async function aiMoreWords(input: { deckId: string; title: string; topic: string; level: string; description?: string; have: string[]; count: number; hint?: string }) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const p = z
      .object({
        deckId: z.uuid(),
        title: z.string().trim().min(1).max(80),
        topic: z.string().trim().min(1).max(40),
        level: Level,
        description: z.string().trim().max(300).optional(),
        have: z.array(z.string().trim().max(80)).max(500),
        count: z.number().int().min(1).max(30),
        hint: z.string().trim().max(200).optional(),
      })
      .parse(input);
    const { data: others } = await supabase.from("vocabularies").select("word").neq("deck_id", p.deckId).limit(2000);
    return ai(() => generateMoreWords({ ...p, avoid: (others ?? []).map((w) => w.word) }));
  });
}

const ImportGroup = AiGroup.extend({
  /** Existing deck to append to, or null to create a new deck. */
  targetDeckId: z.uuid().nullable(),
  is_public: z.boolean().default(true),
});

/** Saves reviewed AI groups: each becomes a new deck or is appended to an existing one, skipping words already there. */
export async function importGroups(groups: z.input<typeof ImportGroup>[], source: string) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const list = z.array(ImportGroup).min(1).max(30).parse(groups);
    let decks = 0;
    let words = 0;
    let skipped = 0;
    for (const g of list) {
      let deckId = g.targetDeckId;
      let start = 0;
      let have = new Set<string>();
      if (deckId) {
        const { data } = await supabase.from("vocabularies").select("word, position").eq("deck_id", deckId);
        have = new Set((data ?? []).map((w) => w.word.toLowerCase()));
        start = Math.max(-1, ...(data ?? []).map((w) => w.position)) + 1;
      } else {
        let slug = slugify(g.title) || "bo-tu";
        const { data: clash } = await supabase.from("decks").select("id").eq("slug", slug).maybeSingle();
        if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
        const { data, error } = await supabase
          .from("decks")
          .insert({ title: g.title, slug, topic: g.topic, level: g.level, is_public: g.is_public, emoji: "📚", created_by: null })
          .select("id")
          .single();
        if (error) throw error;
        deckId = data.id;
        decks++;
      }
      const fresh = g.words.filter((w) => !have.has(w.word.toLowerCase()));
      skipped += g.words.length - fresh.length;
      if (fresh.length) {
        const { error } = await supabase.from("vocabularies").insert(
          fresh.map((w, i) => ({
            deck_id: deckId!,
            word: w.word,
            phonetic: w.phonetic || null,
            part_of_speech: w.part_of_speech || null,
            meaning_vi: w.meaning_vi,
            example_en: w.example_en || null,
            example_vi: w.example_vi || null,
            position: start + i,
          })),
        );
        if (error) throw error;
        words += fresh.length;
      }
    }
    await audit(supabase, "import", "vocabulary", null, `${source}: ${decks} bộ mới, ${words} từ, bỏ qua ${skipped} từ trùng`);
    refresh("/admin/decks", "/learn");
    return { decks, words, skipped };
  });
}

/* ───────────────────────── Videos & dialogues ───────────────────────── */

const StoryInput = z.object({
  id: z.uuid().optional(),
  title: z.string().trim().min(2).max(120),
  // Older YouTube imports got slugs up to 67 characters; keep accepting them.
  slug: z.string().trim().max(80).optional(),
  description: opt(300),
  level: Level,
  category: z.string().trim().max(40).default("Đời sống"),
  cover_emoji: z.string().trim().max(8).optional(),
  is_public: z.boolean(),
  lines: z
    .array(z.object({ speaker: z.string().trim().max(30).default(""), en: z.string().trim().min(1).max(400), vi: z.string().trim().max(400).default("") }))
    .min(2, "Hội thoại cần ít nhất 2 câu")
    .max(200),
});

/** Creates or updates a narrated dialogue (played with the browser's voice). */
export async function saveStory(input: z.input<typeof StoryInput>) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const d = StoryInput.parse(input);
    const subtitles = d.lines.map((l, i) => ({ start: i, end: i + 1, en: l.en, vi: l.vi, ...(l.speaker ? { speaker: l.speaker } : {}) }));
    const row = {
      title: d.title,
      slug: d.slug ? slugify(d.slug, 80) : slugify(d.title),
      description: d.description,
      level: d.level,
      category: d.category,
      cover_emoji: d.cover_emoji || "💬",
      is_public: d.is_public,
      source: "story" as const,
      subtitles,
    };
    if (d.id) {
      const { data: prev } = await supabase.from("videos").select("source, subtitles").eq("id", d.id).single();
      if (prev?.source === "youtube") {
        // A YouTube video keeps its source and timings: only the metadata and translations change.
        const old = Array.isArray(prev.subtitles) ? (prev.subtitles as Record<string, unknown>[]) : [];
        const merged = old.map((l, i) => ({ ...l, vi: d.lines[i]?.vi ?? l.vi }));
        const { error } = await supabase
          .from("videos")
          .update({ title: d.title, description: d.description, level: d.level, category: d.category, is_public: d.is_public, subtitles: merged })
          .eq("id", d.id);
        if (error) throw error;
        await audit(supabase, "update", "video", d.id, d.title);
        refresh("/admin/videos", "/watch");
        return d.id;
      }
      const { error } = await supabase.from("videos").update(row).eq("id", d.id);
      if (error) throw error;
      await audit(supabase, "update", "dialogue", d.id, d.title);
      refresh("/admin/videos", "/watch");
      return d.id;
    }
    const { data, error } = await supabase.from("videos").insert({ ...row, created_by: null }).select("id").single();
    if (error) throw error;
    await audit(supabase, "create", "dialogue", data.id, d.title);
    refresh("/admin/videos", "/watch");
    return data.id;
  });
}

const YoutubeInput = z.object({
  url: z.string().trim().min(5).max(300),
  title: opt(120),
  transcript: z.string().trim().min(10, "Hãy dán phụ đề tiếng Anh").max(200_000),
  level: Level,
  category: z.string().trim().max(40).default("Đời sống"),
  is_public: z.boolean(),
});

/** Adds a YouTube video to the shared library with its English transcript, translated to Vietnamese by AI. */
export async function saveYoutube(input: z.input<typeof YoutubeInput>) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const d = YoutubeInput.parse(input);
    const youtubeId = youtubeIdFromUrl(d.url);
    if (!youtubeId) throw new Error("Link YouTube không hợp lệ.");
    const lines = parseTranscript(d.transcript);
    if (lines.length < 2) throw new Error("Không đọc được phụ đề. Dán dạng có mốc thời gian (0:01 ...) hoặc file .srt/.vtt.");
    // A failed translation doesn't stop the import: the editor has "AI dịch" to try again.
    let translated = false;
    if (hasGemini()) {
      const vi = await translateLines(lines.map((l) => l.en)).catch((e) => {
        console.error("[admin] subtitle translation failed", e);
        return null;
      });
      if (vi) {
        lines.forEach((l, i) => (l.vi = vi[i] || l.vi));
        translated = lines.some((l) => l.vi);
      }
    }
    let title = d.title;
    if (!title) {
      const r = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${youtubeId}&format=json`).catch(() => null);
      title = r?.ok ? (((await r.json()) as { title?: string }).title ?? null) : null;
    }
    const { data, error } = await supabase
      .from("videos")
      .insert({
        title: title || `Video ${youtubeId}`,
        // Title part cut to 53 so that with "-" and 6 characters of the id it stays within 60.
        slug: `${slugify(title || "video", 53)}-${youtubeId.slice(0, 6).toLowerCase()}`,
        youtube_id: youtubeId,
        thumbnail_url: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
        level: d.level,
        category: d.category,
        is_public: d.is_public,
        source: "youtube",
        subtitles: lines,
        duration_seconds: Math.ceil(lines[lines.length - 1].end),
        created_by: null,
      })
      .select("id")
      .single();
    if (error) throw error;
    await audit(supabase, "create", "video", data.id, title || youtubeId);
    refresh("/admin/videos", "/watch");
    return { id: data.id, translated };
  });
}

export async function setVideoPublic(id: string, isPublic: boolean) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { data, error } = await supabase.from("videos").update({ is_public: isPublic }).eq("id", z.uuid().parse(id)).select("title").single();
    if (error) throw error;
    await audit(supabase, "update", "video", id, `${data.title}: ${isPublic ? "hiện" : "ẩn"}`);
    refresh("/admin/videos", "/watch");
  });
}

export async function deleteVideo(id: string) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { data, error } = await supabase.from("videos").delete().eq("id", z.uuid().parse(id)).select("title").single();
    if (error) throw error;
    await audit(supabase, "delete", "video", id, data.title);
    refresh("/admin/videos", "/watch");
  });
}

export async function aiGenerateDialogue(input: { topic: string; level: string; lines: number }) {
  return run(async () => {
    await requireAdmin();
    const p = z.object({ topic: z.string().trim().min(3).max(200), level: Level, lines: z.number().int().min(4).max(30) }).parse(input);
    return ai(() => generateDialogue(p.topic, p.level, p.lines));
  });
}

/** AI translates subtitle lines to Vietnamese; returned to the editor, nothing is saved yet. */
export async function aiTranslateLines(lines: string[]) {
  return run(async () => {
    await requireAdmin();
    const list = z.array(z.string().trim().min(1).max(400)).min(1).max(400).parse(lines);
    return ai(() => translateLines(list));
  });
}

/* ───────────────────────── Speaking scenarios ───────────────────────── */

export async function aiGenerateScenario(input: { brief: string; level: string; missions: number }) {
  return run(async () => {
    await requireAdmin();
    const p = z.object({ brief: z.string().trim().min(3).max(300), level: Level, missions: z.number().int().min(1).max(6) }).parse(input);
    return ai(() => generateScenario(p.brief, p.level, p.missions));
  });
}

const ScenarioInput = z.object({
  originalId: z.string().optional(),
  id: z.string().trim().regex(/^[a-z0-9-]{2,48}$/, "Mã chỉ gồm chữ thường, số và dấu gạch (2-48 ký tự)"),
  title: z.string().trim().min(2).max(80),
  emoji: z.string().trim().max(8).default("💬"),
  level: Level,
  role: z.string().trim().min(5, "Mô tả vai AI đóng").max(300),
  setting: z.string().trim().min(5, "Mô tả bối cảnh").max(500),
  mission: z.array(z.string().trim().min(1).max(120)).min(1, "Cần ít nhất 1 nhiệm vụ").max(6),
  opening_en: z.string().trim().min(2).max(300),
  opening_vi: z.string().trim().min(2).max(300),
  is_public: z.boolean(),
  position: z.number().int().min(0).max(9999).optional(),
});

export async function saveScenario(input: z.input<typeof ScenarioInput>) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { originalId, ...d } = ScenarioInput.parse(input);
    if (originalId) {
      const { position, ...rest } = d;
      const row = { ...rest, ...(position === undefined ? {} : { position }), updated_at: new Date().toISOString() };
      const { error } = await supabase.from("scenarios").update(row).eq("id", originalId);
      if (error) throw error;
      await audit(supabase, "update", "scenario", d.id, d.title);
    } else {
      const { error } = await supabase.from("scenarios").insert({ ...d, position: d.position ?? (await nextPosition(supabase, "scenarios")) });
      if (error) throw error;
      await audit(supabase, "create", "scenario", d.id, d.title);
    }
    refresh("/admin/scenarios", "/speak");
    return d.id;
  });
}

export async function deleteScenario(id: string) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { data, error } = await supabase.from("scenarios").delete().eq("id", id).select("title").single();
    if (error) throw error;
    await audit(supabase, "delete", "scenario", id, data.title);
    refresh("/admin/scenarios", "/speak");
  });
}

/* ───────────────────────── Lessons ───────────────────────── */

const LessonInput = z.object({
  id: z.uuid().optional(),
  title: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(80).optional(),
  topic: z.string().trim().min(1).max(40),
  level: Level,
  summary: opt(300),
  body: z.string().max(20_000),
  is_public: z.boolean(),
  position: z.number().int().min(0).max(9999).optional(),
});

export async function saveLesson(input: z.input<typeof LessonInput>) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { id, position, ...d } = LessonInput.parse(input);
    const row = { ...d, ...(position === undefined ? {} : { position }), slug: slugify(d.slug || d.title), updated_at: new Date().toISOString() };
    if (id) {
      const { error } = await supabase.from("lessons").update(row).eq("id", id);
      if (error) throw error;
      await audit(supabase, "update", "lesson", id, d.title);
      refresh("/admin/lessons", "/learn/lessons", `/learn/lessons/${row.slug}`);
      return id;
    }
    const { data, error } = await supabase
      .from("lessons")
      .insert({ ...row, position: position ?? (await nextPosition(supabase, "lessons")) })
      .select("id")
      .single();
    if (error) throw error;
    await audit(supabase, "create", "lesson", data.id, d.title);
    refresh("/admin/lessons", "/learn/lessons");
    return data.id;
  });
}

export async function deleteLesson(id: string) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { data, error } = await supabase.from("lessons").delete().eq("id", z.uuid().parse(id)).select("title").single();
    if (error) throw error;
    await audit(supabase, "delete", "lesson", id, data.title);
    refresh("/admin/lessons", "/learn/lessons");
  });
}

export async function aiGenerateLesson(input: { topic: string; level: string }) {
  return run(async () => {
    await requireAdmin();
    const p = z.object({ topic: z.string().trim().min(3).max(200), level: Level }).parse(input);
    return ai(() => generateLesson(p.topic, p.level));
  });
}

/* ───────────────────────── Content packs ───────────────────────── */

const PackWord = z.object({
  word: z.string().trim().min(1).max(80),
  phonetic: z.string().max(80).optional(),
  part_of_speech: z.string().max(30).optional(),
  meaning_vi: z.string().trim().min(1).max(200),
  example_en: z.string().max(300).optional(),
  example_vi: z.string().max(300).optional(),
  image_url: z.string().max(500).optional(),
});
const Pack = z.object({
  decks: z
    .array(
      z.object({
        slug: z.string().regex(/^[a-z0-9-]{2,60}$/),
        title: z.string().min(1).max(80),
        topic: z.string().min(1).max(40),
        level: Level,
        emoji: z.string().max(16).optional(),
        description: z.string().max(300).optional(),
        position: z.number().int().min(0).max(9999).default(0),
        words: z.array(PackWord).max(300),
      }),
    )
    .max(200)
    .default([]),
  lessons: z
    .array(
      z.object({
        slug: z.string().regex(/^[a-z0-9-]{2,80}$/),
        title: z.string().min(1).max(120),
        topic: z.string().min(1).max(40),
        level: Level,
        summary: z.string().max(300).optional(),
        body: z.string().max(20_000),
        position: z.number().int().min(0).max(9999).default(0),
      }),
    )
    .max(200)
    .default([]),
  stories: z
    .array(
      z.object({
        slug: z.string().regex(/^[a-z0-9-]{2,60}$/),
        title: z.string().min(1).max(120),
        category: z.string().max(40).default("Đời sống"),
        level: Level,
        cover_emoji: z.string().max(16).optional(),
        description: z.string().max(300).optional(),
        lines: z.array(z.object({ speaker: z.string().max(30).default(""), en: z.string().min(1).max(400), vi: z.string().max(400).default("") })).min(2).max(200),
      }),
    )
    .max(200)
    .default([]),
  scenarios: z.array(ScenarioInput.omit({ originalId: true, is_public: true })).max(100).default([]),
});

/**
 * Imports a content pack (decks, lessons, dialogues, scenarios) exported as JSON.
 * Items whose slug or id already exists are skipped, so a pack can be re-imported safely.
 */
export async function importContentPack(raw: unknown, publish: boolean) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const parsed = Pack.safeParse(raw);
    if (!parsed.success) throw new Error(`File không đúng định dạng gói nội dung: ${parsed.error.issues[0]?.path.join(".")} ${parsed.error.issues[0]?.message}`);
    const pack = parsed.data;
    const added = { decks: 0, words: 0, lessons: 0, stories: 0, scenarios: 0, skipped: 0 };

    const [{ data: d }, { data: l }, { data: v }, { data: s }] = await Promise.all([
      supabase.from("decks").select("slug"),
      supabase.from("lessons").select("slug"),
      supabase.from("videos").select("slug"),
      supabase.from("scenarios").select("id"),
    ]);
    const has = {
      decks: new Set((d ?? []).map((x) => x.slug)),
      lessons: new Set((l ?? []).map((x) => x.slug)),
      videos: new Set((v ?? []).map((x) => x.slug)),
      scenarios: new Set((s ?? []).map((x) => x.id)),
    };

    for (const deck of pack.decks) {
      if (has.decks.has(deck.slug)) {
        added.skipped++;
        continue;
      }
      const { words, ...meta } = deck;
      const { data: row, error } = await supabase
        .from("decks")
        .insert({ ...meta, emoji: meta.emoji || "📚", description: meta.description || null, is_public: publish, created_by: null })
        .select("id")
        .single();
      if (error) throw error;
      if (words.length) {
        const { error: we } = await supabase.from("vocabularies").insert(words.map((w, position) => ({ ...w, deck_id: row.id, position })));
        if (we) throw we;
      }
      added.decks++;
      added.words += words.length;
    }

    const newLessons = pack.lessons.filter((x) => !has.lessons.has(x.slug));
    if (newLessons.length) {
      const { error } = await supabase.from("lessons").insert(newLessons.map((x) => ({ ...x, summary: x.summary || null, is_public: publish })));
      if (error) throw error;
    }
    added.lessons = newLessons.length;

    const newStories = pack.stories.filter((x) => !has.videos.has(x.slug));
    if (newStories.length) {
      const { error } = await supabase.from("videos").insert(
        newStories.map(({ lines, ...x }) => ({
          ...x,
          description: x.description || null,
          cover_emoji: x.cover_emoji || "💬",
          source: "story" as const,
          is_public: publish,
          created_by: null,
          subtitles: lines.map((ln, i) => ({ start: i, end: i + 1, en: ln.en, vi: ln.vi, ...(ln.speaker ? { speaker: ln.speaker } : {}) })),
        })),
      );
      if (error) throw error;
    }
    added.stories = newStories.length;

    const newScenarios = pack.scenarios.filter((x) => !has.scenarios.has(x.id));
    if (newScenarios.length) {
      const { error } = await supabase.from("scenarios").insert(newScenarios.map((x) => ({ ...x, is_public: publish })));
      if (error) throw error;
    }
    added.scenarios = newScenarios.length;
    added.skipped += pack.lessons.length - newLessons.length + pack.stories.length - newStories.length + pack.scenarios.length - newScenarios.length;

    await audit(
      supabase,
      "import",
      "content_pack",
      null,
      `${added.decks} bộ từ (${added.words} từ), ${added.lessons} bài giảng, ${added.stories} hội thoại, ${added.scenarios} tình huống; bỏ qua ${added.skipped} mục đã có`,
    );
    refresh("/admin/decks", "/admin/lessons", "/admin/videos", "/admin/scenarios", "/learn", "/watch", "/speak");
    return added;
  });
}
