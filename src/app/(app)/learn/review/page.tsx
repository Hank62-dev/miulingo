import type { Metadata } from "next";
import Link from "next/link";
import { getUser } from "@/shared/supabase/server";
import { getReviewSession } from "@/features/review/lib/review-data";
import { ReviewSession } from "@/features/review/components/review-session";
import { Mascot } from "@/features/mascot/components/mascot";
import { buttonClass } from "@/shared/ui/button";
import { ClientOnly, GameSkeleton } from "@/shared/components/client-only";

export const metadata: Metadata = { title: "Ôn tập" };

export default async function ReviewPage() {
  const user = await getUser();
  const items = await getReviewSession(user!.id);

  return (
    <ClientOnly fallback={<GameSkeleton />}>
      <ReviewSession
        items={items}
        exitHref="/learn"
        refId="review"
        empty={
          <div className="card mx-auto flex max-w-md flex-col items-center p-10 text-center">
            <Mascot mood="happy" size={140} />
            <h1 className="mt-4 font-display text-3xl font-extrabold">Không còn gì cần ôn!</h1>
            <p className="mt-2 text-ink-soft">Từ đã học, từ trong sổ tay và câu từng nói sai đều ôn xong rồi. Học thêm bộ mới để mở rộng vốn từ nhé.</p>
            <Link href="/learn" className={buttonClass("primary", "lg", "mt-6")}>
              Học bộ từ mới
            </Link>
          </div>
        }
      />
    </ClientOnly>
  );
}
