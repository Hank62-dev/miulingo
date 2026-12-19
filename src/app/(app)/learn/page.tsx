import type { Metadata } from "next";
import { LearnHero } from "@/features/shell/components/page-heroes";
import Link from "next/link";
import { ArrowRight, CircleCheck, GraduationCap, Library, NotebookPen, RotateCcw, Target } from "lucide-react";
import { createClient, getUser } from "@/shared/supabase/server";
import { nowIso } from "@/features/profile/lib/user-stats";
import { DeckShelves, type ShelfDeck } from "@/features/vocab/components/deck-shelves";
import { HeroLink, HeroStat } from "@/features/shell/components/page-hero";

export const metadata: Metadata = { title: "Từ vựng" };

const LEVEL_ORDER = { Beginner: 0, Intermediate: 1, Advanced: 2 } as Record<string, number>;

export default async function LearnPage({ searchParams }: PageProps<"/learn">) {
  const [user, supabase, sp] = await Promise.all([getUser(), createClient(), searchParams]);
  const now = nowIso();
  const [{ data: decks }, { count: lessonCount }, { data: progress }, { count: savedCount }, { count: dueNotes }, { count: dueMistakes }] = await Promise.all([
    // Admins can read drafts through RLS; the learner view shows only published decks and the learner's own.
    supabase
      .from("decks")
      .select("id, slug, title, description, emoji, level, topic, position, vocabularies(id)")
      .or(`is_public.eq.true,created_by.eq.${user!.id}`)
      .order("position")
      .order("created_at"),
    supabase.from("lessons").select("id", { count: "exact", head: true }).eq("is_public", true),
    supabase.from("user_vocab_progress").select("vocab_id, status, next_review_at, lapses, recent_correct").eq("user_id", user!.id),
    supabase.from("notebook_words").select("id", { count: "exact", head: true }).eq("user_id", user!.id),
    supabase.from("notebook_words").select("id", { count: "exact", head: true }).eq("user_id", user!.id).not("meaning_vi", "is", null).lte("next_review_at", now),
    supabase.from("speaking_mistakes").select("id", { count: "exact", head: true }).eq("user_id", user!.id).eq("mastered", false).lte("next_review_at", now),
  ]);

  const byVocab = new Map((progress ?? []).map((p) => [p.vocab_id, p]));
  const dueWords = (progress ?? []).filter((p) => p.next_review_at <= now).length;
  const due = dueWords + (dueNotes ?? 0) + (dueMistakes ?? 0);
  const dueParts = [
    dueWords > 0 && `${dueWords} từ đã học`,
    dueNotes && `${dueNotes} từ trong sổ tay`,
    dueMistakes && `${dueMistakes} câu từng nói sai`,
  ].filter(Boolean);
  const weak = (progress ?? []).filter((p) => p.lapses > 0 && p.recent_correct < 3).length;
  const sorted = [...(decks ?? [])].sort((a, b) => (LEVEL_ORDER[a.level] ?? 9) - (LEVEL_ORDER[b.level] ?? 9) || a.position - b.position);
  // Libraries ordered by size, so the richest shelves come first.
  const topics = [...new Set(sorted.map((d) => d.topic))].sort((a, b) => sorted.filter((d) => d.topic === b).length - sorted.filter((d) => d.topic === a).length);
  const wordTotal = sorted.reduce((n, d) => n + (d.vocabularies?.length ?? 0), 0);
  const learnedTotal = sorted.reduce((n, d) => n + (d.vocabularies ?? []).filter((w) => byVocab.has(w.id)).length, 0);
  const shelf: ShelfDeck[] = sorted.map((d, index) => {
    const words = d.vocabularies ?? [];
    return {
      id: d.id,
      slug: d.slug ?? d.id,
      title: d.title,
      description: d.description,
      emoji: d.emoji,
      level: d.level,
      topic: d.topic,
      index,
      wordCount: words.length,
      learned: words.filter((w) => byVocab.has(w.id)).length,
    };
  });

  return (
    <div className="space-y-8">
      <LearnHero mascotMessage={due > 0 ? `Có ${due} thẻ chờ ôn nè!` : "Chọn bộ từ nào ta?"}>
        <HeroStat>
          <Library className="h-4 w-4 text-pink" /> {sorted.length} bộ từ
        </HeroStat>
        <HeroStat>
          <CircleCheck className="h-4 w-4 text-success" /> {learnedTotal}/{wordTotal} từ đã học
        </HeroStat>
        <HeroLink href="/learn/notebook">
          <NotebookPen className="h-4 w-4 text-pink" /> Sổ tay ({savedCount ?? 0})
        </HeroLink>
      </LearnHero>

      {due > 0 && (
        <Link
          href="/learn/review"
          className="card group relative flex items-center gap-4 overflow-hidden bg-gradient-to-r from-pink to-[#ff8fb8] p-5 text-white transition-transform hover:-translate-y-0.5"
        >
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-2 border-line bg-white text-pink shadow-brut-sm">
            <RotateCcw className="h-7 w-7 transition-transform duration-500 group-hover:-rotate-180" strokeWidth={2.5} />
          </span>
          <div className="flex-1">
            <p className="font-display text-xl font-extrabold">{due} thẻ đến hạn ôn tập</p>
            <p className="text-sm font-semibold text-white/90">{dueParts.join(", ")}</p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-full border-2 border-line bg-white text-pink transition-transform group-hover:translate-x-1">
            <ArrowRight className="h-5 w-5" />
          </span>
        </Link>
      )}

      <nav aria-label="Lối tắt" className="grid gap-3 sm:grid-cols-2">
        {weak > 0 && (
          <Shortcut
            href="/learn/tu-yeu"
            icon={<Target className="h-6 w-6" strokeWidth={2.4} />}
            tone="bg-danger-soft text-danger"
            title="Luyện từ yếu"
            subtitle={`${weak} từ bạn hay sai, gom lại để luyện riêng`}
          />
        )}
        <Shortcut
          href="/learn/lessons"
          icon={<GraduationCap className="h-6 w-6" strokeWidth={2.4} />}
          tone="bg-[#ece4ff] text-[#7a5cf0] dark:bg-[#2a2440] dark:text-[#b7a3ff]"
          title="Bài giảng"
          subtitle={`${lessonCount ?? 0} bài ngữ pháp, phát âm và giao tiếp ngắn gọn`}
        />
      </nav>

      <DeckShelves decks={shelf} topics={topics} initialTopic={typeof sp["chu-de"] === "string" ? sp["chu-de"] : ""} />
    </div>
  );
}

/** A tappable row that reads as a button: raised tile, hover lift and a filled arrow. */
function Shortcut({ href, icon, tone, title, subtitle }: { href: string; icon: React.ReactNode; tone: string; title: string; subtitle: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-3xl bg-surface p-4 shadow-[0_1px_0_color-mix(in_srgb,var(--color-line)_60%,transparent),0_6px_18px_-10px_color-mix(in_srgb,var(--color-ink)_35%,transparent)] ring-1 ring-line/60 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_1px_0_color-mix(in_srgb,var(--color-line)_60%,transparent),0_12px_26px_-12px_color-mix(in_srgb,var(--color-ink)_45%,transparent)] active:translate-y-0 active:scale-[0.99]"
    >
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tone}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-extrabold leading-tight">{title}</span>
        <span className="mt-0.5 block text-sm font-semibold text-ink-soft">{subtitle}</span>
      </span>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-pink text-white shadow-[0_4px_12px_-4px_var(--color-pink)] transition-transform group-hover:translate-x-0.5">
        <ArrowRight className="h-5 w-5" strokeWidth={2.6} />
      </span>
    </Link>
  );
}
