import type { Metadata } from "next";
import { LearnHero } from "@/components/page-heroes";
import Link from "next/link";
import { ArrowRight, CircleCheck, GraduationCap, Library, NotebookPen, RotateCcw, Target } from "lucide-react";
import { createClient, getUser } from "@/lib/supabase/server";
import { nowIso } from "@/lib/data";
import { DeckShelves, type ShelfDeck } from "@/components/learn/deck-shelves";
import { HeroPill } from "@/components/ui/page-hero";

export const metadata: Metadata = { title: "Từ vựng" };

const LEVEL_ORDER = { Beginner: 0, Intermediate: 1, Advanced: 2 } as Record<string, number>;

export default async function LearnPage({ searchParams }: PageProps<"/learn">) {
  const [user, supabase, sp] = await Promise.all([getUser(), createClient(), searchParams]);
  const [{ data: decks }, { count: lessonCount }, { data: progress }, { count: savedCount }] = await Promise.all([
    // Admins can read drafts through RLS; the learner view shows only published decks and the learner's own.
    supabase
      .from("decks")
      .select("id, slug, title, description, emoji, level, topic, position, vocabularies(id, image_url)")
      .or(`is_public.eq.true,created_by.eq.${user!.id}`)
      .order("position")
      .order("created_at"),
    supabase.from("lessons").select("id", { count: "exact", head: true }).eq("is_public", true),
    supabase.from("user_vocab_progress").select("vocab_id, status, next_review_at, lapses, recent_correct").eq("user_id", user!.id),
    supabase.from("notebook_words").select("id", { count: "exact", head: true }).eq("user_id", user!.id),
  ]);

  const now = nowIso();
  const byVocab = new Map((progress ?? []).map((p) => [p.vocab_id, p]));
  const due = (progress ?? []).filter((p) => p.next_review_at <= now).length;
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
      pics: words.flatMap((w) => (w.image_url ? [{ id: w.id, url: w.image_url }] : [])).slice(0, 4),
    };
  });

  return (
    <div className="space-y-8">
      <LearnHero mascotMessage={due > 0 ? `Có ${due} từ chờ ôn nè!` : "Chọn bộ từ nào ta?"}>
        <HeroPill>
          <Library className="h-4 w-4 text-pink" /> {sorted.length} bộ từ
        </HeroPill>
        <HeroPill>
          <CircleCheck className="h-4 w-4 text-success" /> {learnedTotal}/{wordTotal} từ đã học
        </HeroPill>
        <Link href="/learn/notebook" className="inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-line bg-surface px-3 text-sm font-extrabold shadow-brut-sm transition-transform hover:-translate-y-0.5">
          <NotebookPen className="h-4 w-4 text-pink" /> Sổ tay ({savedCount ?? 0})
        </Link>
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
            <p className="font-display text-xl font-extrabold">{due} từ đến hạn ôn tập</p>
            <p className="text-sm font-semibold text-white/90">Ôn đúng lúc sắp quên giúp nhớ lâu gấp nhiều lần.</p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-full border-2 border-line bg-white text-pink transition-transform group-hover:translate-x-1">
            <ArrowRight className="h-5 w-5" />
          </span>
        </Link>
      )}

      {weak > 0 && (
        <Link href="/learn/tu-yeu" className="group flex items-center gap-4 border-t-2 border-line/10 pt-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-line bg-danger-soft text-danger">
            <Target className="h-6 w-6" strokeWidth={2.4} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg font-extrabold group-hover:text-pink">Luyện từ yếu</span>
            <span className="block text-sm font-semibold text-ink-soft">{weak} từ bạn hay trả lời sai, gom lại để luyện riêng</span>
          </span>
          <ArrowRight className="h-5 w-5 text-muted transition-transform group-hover:translate-x-1" />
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

      <DeckShelves decks={shelf} topics={topics} initialTopic={typeof sp["chu-de"] === "string" ? sp["chu-de"] : ""} />
    </div>
  );
}
