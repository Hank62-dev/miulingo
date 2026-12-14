import { PracticeSwitch } from "@/features/shell/components/practice-switch";
import type { Metadata } from "next";
import { WatchHero } from "@/features/shell/components/page-heroes";
import Image from "next/image";
import Link from "next/link";
import { Check, Headphones, MonitorPlay, Plus } from "lucide-react";
import { createClient, getUser } from "@/shared/supabase/server";
import { parseSubtitles } from "@/features/watch/lib/subtitles";
import { LevelBadge } from "@/shared/ui/badge";
import { ProgressBar } from "@/shared/ui/progress-bar";
import { HeroPill } from "@/features/shell/components/page-hero";
import { tintAt } from "@/shared/lib/tints";
import { StoryIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";
import { FilterBar, levelFromParam, levelGroup } from "@/shared/components/level-filter";

export const metadata: Metadata = { title: "Xem & Nghe" };

/** Dialogues written for the app, or YouTube videos (the admin's and the learner's own). */
const KINDS = [
  { slug: "hoi-thoai", label: "Hội thoại", source: "story" },
  { slug: "youtube", label: "Video YouTube", source: "youtube" },
] as const;
const kindOf = (source: string | null) => (source === "youtube" ? "youtube" : "story");

const LEVEL_ORDER: Record<string, number> = { Beginner: 0, Intermediate: 1, Advanced: 2 };

export default async function WatchPage({ searchParams }: PageProps<"/watch">) {
  const [user, supabase, sp] = await Promise.all([getUser(), createClient(), searchParams]);
  const level = levelFromParam(sp["cap-do"]);
  const kind = KINDS.find((k) => k.slug === sp["loai"]) ?? null;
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
  // Kind first, then the levels within that kind.
  const ofKind = kind ? all.filter((v) => kindOf(v.source) === kind.source) : all;
  const shown = ofKind.filter((v) => !level || v.level === level);

  return (
    <div className="space-y-8">
      <PracticeSwitch />
      <WatchHero>
        <HeroPill>
          <Check className="h-4 w-4 text-success" /> Đã xong {completed}/{all.length}
        </HeroPill>
        <Link
          href="/watch/import"
          className="inline-flex h-10 items-center gap-1.5 rounded-2xl border-2 border-line bg-[#8b6cff] px-4 text-sm font-extrabold text-white shadow-brut-sm transition-transform hover:-translate-y-0.5"
        >
          <Plus className="h-4 w-4" /> Thêm video YouTube
        </Link>
      </WatchHero>

      <FilterBar
        path="/watch"
        groups={[
          {
            param: "loai",
            label: "Lọc theo loại bài",
            allLabel: "Tất cả",
            active: kind?.slug ?? null,
            options: KINDS.map((k) => ({ slug: k.slug, label: k.label, count: all.filter((v) => kindOf(v.source) === k.source).length })),
            look: "tabs",
          },
          // Levels are the second tier: only those the chosen kind has.
          { ...levelGroup(level, (l) => ofKind.filter((v) => v.level === l).length), tier: true },
        ]}
      />

      {all.length > 0 && shown.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-display text-xl font-extrabold">Chưa có bài nào khớp bộ lọc</p>
          <Link href="/watch" className="mt-2 inline-block font-bold text-pink hover:underline">
            Xem tất cả bài
          </Link>
        </div>
      ) : all.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-display text-xl font-extrabold">Chưa có bài nghe nào</p>
          <p className="mt-1 text-ink-soft">Thêm một video YouTube kèm phụ đề để bắt đầu.</p>
        </div>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {shown.map((v) => {
            const tint = tintAt(all.indexOf(v) + 1);
            const lines = parseSubtitles(v.subtitles);
            const p = byVideo.get(v.id);
            const ratio = lines.length ? Math.min(1, (p?.watched_lines ?? 0) / lines.length) : 0;
            const pct = Math.round(ratio * 100);
            return (
              <Link
                key={v.id}
                href={`/watch/${v.slug}`}
                className={cn("card group flex overflow-hidden transition-transform hover:-translate-y-1 hover:shadow-brut-lg sm:flex-col", tint.card)}
              >
                <div className={cn("relative w-32 shrink-0 border-r-2 border-line max-sm:self-stretch sm:aspect-video sm:w-auto sm:border-b-2 sm:border-r-0", tint.art)}>
                  {v.source === "youtube" && v.thumbnail_url ? (
                    <Image src={v.thumbnail_url} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 128px" className="object-cover" />
                  ) : (
                    <div className="bg-dots grid h-full place-items-center">
                      <span
                        className={cn("grid h-12 w-12 place-items-center rounded-full border-2 border-line shadow-brut-sm transition-transform group-hover:-rotate-6 group-hover:scale-110 sm:h-24 sm:w-24 sm:shadow-brut", tint.solid)}
                        aria-hidden
                      >
                        <StoryIcon id={v.slug} className="h-6 w-6 sm:h-11 sm:w-11" />
                      </span>
                    </div>
                  )}
                  <span className="chip absolute left-3 top-3 bg-surface text-xs max-sm:hidden">
                    {v.source === "youtube" ? <MonitorPlay className="h-3.5 w-3.5 text-danger" /> : <Headphones className="h-3.5 w-3.5 text-pink" />}
                    {v.source === "youtube" ? "YouTube" : "Hội thoại"}
                  </span>
                  {p?.completed_at && (
                    <span className="chip absolute right-1.5 top-1.5 bg-success px-1.5 text-white sm:right-3 sm:top-3 sm:px-3" aria-label="Đã xem">
                      <Check className="h-3.5 w-3.5" /> <span className="max-sm:hidden">Đã xem</span>
                    </span>
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-3 sm:gap-3 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2 max-sm:order-2">
                    <LevelBadge level={v.level} />
                    {v.category && <span className="chip bg-surface-2 text-xs max-sm:hidden">{v.category}</span>}
                    <span className="text-xs font-bold text-muted">{lines.length} câu</span>
                  </div>
                  <h2 className="line-clamp-2 font-display text-base font-extrabold leading-snug max-sm:order-1 sm:text-lg">{v.title}</h2>
                  {v.description && <p className="line-clamp-2 text-sm text-ink-soft max-sm:hidden">{v.description}</p>}
                  <div className="mt-auto space-y-1.5 pt-1 max-sm:order-3 sm:pt-2">
                    <div className="flex justify-between gap-2 text-xs font-bold text-muted">
                      <span>Đã nghe {pct}%</span>
                      {p?.best_dictation != null && <span className="truncate">Chính tả {p.best_dictation}%</span>}
                    </div>
                    <ProgressBar value={ratio} className="h-2 sm:h-3" label="Tiến độ nghe" />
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
