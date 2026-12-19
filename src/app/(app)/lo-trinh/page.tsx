import type { Metadata } from "next";
import { Map as MapIcon } from "lucide-react";
import { getUser } from "@/shared/supabase/server";
import { hasGemini } from "@/shared/ai/gemini";
import { PageHero } from "@/features/shell/components/page-hero";
import { todayVN } from "@/features/profile/lib/user-stats";
import { getActivePlan, getPlanDrafts, pendingReview } from "@/features/plan/lib/plan-data";
import { getLatestPlacement } from "@/features/plan/lib/placement-data";
import { PlanForm } from "@/features/plan/components/plan-form";
import { PlanView } from "@/features/plan/components/plan-view";

export const metadata: Metadata = { title: "Lộ trình" };
// Drafting a plan or a missing lesson is one long AI job that may need several models (see RACE in plan-ai.ts).
export const maxDuration = 120;

export default async function PlanPage() {
  const user = await getUser();
  const plan = user ? await getActivePlan(user.id) : null;
  const [drafts, placement] = await Promise.all([plan ? getPlanDrafts(plan.id) : [], !plan && user ? getLatestPlacement(user.id) : null]);

  return (
    <div className="space-y-8">
      <PageHero
        tint="lilac"
        eyebrow={
          <>
            <MapIcon className="h-4 w-4" /> Lộ trình học
          </>
        }
        title={plan ? "Lộ trình của bạn" : "Miu xếp lộ trình cho bạn"}
        subtitle={
          plan
            ? "Mỗi ngày vài việc nhỏ, bấm vào là học. Học xong bài nào, Miu tự đánh dấu bài đó."
            : "Kể Miu nghe bạn muốn gì và rảnh bao lâu. Miu xem bạn đã học những gì rồi chia bài trong app thành từng ngày."
        }
        mascot={plan ? "happy" : "wave"}
        mascotMessage={plan ? "Cố lên nha!" : "Bạn muốn giỏi gì?"}
      />
      {plan ? (
        <PlanView id={plan.id} goal={plan.goal} prefs={plan.prefs} analysis={plan.analysis} start={plan.start_date} end={plan.end_date} today={todayVN()} tasks={plan.tasks} reviewWeek={pendingReview(plan)} drafts={drafts} aiReady={hasGemini()} />
      ) : hasGemini() ? (
        <PlanForm placement={placement} />
      ) : (
        <p className="font-semibold text-ink-soft">Miu AI chưa được bật trên máy chủ nên chưa tạo được lộ trình.</p>
      )}
    </div>
  );
}
