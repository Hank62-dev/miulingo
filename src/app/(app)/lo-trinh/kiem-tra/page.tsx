import type { Metadata } from "next";
import { ClipboardCheck } from "lucide-react";
import { getUser } from "@/shared/supabase/server";
import { hasGemini } from "@/shared/ai/gemini";
import { PageHero } from "@/features/shell/components/page-hero";
import { getActivePlan } from "@/features/plan/lib/plan-data";
import { getLatestPlacement } from "@/features/plan/lib/placement-data";
import { PlacementTest } from "@/features/plan/components/placement-test";

export const metadata: Metadata = { title: "Kiểm tra trình độ" };
// The speaking part is one AI call on a short recording.
export const maxDuration = 60;

export default async function PlacementPage() {
  const user = await getUser();
  const [previous, plan] = user ? await Promise.all([getLatestPlacement(user.id), getActivePlan(user.id)]) : [null, null];
  return (
    <div className="space-y-8">
      <PageHero
        tint="lilac"
        eyebrow={
          <>
            <ClipboardCheck className="h-4 w-4" /> Kiểm tra đầu vào
          </>
        }
        title={previous ? "Xem bạn tiến bộ đến đâu" : "Bạn đang ở trình độ nào?"}
        subtitle="Vài phút trắc nghiệm từ vựng, ngữ pháp, nghe và một câu nói ngắn. Miu dùng kết quả để xếp bài vừa sức bạn."
        mascot="thinking"
        mascotMessage="Làm thật lòng nha!"
      />
      <PlacementTest previous={previous} hasPlan={Boolean(plan)} aiReady={hasGemini()} />
    </div>
  );
}
