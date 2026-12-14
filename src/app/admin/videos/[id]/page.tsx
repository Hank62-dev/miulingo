import { notFound } from "next/navigation";
import { createClient } from "@/shared/supabase/server";
import { hasGemini } from "@/shared/ai/gemini";
import { parseSubtitles } from "@/features/watch/lib/subtitles";
import { StoryEditor, NewVideo } from "@/features/admin/components/video-editor";

export const metadata = { title: "Bài nghe" };

export default async function AdminVideo({ params }: PageProps<"/admin/videos/[id]">) {
  const { id } = await params;
  if (id === "new") return <NewVideo aiReady={hasGemini()} />;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("videos").select("id, slug, title, description, level, category, cover_emoji, is_public, source, youtube_id, subtitles").eq("id", id).maybeSingle();
  if (!data) notFound();
  const lines = parseSubtitles(data.subtitles).map((l) => ({ speaker: l.speaker ?? "", en: l.en, vi: l.vi ?? "" }));
  return (
    <StoryEditor
      aiReady={hasGemini()}
      initial={{
        id: data.id,
        slug: data.slug ?? "",
        title: data.title,
        description: data.description ?? "",
        level: data.level ?? "Beginner",
        category: data.category ?? "Đời sống",
        cover_emoji: data.cover_emoji ?? "💬",
        is_public: data.is_public,
        lines,
        youtubeId: data.source === "youtube" ? data.youtube_id : null,
      }}
    />
  );
}
