import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Check, Headphones, MonitorPlay, Plus } from "lucide-react";
import { createClient, getUser } from "@/lib/supabase/server";
import { parseSubtitles } from "@/lib/subtitles";
import { LevelBadge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { HeroPill, PageHero } from "@/components/ui/page-hero";
import { tintAt } from "@/lib/tints";
import { StoryIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Xem & Nghe" };

const LEVEL_ORDER: Record<string, number> = { Beginner: 0, Intermediate: 1, Advanced: 2 };

export default async function WatchPage() {
  const [user, supabase] = await Promise.all([getUser(), createClient()]);
  const [{ data: videos }, { data: progress }] = await Promise.all([
    supabase
      .from("videos")
      .select("id, slug, title, description, level, category, source, youtube_id, thumbnail_url, cover_emoji, subtitles, created_by")
      // Admin drafts stay out of the learner library.
      .or(`is_public.eq.true,created_by.eq.${user!.id}`)
      .order("created_at"),
    supabase.from("video_progress").select("video_id, watched_lines, best_dictation, completed_at").eq("user_id", user!.id),
  ]);

  const byVideo = new Map((progress ?? []).map((p) => [p.video_id, p]));
  const all = [...(videos ?? [])].sort(
    (a, b) => Number(!!b.created_by) - Number(!!a.created_by) || (LEVEL_ORDER[a.level ?? ""] ?? 9) - (LEVEL_ORDER[b.level ?? ""] ?? 9),
  );
  const completed = all.filter((v) => byVideo.get(v.id)?.completed_at).length;

  return (
    <div className="space-y-8">
      <PageHero
        tint="lilac"
        eyebrow={
          <>
            <Headphones className="h-4 w-4" /> Xem & Nghe
          </>
        }
        title={
          <>
            Nghe hội thoại, <span className="text-[#8b6cff]">bắt trọn từng chữ</span>
          </>
        }
        subtitle="Phụ đề song ngữ chạy theo giọng đọc. Chạm vào từ bất kỳ để tra nghĩa, rồi thử sức với chép chính tả."
        mascot="listening"
        mascotMessage="Đeo tai nghe vào nào!"
      >
        <HeroPill>
          <Check className="h-4 w-4 text-success" /> Đã xong {completed}/{all.length}
        </HeroPill>
        <Link
          href="/watch/import"
          className="inline-flex h-10 items-center gap-1.5 rounded-2xl border-2 border-line bg-[#8b6cff] px-4 text-sm font-extrabold text-white shadow-brut-sm transition-transform hover:-translate-y-0.5"
        >
          <Plus className="h-4 w-4" /> Thêm video YouTube
        </Link>
      </PageHero>

      {all.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-display text-xl font-extrabold">Chưa có bài nghe nào</p>
          <p className="mt-1 text-ink-soft">Thêm một video YouTube kèm phụ đề để bắt đầu.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {all.map((v, i) => {
            const tint = tintAt(i + 1);
            const lines = parseSubtitles(v.subtitles);
            const p = byVideo.get(v.id);
            const ratio = lines.length ? Math.min(1, (p?.watched_lines ?? 0) / lines.length) : 0;
            const pct = Math.round(ratio * 100);
            return (
              <Link
                key={v.id}
                href={`/watch/${v.slug}`}
                className={cn("card group flex flex-col overflow-hidden transition-transform hover:-translate-y-1 hover:shadow-brut-lg", tint.card)}
              >
                <div className={cn("relative aspect-video border-b-2 border-line", tint.art)}>
                  {v.source === "youtube" && v.thumbnail_url ? (
                    <Image src={v.thumbnail_url} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                  ) : (
                    <div className="bg-dots grid h-full place-items-center">
                      <span
                        className={cn("grid h-24 w-24 place-items-center rounded-full border-2 border-line shadow-brut transition-transform group-hover:-rotate-6 group-hover:scale-110", tint.solid)}
                        aria-hidden
                      >
                        <StoryIcon id={v.slug} className="h-11 w-11" />
                      </span>
                    </div>
                  )}
                  <span className="chip absolute left-3 top-3 bg-surface text-xs">
                    {v.source === "youtube" ? <MonitorPlay className="h-3.5 w-3.5 text-danger" /> : <Headphones className="h-3.5 w-3.5 text-pink" />}
                    {v.source === "youtube" ? "YouTube" : "Hội thoại"}
                  </span>
                  {p?.completed_at && (
                    <span className="chip absolute right-3 top-3 bg-success text-white">
                      <Check className="h-3.5 w-3.5" /> Đã xem
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <LevelBadge level={v.level} />
                    {v.category && <span className="chip bg-surface-2 text-xs">{v.category}</span>}
                    <span className="text-xs font-bold text-muted">{lines.length} câu</span>
                  </div>
                  <h2 className="font-display text-lg font-extrabold leading-snug">{v.title}</h2>
                  {v.description && <p className="line-clamp-2 text-sm text-ink-soft">{v.description}</p>}
                  <div className="mt-auto space-y-1.5 pt-2">
                    <div className="flex justify-between text-xs font-bold text-muted">
                      <span>Đã nghe {pct}%</span>
                      {p?.best_dictation != null && <span>Chính tả tốt nhất {p.best_dictation}%</span>}
                    </div>
                    <ProgressBar value={ratio} className="h-3" label="Tiến độ nghe" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
