import type { Metadata } from "next";
import Link from "next/link";
import { getUser } from "@/shared/supabase/server";
import { getQuickSession } from "@/features/review/lib/review-data";
import { ReviewSession } from "@/features/review/components/review-session";
import { buttonClass } from "@/shared/ui/button";
import { ClientOnly, GameSkeleton } from "@/shared/components/client-only";

export const metadata: Metadata = { title: "Học 5 phút" };

export default async function QuickPage() {
  const user = await getUser();
  const items = await getQuickSession(user!.id);

  return (
    <ClientOnly fallback={<GameSkeleton />}>
      <ReviewSession
        items={items}
        quick
        exitHref="/home"
        refId="5-phut"
        empty={
          <div className="card mx-auto max-w-md p-10 text-center">
            <h1 className="font-display text-3xl font-extrabold">Chưa có bài để trộn</h1>
            <p className="mt-2 text-ink-soft">Chọn một bộ từ để học trước, lần sau Miu sẽ trộn bài 5 phút cho bạn.</p>
            <Link href="/learn" className={buttonClass("primary", "lg", "mt-6")}>
              Chọn bộ từ
            </Link>
          </div>
        }
      />
    </ClientOnly>
  );
}
