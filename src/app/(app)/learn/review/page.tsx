import type { Metadata } from "next";
import Link from "next/link";
import { createClient, getUser } from "@/shared/supabase/server";
import { nowIso } from "@/features/profile/lib/user-stats";
import { VOCAB_COLUMNS, type ReviewCard, type Vocab } from "@/features/vocab/lib/vocab";
import { FlashcardGame } from "@/features/vocab/games/flashcard-game";
import { Mascot } from "@/features/mascot/components/mascot";
import { buttonClass } from "@/shared/ui/button";
import { ClientOnly, GameSkeleton } from "@/shared/components/client-only";

export const metadata: Metadata = { title: "Ôn tập" };

const SESSION_SIZE = 20;

export default async function ReviewPage() {
  const [user, supabase] = await Promise.all([getUser(), createClient()]);
  const { data } = await supabase
    .from("user_vocab_progress")
    .select(`repetition, interval_days, ease_factor, vocabularies(${VOCAB_COLUMNS})`)
    .eq("user_id", user!.id)
    .lte("next_review_at", nowIso())
    .order("next_review_at")
    .limit(SESSION_SIZE);

  const cards: ReviewCard[] = (data ?? [])
    .filter((r) => r.vocabularies)
    .map((r) => ({
      ...(r.vocabularies as unknown as Vocab),
      repetition: r.repetition,
      intervalDays: r.interval_days,
      easeFactor: r.ease_factor,
    }));

  if (cards.length === 0) {
    return (
      <div className="card mx-auto flex max-w-md flex-col items-center p-10 text-center">
        <Mascot mood="happy" size={140} />
        <h1 className="mt-4 font-display text-3xl font-extrabold">Không còn từ nào cần ôn!</h1>
        <p className="mt-2 text-ink-soft">Bạn đã ôn hết từ đến hạn. Học thêm bộ mới để mở rộng vốn từ nhé.</p>
        <Link href="/learn" className={buttonClass("primary", "lg", "mt-6")}>
          Học bộ từ mới
        </Link>
      </div>
    );
  }

  return (
    <ClientOnly fallback={<GameSkeleton />}>
      <FlashcardGame cards={cards} exitHref="/learn" refId="review" />
    </ClientOnly>
  );
}
