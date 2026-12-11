import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Check, Headphones, MonitorPlay, Plus } from "lucide-react";
import { createClient, getUser } from "@/lib/supabase/server";
import { parseSubtitles } from "@/lib/subtitles";
import { LevelBadge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Xem & Nghe" };

const LEVEL_ORDER: Record<string, number> = { Beginner: 0, Intermediate: 1, Advanced: 2 };

export default async function WatchPage() {
  const [user, supabase] = await Promise.all([getUser(), createClient()]);
  const [{ data: videos }, { data: progress }] = await Promise.all([
    supabase
      .from("videos")
      .select("id, slug, title, description, level, category, source, youtube_id, thumbnail_url, cover_emoji, subtitles, created_by")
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
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Xem & Nghe</h1>
          <p className="mt-1 text-ink-soft">
            Nghe hội thoại thật với phụ đề song ngữ. Bấm vào từ bất kỳ để tra nghĩa, rồi thử chép chính tả.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="chip h-10 bg-surface px-4 text-sm">
            <Check className="h-4 w-4" /> Đã xong {completed}/{all.length}
          </span>
          <Link href="/watch/import" className={buttonClass("primary", "md")}>
            <Plus className="h-4 w-4" /> Thêm video YouTube
          </Link>
        </div>
      </header>

      {all.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-display text-xl font-extrabold">Chưa có bài nghe nào</p>
          <p className="mt-1 text-ink-soft">Thêm một video YouTube kèm phụ đề để bắt đầu.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {all.map((v) => {
            const lines = parseSubtitles(v.subtitles);
            const p = byVideo.get(v.id);
            const ratio = lines.length ? Math.min(1, (p?.watched_lines ?? 0) / lines.length) : 0;
            const pct = Math.round(ratio * 100);
            return (
              <Link
                key={v.id}
                href={`/watch/${v.slug}`}
                className="card group flex flex-col overflow-hidden transition-transform hover:-translate-y-1"
              >
                <div className="relative aspect-video border-b-2 border-line bg-pink-faint">
                  {v.source === "youtube" && v.thumbnail_url ? (
                    <Image src={v.thumbnail_url} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                  ) : (
                    <div className="bg-dots grid h-full place-items-center">
                      <span className="text-6xl transition-transform group-hover:scale-110 group-hover:-rotate-6" aria-hidden>
                        {v.cover_emoji ?? "🎧"}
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
