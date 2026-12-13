import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CircleCheck, GraduationCap, Library, NotebookPen, RotateCcw } from "lucide-react";
import { DeckIcon } from "@/components/ui/icons";
import { createClient, getUser } from "@/lib/supabase/server";
import { nowIso } from "@/lib/data";
import { LevelBadge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { HeroPill, PageHero } from "@/components/ui/page-hero";
import { tintAt } from "@/lib/tints";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Từ vựng" };

const LEVEL_ORDER = { Beginner: 0, Intermediate: 1, Advanced: 2 } as Record<string, number>;

export default async function LearnPage() {
  const [user, supabase] = await Promise.all([getUser(), createClient()]);
  const [{ data: decks }, { count: lessonCount }, { data: progress }, { count: savedCount }] = await Promise.all([
    // Admins can read drafts through RLS; the learner view shows only published decks and the learner's own.
    supabase
      .from("decks")
      .select("id, slug, title, description, emoji, level, topic, position, vocabularies(id, image_url)")
      .or(`is_public.eq.true,created_by.eq.${user!.id}`)
      .order("position")
      .order("created_at"),
    supabase.from("lessons").select("id", { count: "exact", head: true }).eq("is_public", true),
    supabase.from("user_vocab_progress").select("vocab_id, status, next_review_at").eq("user_id", user!.id),
    supabase.from("notebook_words").select("id", { count: "exact", head: true }).eq("user_id", user!.id),
  ]);

  const now = nowIso();
  const byVocab = new Map((progress ?? []).map((p) => [p.vocab_id, p]));
  const due = (progress ?? []).filter((p) => p.next_review_at <= now).length;
  const sorted = [...(decks ?? [])].sort((a, b) => (LEVEL_ORDER[a.level] ?? 9) - (LEVEL_ORDER[b.level] ?? 9) || a.position - b.position);
  // Libraries ordered by size, so the richest shelves come first.
  const topics = [...new Set(sorted.map((d) => d.topic))].sort((a, b) => sorted.filter((d) => d.topic === b).length - sorted.filter((d) => d.topic === a).length);
  const wordTotal = sorted.reduce((n, d) => n + (d.vocabularies?.length ?? 0), 0);
  const learnedTotal = sorted.reduce((n, d) => n + (d.vocabularies ?? []).filter((w) => byVocab.has(w.id)).length, 0);

  return (
    <div className="space-y-8">
      <PageHero
        tint="pink"
        eyebrow={
          <>
            <BookOpen className="h-4 w-4" /> Từ vựng
          </>
        }
        title={
          <>
            Mỗi ngày một <span className="text-pink">bộ từ</span> mới!
          </>
        }
        subtitle="Chọn một bộ từ có hình minh hoạ, học bằng flashcard rồi luyện lại với các mini-game siêu tốc."
        mascot="wave"
        mascotMessage={due > 0 ? `Có ${due} từ chờ ôn nè!` : "Chọn bộ từ nào ta?"}
      >
        <HeroPill>
          <Library className="h-4 w-4 text-pink" /> {sorted.length} bộ từ
        </HeroPill>
        <HeroPill>
          <CircleCheck className="h-4 w-4 text-success" /> {learnedTotal}/{wordTotal} từ đã học
        </HeroPill>
        <Link href="/learn/notebook" className="inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-line bg-surface px-3 text-sm font-extrabold shadow-brut-sm transition-transform hover:-translate-y-0.5">
          <NotebookPen className="h-4 w-4 text-pink" /> Sổ tay ({savedCount ?? 0})
        </Link>
      </PageHero>

      {due > 0 && (
        <Link
          href="/learn/review"
          className="card group relative flex items-center gap-4 overflow-hidden bg-gradient-to-r from-pink to-[#ff8fb8] p-5 text-white transition-transform hover:-translate-y-0.5"
        >
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-2 border-line bg-white text-pink shadow-brut-sm">
            <RotateCcw className="h-7 w-7 transition-transform duration-500 group-hover:-rotate-180" strokeWidth={2.5} />
          </span>
          <div className="flex-1">
            <p className="font-display text-xl font-extrabold">{due} từ đến hạn ôn tập</p>
            <p className="text-sm font-semibold text-white/90">Ôn đúng lúc sắp quên giúp nhớ lâu gấp nhiều lần.</p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-full border-2 border-line bg-white text-pink transition-transform group-hover:translate-x-1">
            <ArrowRight className="h-5 w-5" />
          </span>
        </Link>
      )}

      <Link href="/learn/lessons" className="group flex items-center gap-4 border-y-2 border-line/10 py-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-line bg-[#ece4ff] text-[#7a5cf0] dark:bg-[#2a2440] dark:text-[#b7a3ff]">
          <GraduationCap className="h-6 w-6" strokeWidth={2.4} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg font-extrabold group-hover:text-pink">Bài giảng</span>
          <span className="block text-sm font-semibold text-ink-soft">{lessonCount ?? 0} bài ngữ pháp, phát âm và giao tiếp ngắn gọn</span>
        </span>
        <ArrowRight className="h-5 w-5 text-muted transition-transform group-hover:translate-x-1" />
      </Link>

      {/* One swipeable shelf per library topic */}
      {topics.map((topic) => {
        const list = sorted.filter((d) => d.topic === topic);
        return (
          <section key={topic}>
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-xl font-extrabold tracking-tight">{topic}</h2>
              <span className="text-sm font-bold text-muted">{list.length} bộ</span>
            </div>
            <div className="-mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden">
              {list.map((deck) => {
                const tint = tintAt(sorted.indexOf(deck));
                const words = deck.vocabularies ?? [];
                const learned = words.filter((w) => byVocab.has(w.id)).length;
                const pics = words.filter((w) => w.image_url).slice(0, 4);
                return (
                  <Link
                    key={deck.id}
                    href={`/learn/${deck.slug}`}
                    className={cn("key-3d group flex w-[72%] shrink-0 snap-start flex-col overflow-hidden rounded-[1.4rem] sm:w-auto", tint.card)}
                  >
                    <div className={cn("relative flex h-28 items-center justify-center gap-1 overflow-hidden border-b-2 border-line", tint.art)}>
                      {pics.length ? (
                        pics.map((w, i) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={w.id}
                            src={w.image_url ?? ""}
                            alt=""
                            className="h-14 w-14 drop-shadow-[2px_3px_0_rgba(0,0,0,0.15)] transition-transform duration-300 group-hover:-translate-y-1"
                            style={{ rotate: `${(i - 1.5) * 8}deg` }}
                          />
                        ))
                      ) : (
                        <span className="text-5xl transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-6" aria-hidden>
                          {deck.emoji || "📚"}
                        </span>
                      )}
                      {pics.length > 0 && (
                        <span className="absolute left-3 top-3 grid h-9 w-9 place-items-center rounded-full border-2 border-line bg-surface text-pink" aria-hidden>
                          <DeckIcon id={deck.slug} />
                        </span>
                      )}
                      {words.length > 0 && learned === words.length && <span className="chip absolute right-3 top-3 bg-success text-xs text-white">Xong</span>}
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-[17px] font-extrabold leading-tight">{deck.title}</h3>
                        <LevelBadge level={deck.level} />
                      </div>
                      {deck.description && <p className="mt-1 line-clamp-2 flex-1 text-sm text-ink-soft">{deck.description}</p>}
                      <div className="mt-3">
                        <div className="mb-1 text-xs font-bold text-ink-soft">
                          {learned}/{words.length} từ đã học
                        </div>
                        <ProgressBar value={words.length ? learned / words.length : 0} className="h-2.5" label={`Tiến độ ${deck.title}`} />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
