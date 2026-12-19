import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getDeck, getWeakDeck, WEAK_MIN, WEAK_SLUG } from "@/features/vocab/lib/decks";
import { createClient, getUser } from "@/shared/supabase/server";
import { GAME_MODES, type GameMode, type ReviewCard } from "@/features/vocab/lib/vocab";
import { ReviewSession } from "@/features/review/components/review-session";
import { SpeedMatchGame } from "@/features/vocab/games/speed-match-game";
import { AudioSniperGame } from "@/features/vocab/games/audio-sniper-game";
import { ClozeGame } from "@/features/vocab/games/cloze-game";
import { DictationGame } from "@/features/vocab/games/dictation-game";
import { MixGame } from "@/features/vocab/games/mix-game";
import { ClientOnly, GameSkeleton } from "@/shared/components/client-only";

export async function generateMetadata({ params }: PageProps<"/learn/[slug]/[mode]">): Promise<Metadata> {
  const { slug, mode } = await params;
  const deck = slug === WEAK_SLUG ? { title: "Từ yếu" } : await getDeck(slug);
  const m = GAME_MODES.find((g) => g.id === mode);
  return { title: m && deck ? `${m.title} · ${deck.title}` : "Học từ vựng" };
}

export default async function GamePage({ params }: PageProps<"/learn/[slug]/[mode]">) {
  const { slug, mode } = await params;
  const deck = slug === WEAK_SLUG ? await getWeakDeck((await getUser())!.id) : await getDeck(slug);
  if (!deck || !GAME_MODES.some((g) => g.id === mode)) notFound();
  if (slug === WEAK_SLUG && deck.words.length < WEAK_MIN) redirect(`/learn/${WEAK_SLUG}`);
  const exitHref = `/learn/${deck.slug}`;
  const refId = deck.slug ?? undefined;
  const words = deck.words;

  return <ClientOnly fallback={<GameSkeleton />}>{await renderGame(mode as GameMode)}</ClientOnly>;

  async function renderGame(m: GameMode) {
    switch (m) {
      case "flashcard": {
        const [user, supabase] = await Promise.all([getUser(), createClient()]);
        const { data: progress } = await supabase
          .from("user_vocab_progress")
          .select("vocab_id, repetition, interval_days, ease_factor")
          .eq("user_id", user!.id)
          .in("vocab_id", words.map((w) => w.id));
        const p = new Map((progress ?? []).map((r) => [r.vocab_id, r]));
        const cards: ReviewCard[] = words.map((w) => ({
          ...w,
          repetition: p.get(w.id)?.repetition ?? 0,
          intervalDays: p.get(w.id)?.interval_days ?? 0,
          easeFactor: p.get(w.id)?.ease_factor ?? 2.5,
        }));
        return <ReviewSession items={cards.map((card) => ({ kind: "word" as const, id: card.id, card }))} exitHref={exitHref} refId={refId} />;
      }
      case "speed-match":
        return <SpeedMatchGame words={words} exitHref={exitHref} refId={refId} />;
      case "audio-sniper":
        return <AudioSniperGame words={words} exitHref={exitHref} refId={refId} />;
      case "cloze":
        return <ClozeGame words={words} exitHref={exitHref} refId={refId} />;
      case "dictation":
        return <DictationGame words={words} exitHref={exitHref} refId={refId} />;
      case "mix":
        return <MixGame words={words} exitHref={exitHref} refId={refId} />;
    }
  }
}
