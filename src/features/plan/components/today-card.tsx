"use client";

import Link from "next/link";
import { ArrowRight, CalendarCheck, Map as MapIcon, PartyPopper } from "lucide-react";
import { shortDate } from "@/features/plan/lib/tasks";
import type { TodayPlan } from "@/features/plan/lib/plan-data";
import { cn } from "@/shared/lib/utils";
import { TaskRow } from "./task-row";
import { WeekReviewButton } from "./week-review";

/** Top of the home page: what the plan says to study today. */
export function TodayCard({ plan, className }: { plan: TodayPlan; className?: string }) {
  if (plan.state !== "active") {
    const ended = plan.state === "ended";
    return (
      <Link
        href="/lo-trinh"
        className={cn("group flex items-center gap-4 rounded-3xl border-2 border-dashed border-pink/50 bg-pink-faint/60 p-4 hover:border-pink dark:bg-white/[0.03] sm:p-5", className)}
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-pink text-white">
          {ended ? <PartyPopper className="h-6 w-6" /> : <MapIcon className="h-6 w-6" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg font-extrabold">{ended ? "Bạn đã đi hết lộ trình!" : "Tạo lộ trình học"}</span>
          <span className="block text-sm font-semibold text-ink-soft">
            {ended ? "Kiểm tra lại trình độ để xem bạn tiến bộ, rồi làm lộ trình tiếp theo." : "Kể Miu nghe mục tiêu của bạn, Miu xếp bài cho từng ngày."}
          </span>
        </span>
        <ArrowRight className="h-5 w-5 shrink-0 text-pink transition-transform group-hover:translate-x-1" />
      </Link>
    );
  }

  const left = plan.tasks.filter((t) => !t.done_at);
  const minutes = left.reduce((s, t) => s + t.minutes, 0);
  const allDone = plan.tasks.length > 0 && left.length === 0;

  return (
    <section className={cn("rounded-3xl border-2 border-line bg-surface p-4 shadow-brut sm:p-5", className)} aria-labelledby="today-plan">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="today-plan" className="flex items-center gap-2 font-display text-xl font-extrabold">
            <CalendarCheck className="h-5 w-5 text-pink" /> Hôm nay học gì
          </h2>
          <p className="mt-0.5 text-sm font-semibold text-ink-soft">
            {plan.weekTheme ? `${plan.weekTheme} · ` : ""}
            {plan.tasks.length === 0
              ? "Hôm nay là ngày nghỉ"
              : allDone
                ? "Xong hết việc hôm nay rồi!"
                : `Còn ${left.length} việc, khoảng ${minutes} phút`}
          </p>
        </div>
        <Link href="/lo-trinh" className="shrink-0 text-sm font-bold text-pink hover:underline">
          Cả lộ trình
        </Link>
      </div>

      {plan.tasks.length > 0 && (
        <ul className="mt-2 divide-y-2 divide-line/5">
          {plan.tasks.map((t) => (
            <TaskRow key={t.id} task={t} />
          ))}
        </ul>
      )}

      {plan.tasks.length === 0 && plan.nextDay && (
        <p className="mt-3 font-semibold text-ink-soft">
          Buổi học tiếp theo: <span className="font-bold text-ink">{shortDate(plan.nextDay)}</span>. Muốn học thêm thì ôn từ hoặc nghe một bài nhé.
        </p>
      )}

      {plan.behind.length > 0 && (
        <div className="mt-3 border-t-2 border-line/10 pt-3">
          <p className="text-sm font-extrabold text-[#d9822b] dark:text-[#ffbf6b]">Còn lại từ hôm trước</p>
          <ul className="divide-y-2 divide-line/5">
            {plan.behind.map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
          </ul>
        </div>
      )}

      {plan.reviewWeek && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-[#f5f0ff] px-4 py-3 dark:bg-[#26213a]">
          <p className="text-sm font-bold">Tuần {plan.reviewWeek} xong rồi! Miu nhận xét và chỉnh tuần sau cho bạn nhé.</p>
          <WeekReviewButton week={plan.reviewWeek} last={false} compact />
        </div>
      )}

      <p className="mt-3 text-xs font-bold text-muted">
        Lộ trình: {plan.done}/{plan.total} việc. Học xong một bài là Miu tự đánh dấu.
      </p>
    </section>
  );
}
