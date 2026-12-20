import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ReviewSession } from "@/features/review/components/review-session";
import { getTalkLesson } from "@/features/review/lib/review-data";
import { ClientOnly, GameSkeleton } from "@/shared/components/client-only";
import { getUser } from "@/shared/supabase/server";
import { buttonClass } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Luyện lại lỗi vừa rồi" };

export default async function TalkLessonPage({ params }: { params: Promise<{ session: string }> }) {
  const { session } = await params;
  if (!z.uuid().safeParse(session).success) notFound();
  const user = await getUser();
  const items = await getTalkLesson(user!.id, session);

  return (
    <ClientOnly fallback={<GameSkeleton />}>
      <ReviewSession
        items={items}
        exitHref="/speak"
        refId="sau-cuoc-noi"
        empty={
          <div className="mx-auto max-w-md py-10 text-center">
            <h1 className="font-display text-3xl font-extrabold">Không còn lỗi nào để luyện</h1>
            <p className="mt-2 text-ink-soft">Lỗi của cuộc nói này đã được nhớ hoặc đã chuyển sang cuộc nói mới hơn.</p>
            <Link href="/speak/loi-sai" className={buttonClass("primary", "lg", "mt-6")}>
              Mở Sổ lỗi sai
            </Link>
          </div>
        }
      />
    </ClientOnly>
  );
}
