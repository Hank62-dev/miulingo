import { createClient } from "@/shared/supabase/server";
import { VideoList } from "@/features/admin/components/video-list";

export const metadata = { title: "Nghe & Hội thoại" };

export default async function AdminVideos() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("videos")
    .select("id, slug, title, level, category, source, cover_emoji, youtube_id, is_public, subtitles, created_at")
    .is("created_by", null)
    .order("created_at", { ascending: false });
  const videos = (data ?? []).map(({ subtitles, ...v }) => ({ ...v, lines: Array.isArray(subtitles) ? subtitles.length : 0 }));
  return <VideoList videos={videos} />;
}
