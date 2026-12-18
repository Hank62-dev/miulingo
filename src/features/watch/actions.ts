"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient, getUser } from "@/shared/supabase/server";
import { needsActivation } from "@/features/auth/lib/activation";
import { parseTranscript, youtubeIdFromUrl } from "@/features/watch/lib/subtitles";
import { hasGemini, translateLines } from "@/shared/ai/gemini";

const Progress = z.object({
  videoId: z.uuid(),
  watchedLines: z.number().int().min(0).max(5000),
  dictationPercent: z.number().int().min(0).max(100).optional(),
  completed: z.boolean().optional(),
});

/** Remembers how far a learner got, keeping the best values. */
export async function saveVideoProgress(input: z.input<typeof Progress>) {
  const parsed = Progress.safeParse(input);
  const user = await getUser();
  if (!parsed.success || !user) return { ok: false as const };
  const { videoId, watchedLines, dictationPercent, completed } = parsed.data;
  const supabase = await createClient();
  const { data: prev } = await supabase
    .from("video_progress")
    .select("watched_lines, best_dictation, completed_at")
    .eq("user_id", user.id)
    .eq("video_id", videoId)
    .maybeSingle();
  const { error } = await supabase.from("video_progress").upsert(
    {
      user_id: user.id,
      video_id: videoId,
      watched_lines: Math.max(prev?.watched_lines ?? 0, watchedLines),
      best_dictation:
        dictationPercent === undefined ? (prev?.best_dictation ?? null) : Math.max(prev?.best_dictation ?? 0, dictationPercent),
      completed_at: prev?.completed_at ?? (completed ? new Date().toISOString() : null),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,video_id" },
  );
  if (!error) revalidatePath("/watch", "layout");
  return { ok: !error };
}

export type ImportState = { error?: string; fields?: { url: string; transcript: string; level: string } };

const ImportInput = z.object({
  url: z.string().trim().min(5, "Hãy dán link YouTube").max(300),
  transcript: z.string().trim().min(10, "Hãy dán phụ đề tiếng Anh").max(200_000, "Phụ đề quá dài (tối đa ~200.000 ký tự)"),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]),
});

async function youtubeTitle(id: string) {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`);
    if (!r.ok) return null;
    const j = (await r.json()) as { title?: string; author_name?: string };
    return { title: j.title ?? null, author: j.author_name ?? null };
  } catch {
    return null;
  }
}

/** Adds a private YouTube video with the learner's own pasted transcript. */
export async function importVideo(_: ImportState, formData: FormData): Promise<ImportState> {
  const raw = {
    url: String(formData.get("url") ?? ""),
    transcript: String(formData.get("transcript") ?? ""),
    level: String(formData.get("level") ?? "Intermediate"),
  };
  const parsed = ImportInput.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields: raw };
  const user = await getUser();
  if (!user) return { error: "Bạn cần đăng nhập lại.", fields: raw };
  if (await needsActivation()) return { error: "Tài khoản chưa kích hoạt.", fields: raw };

  const youtubeId = youtubeIdFromUrl(parsed.data.url);
  if (!youtubeId) return { error: "Link YouTube không hợp lệ.", fields: raw };

  const lines = parseTranscript(parsed.data.transcript).slice(0, 600);
  if (lines.length < 2)
    return {
      error: "Không đọc được phụ đề. Hãy dán file .srt/.vtt hoặc bản chép lời của YouTube (có mốc thời gian như 0:05).",
      fields: raw,
    };

  if (hasGemini()) {
    try {
      const vi = await translateLines(lines.map((l) => l.en));
      lines.forEach((l, i) => (l.vi = vi[i] || undefined));
    } catch {
      // Translation is a bonus; the video still works with English only.
    }
  }

  const meta = await youtubeTitle(youtubeId);
  const supabase = await createClient();
  const slug = `my-${youtubeId}-${user.id.slice(0, 6)}`.toLowerCase();
  const { error } = await supabase.from("videos").upsert(
    {
      slug,
      youtube_id: youtubeId,
      source: "youtube",
      title: meta?.title ?? "Video của tôi",
      description: meta?.author ? `Kênh ${meta.author}` : null,
      level: parsed.data.level,
      category: "Của tôi",
      thumbnail_url: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
      duration_seconds: Math.round(lines.at(-1)!.end),
      subtitles: lines,
      created_by: user.id,
      is_public: false,
    },
    { onConflict: "slug" },
  );
  if (error) return { error: "Không lưu được video, thử lại sau nhé.", fields: raw };
  revalidatePath("/watch");
  redirect(`/watch/${slug}`);
}

export async function deleteVideo(id: string) {
  if (!z.uuid().safeParse(id).success) return { ok: false as const };
  const supabase = await createClient();
  const { error } = await supabase.from("videos").delete().eq("id", id);
  revalidatePath("/watch");
  return { ok: !error };
}
