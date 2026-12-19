"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CalendarSearch, Sparkles, ThumbsUp, Crosshair } from "lucide-react";
import { reviewPlanWeek } from "@/features/plan/actions";
import type { WeekReview } from "@/features/plan/lib/tasks";
import { Mascot } from "@/features/mascot/components/mascot";
import { useUser } from "@/features/shell/components/store-hydrator";
import { safeAction } from "@/shared/lib/safe-action";
import { cn } from "@/shared/lib/utils";

/** "Xem lại tuần N": Miu reads the week's results and re-plans the next one. */
export function WeekReviewButton({ week, last, compact, className }: { week: number; last: boolean; compact?: boolean; className?: string }) {
  const router = useRouter();
  const config = useUser()?.mascot;
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      setError(null);
      const r = await safeAction(reviewPlanWeek(week));
      if (!r.ok) return setError(r.error);
      router.refresh();
    });

  if (pending && !compact) {
    return (
      <div className={cn("flex items-center gap-4 rounded-3xl bg-[#f5f0ff] p-4 dark:bg-[#26213a]", className)} role="status">
        <Mascot mood="thinking" config={config} size={90} />
        <div>
          <p className="font-display text-lg font-extrabold">Miu đang xem lại tuần {week}…</p>
          <p className="text-sm font-semibold text-ink-soft">{last ? "Tổng kết cả lộ trình, mất chừng nửa phút." : `Đọc kết quả của bạn rồi xếp lại tuần ${week + 1}. Mất chừng nửa phút.`}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(!compact && "flex flex-wrap items-center gap-4 rounded-3xl bg-[#f5f0ff] p-4 dark:bg-[#26213a] sm:p-5", className)}>
      {!compact && (
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-display text-lg font-extrabold">
            <CalendarSearch className="h-5 w-5 text-[#7a5cf0] dark:text-[#b7a3ff]" /> {last ? "Lộ trình đã tới tuần cuối" : `Tuần ${week} đã xong`}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-ink-soft">
            {last ? "Miu tổng kết những gì bạn làm được và gợi ý bước tiếp theo." : `Miu nhận xét tuần ${week} và chỉnh tuần ${week + 1} cho hợp với bạn.`}
          </p>
        </div>
      )}
      <button
        type="button"
        onClick={run}
        disabled={pending}
        className={cn(
          "inline-flex items-center gap-2 rounded-2xl font-display font-extrabold disabled:opacity-60",
          compact ? "text-sm text-[#7a5cf0] hover:underline dark:text-[#b7a3ff]" : "key-3d h-12 bg-[#8b6cff] px-5 text-white",
        )}
      >
        <Sparkles className="h-4 w-4" /> {pending ? "Miu đang xem…" : `Xem lại tuần ${week}`}
      </button>
      {error && (
        <p role="alert" className="w-full text-sm font-bold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Miu's notes on a reviewed week, shown inside that week. */
export function WeekReviewNotes({ review, nextWeek }: { review: WeekReview; nextWeek: number | null }) {
  return (
    <div className="rounded-2xl bg-[#f5f0ff] p-4 dark:bg-[#26213a]">
      <p className="flex items-center gap-2 font-display font-extrabold">
        <Sparkles className="h-4 w-4 text-[#7a5cf0] dark:text-[#b7a3ff]" /> Miu xem lại tuần này
        <span className="ml-auto text-sm font-bold tabular text-muted">
          {review.done}/{review.total} việc
        </span>
      </p>
      <p className="mt-1.5 font-semibold leading-relaxed text-ink-soft">{review.summary}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {review.wins.length > 0 && (
          <div>
            <p className="flex items-center gap-1.5 text-sm font-extrabold text-success">
              <ThumbsUp className="h-4 w-4" /> Làm tốt
            </p>
            <ul className="mt-1 list-disc pl-5 text-sm font-semibold text-ink-soft">
              {review.wins.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}
        {review.focus.length > 0 && (
          <div>
            <p className="flex items-center gap-1.5 text-sm font-extrabold text-pink">
              <Crosshair className="h-4 w-4" /> Tập trung tiếp
            </p>
            <ul className="mt-1 list-disc pl-5 text-sm font-semibold text-ink-soft">
              {review.focus.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {review.adjusted && nextWeek && <p className="mt-3 text-sm font-bold text-[#7a5cf0] dark:text-[#b7a3ff]">Miu đã xếp lại tuần {nextWeek} theo nhận xét này.</p>}
    </div>
  );
}
