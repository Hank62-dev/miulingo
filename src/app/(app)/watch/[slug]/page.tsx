import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { createClient, getUser } from "@/shared/supabase/server";
import { parseSubtitles } from "@/features/watch/lib/subtitles";
import { ClientOnly } from "@/shared/components/client-only";
import { VideoStudio } from "@/features/watch/components/video-studio";

const getVideo = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("videos")
    .select("id, slug, title, description, level, source, youtube_id, cover_emoji, subtitles, created_by")
    .eq("slug", slug)
    .maybeSingle();
  return data;
});

export async function generateMetadata({ params }: PageProps<"/watch/[slug]">): Promise<Metadata> {
  const video = await getVideo((await params).slug);
  return { title: video?.title ?? "Xem & Nghe" };
}

export default async function WatchVideoPage({ params }: PageProps<"/watch/[slug]">) {
  const { slug } = await params;
  const [video, user, supabase] = await Promise.all([getVideo(slug), getUser(), createClient()]);
  if (!video) notFound();
  const { data: progress } = await supabase
    .from("video_progress")
    .select("completed_at")
    .eq("user_id", user!.id)
    .eq("video_id", video.id)
    .maybeSingle();

  return (
    <ClientOnly fallback={<div className="h-[70vh] animate-pulse rounded-[1.25rem] bg-surface-2" aria-busy="true" />}>
      <VideoStudio
        video={{
          id: video.id,
          slug: video.slug ?? slug,
          title: video.title,
          description: video.description,
          level: video.level,
          source: video.source === "youtube" ? "youtube" : "story",
          youtubeId: video.youtube_id,
          coverEmoji: video.cover_emoji,
          lines: parseSubtitles(video.subtitles),
          completed: !!progress?.completed_at,
          own: video.created_by === user!.id,
        }}
      />
    </ClientOnly>
  );
}
