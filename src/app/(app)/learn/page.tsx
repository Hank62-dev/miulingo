import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CircleCheck, Library, NotebookPen, RotateCcw } from "lucide-react";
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
  const [{ data: decks }, { data: progress }, { count: savedCount }] = await Promise.all([
    supabase.from("decks").select("id, slug, title, description, emoji, level, vocabularies(id, image_url)").order("created_at"),
    supabase.from("user_vocab_progress").select("vocab_id, status, next_review_at").eq("user_id", user!.id),
    supabase.from("notebook_words").select("id", { count: "exact", head: true }).eq("user_id", user!.id),
  ]);

  const now = nowIso();
  const byVocab = new Map((progress ?? []).map((p) => [p.vocab_id, p]));
  const due = (progress ?? []).filter((p) => p.next_review_at <= now).length;
  const sorted = [...(decks ?? [])].sort((a, b) => (LEVEL_ORDER[a.level] ?? 9) - (LEVEL_ORDER[b.level] ?? 9));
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

      <h2 className="font-display text-xl font-extrabold">Các bộ từ</h2>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((deck, i) => {
          const tint = tintAt(i);
          const words = deck.vocabularies ?? [];
          const learned = words.filter((w) => byVocab.has(w.id)).length;
          const mastered = words.filter((w) => byVocab.get(w.id)?.status === "mastered").length;
          return (
            <Link
              key={deck.id}
              href={`/learn/${deck.slug}`}
              className={cn("card group flex flex-col overflow-hidden transition-transform hover:-translate-y-1 hover:shadow-brut-lg", tint.card)}
            >
              <div className={cn("bg-dots relative flex h-36 items-center justify-center gap-1 overflow-hidden border-b-2 border-line", tint.art)}>
                {words.slice(0, 4).map((w, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={w.id}
                    src={w.image_url ?? ""}
                    alt=""
                    className="h-16 w-16 drop-shadow-[2px_3px_0_rgba(0,0,0,0.15)] transition-transform duration-300 group-hover:-translate-y-1"
                    style={{ rotate: `${(i - 1.5) * 8}deg`, transitionDelay: `${i * 40}ms` }}
                  />
                ))}
                <span className="absolute left-3 top-3 grid h-10 w-10 place-items-center rounded-full border-2 border-line bg-surface text-pink shadow-brut-sm" aria-hidden>
                  <DeckIcon id={deck.slug} />
                </span>
                {words.length > 0 && learned === words.length && (
                  <span className="chip absolute right-3 top-3 bg-success text-xs text-white">Hoàn thành</span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-lg font-extrabold leading-tight">{deck.title}</h2>
                  <LevelBadge level={deck.level} />
                </div>
                <p className="mt-1.5 flex-1 text-sm text-ink-soft">{deck.description}</p>
                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-xs font-bold text-ink-soft">
                    <span>
                      {learned}/{words.length} từ đã học
                    </span>
                    {mastered > 0 && <span className="text-success">{mastered} thuộc lòng</span>}
                  </div>
                  <ProgressBar value={words.length ? learned / words.length : 0} className="h-3" label={`Tiến độ ${deck.title}`} />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
