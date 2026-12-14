"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit, requireAdmin, run, slugify } from "@/features/admin/lib/admin";
import { AiGroup, DialogueLine } from "@/features/admin/lib/admin-ai";
import { GAP_KIND_LABEL, type GapKind } from "@/features/plan/lib/tasks";

type Supa = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

const Level = z.enum(["Beginner", "Intermediate", "Advanced"]);
const LessonPayload = z.object({ title: z.string().min(1).max(120), summary: z.string().max(300).default(""), body: z.string().min(1).max(20_000), topic: z.string().max(40).default("Giao tiếp") });
const ScenarioPayload = z.object({
  title: z.string().min(1).max(80),
  emoji: z.string().max(8).default("💬"),
  role: z.string().min(5).max(300),
  setting: z.string().min(5).max(500),
  mission: z.array(z.string().min(1).max(120)).min(1).max(6),
  opening_en: z.string().min(2).max(300),
  opening_vi: z.string().min(2).max(300),
});
const DialoguePayload = z.object({ title: z.string().min(1).max(120), description: z.string().max(300).default(""), category: z.string().max(40).default("Đời sống"), lines: z.array(DialogueLine).min(2).max(200) });

/** A slug that is free in `table`, adding a short suffix when the plain one is taken. */
async function freeSlug(supabase: Supa, table: "decks" | "lessons" | "videos", base: string, max = 60) {
  const slug = slugify(base, max - 5) || "bai-moi";
  const { data } = await supabase.from(table).select("id").eq("slug", slug).maybeSingle();
  return data ? `${slug}-${Date.now().toString(36).slice(-4)}` : slug;
}

async function freeScenarioId(supabase: Supa, base: string) {
  const id = (slugify(base, 42) || "tinh-huong").padEnd(2, "x");
  const { data } = await supabase.from("scenarios").select("id").eq("id", id).maybeSingle();
  return data ? `${id}-${Date.now().toString(36).slice(-4)}` : id;
}

/**
 * Turns an approved draft into real content: published straight away, or hidden so the admin
 * can edit it first (it joins the learner's plan once it is published). Returns the editor link.
 */
export async function approveDraft(id: string, publish: boolean) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { data: draft, error: readError } = await supabase.from("content_drafts").select("*").eq("id", z.uuid().parse(id)).single();
    if (readError || !draft) throw new Error("Không tìm thấy bản nháp.");
    if (draft.status !== "pending") throw new Error("Bản nháp này đã được xử lý rồi.");
    const level = Level.parse(draft.level);
    const kind = draft.kind as GapKind;
    let ref: string;
    let href: string;
    let entity: string;

    if (kind === "deck") {
      const g = AiGroup.parse(draft.payload);
      const slug = await freeSlug(supabase, "decks", g.title);
      const { data, error } = await supabase
        .from("decks")
        .insert({ title: g.title, slug, topic: g.topic, level, emoji: "📚", is_public: publish, created_by: null })
        .select("id")
        .single();
      if (error) throw error;
      const { error: wordsError } = await supabase.from("vocabularies").insert(
        g.words.map((w, position) => ({
          deck_id: data.id,
          word: w.word,
          phonetic: w.phonetic || null,
          part_of_speech: w.part_of_speech || null,
          meaning_vi: w.meaning_vi,
          example_en: w.example_en || null,
          example_vi: w.example_vi || null,
          position,
        })),
      );
      if (wordsError) throw wordsError;
      ref = slug;
      href = `/admin/decks/${data.id}`;
      entity = "deck";
    } else if (kind === "lesson") {
      const l = LessonPayload.parse(draft.payload);
      const slug = await freeSlug(supabase, "lessons", l.title, 80);
      const { data, error } = await supabase
        .from("lessons")
        .insert({ title: l.title, slug, topic: l.topic, level, summary: l.summary || null, body: l.body, is_public: publish })
        .select("id")
        .single();
      if (error) throw error;
      ref = slug;
      href = `/admin/lessons/${data.id}`;
      entity = "lesson";
    } else if (kind === "speak") {
      const s = ScenarioPayload.parse(draft.payload);
      const scenarioId = await freeScenarioId(supabase, s.title);
      const { error } = await supabase.from("scenarios").insert({ id: scenarioId, ...s, emoji: s.emoji || "💬", level, is_public: publish });
      if (error) throw error;
      ref = scenarioId;
      href = `/admin/scenarios/${scenarioId}`;
      entity = "scenario";
    } else {
      const d = DialoguePayload.parse(draft.payload);
      const slug = await freeSlug(supabase, "videos", d.title);
      const subtitles = d.lines.map((l, i) => ({ start: i, end: i + 1, en: l.en, vi: l.vi, ...(l.speaker ? { speaker: l.speaker } : {}) }));
      const { data, error } = await supabase
        .from("videos")
        .insert({ title: d.title, slug, description: d.description || null, level, category: d.category, cover_emoji: "💬", is_public: publish, source: "story", subtitles, created_by: null })
        .select("id")
        .single();
      if (error) throw error;
      ref = slug;
      href = `/admin/videos/${data.id}`;
      entity = "dialogue";
    }

    const { error } = await supabase.rpc("review_content_draft", { p_id: draft.id, p_status: "approved", p_ref: ref });
    if (error) throw error;
    await audit(supabase, "create", entity, ref, `Từ bản nháp lộ trình (${GAP_KIND_LABEL[kind]}): ${draft.title}${publish ? "" : ", đang ẩn"}`);
    for (const p of ["/admin", "/admin/drafts", "/learn", "/learn/lessons", "/watch", "/speak", "/lo-trinh", "/home"]) revalidatePath(p);
    return { href };
  });
}

export async function rejectDraft(id: string) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { data } = await supabase.from("content_drafts").select("title").eq("id", z.uuid().parse(id)).single();
    const { error } = await supabase.rpc("review_content_draft", { p_id: id, p_status: "rejected" });
    if (error) throw error;
    await audit(supabase, "update", "content_draft", id, `Không duyệt: ${data?.title ?? id}`);
    revalidatePath("/admin/drafts");
    revalidatePath("/lo-trinh");
  });
}
