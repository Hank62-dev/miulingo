"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import Link from "next/link";
import { ChevronDown, ClipboardCheck, RefreshCw, Target } from "lucide-react";
import { archivePlan } from "@/features/plan/actions";
import { gapItemsOf, shortDate, type PlanAnalysis, type PlanPrefs, type PlanTask } from "@/features/plan/lib/tasks";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { cn } from "@/shared/lib/utils";
import { JourneyBoard } from "./journey-board";
import { TaskRow } from "./task-row";
import { WeekReviewButton, WeekReviewNotes } from "./week-review";
import { GapDrafts } from "./gap-drafts";
import type { DraftStatus } from "@/features/plan/lib/plan-data";

type Props = {
  id: string;
  goal: string;
  prefs: PlanPrefs;
  analysis: PlanAnalysis;
  start: string;
  end: string;
  today: string;
  tasks: PlanTask[];
  /** A finished week waiting for Miu's look back. */
  reviewWeek: number | null;
  drafts: DraftStatus[];
  aiReady: boolean;
};

const LEVEL_VI: Record<string, string> = { Beginner: "Cơ bản", Intermediate: "Trung cấp", Advanced: "Nâng cao" };

/** The whole plan: Miu's reading of the learner, then week by week, day by day. */
export function PlanView({ id, goal, prefs, analysis, start, end, today, tasks, reviewWeek, drafts, aiReady }: Props) {
  const router = useRouter();
  const confirm = useConfirm();
  const [pending, startTransition] = useTransition();
  const done = tasks.filter((t) => t.done_at).length;
  const ratio = tasks.length ? done / tasks.length : 0;
  const currentWeek = tasks.find((t) => t.day >= today)?.week ?? prefs.weeks;

  const weeks = Array.from({ length: prefs.weeks }, (_, i) => {
    const list = tasks.filter((t) => t.week === i + 1);
    const days = [...new Set(list.map((t) => t.day))].map((day) => ({ day, tasks: list.filter((t) => t.day === day) }));
    return { n: i + 1, days, done: list.filter((t) => t.done_at).length, total: list.length, ...analysis.weeks[i] };
  });

  const restart = async () => {
    const ok = await confirm({
      title: "Làm lộ trình mới?",
      description: "Lộ trình hiện tại sẽ được cất đi, các việc chưa làm không hiện nữa. Bạn sẽ trả lời lại vài câu để Miu xếp lộ trình mới.",
      confirmLabel: "Làm mới",
      icon: RefreshCw,
    });
    if (!ok) return;
    startTransition(async () => {
      await archivePlan();
      router.refresh();
    });
  };

  return (
    <div className="space-y-10">
      {/* Goal and overall progress */}
      <section>
        <p className="flex items-center gap-1.5 font-display text-sm font-bold text-pink">
          <Target className="h-4 w-4" /> Mục tiêu của bạn
        </p>
        <h2 className="mt-1.5 max-w-3xl font-display text-2xl font-extrabold leading-snug sm:text-3xl">{goal}</h2>
        <p className="mt-2 font-semibold text-ink-soft">
          {shortDate(start)} đến {shortDate(end)} · {prefs.minutes} phút mỗi ngày, {prefs.weekdays.length} ngày một tuần
        </p>
        <div className="mt-4 max-w-md">
          <div className="flex items-baseline justify-between text-sm font-bold">
            <span className="text-ink-soft">Đã xong {done} việc</span>
            <span className="tabular">
              {Math.round(ratio * 100)}% của {tasks.length}
            </span>
          </div>
          <div className="mt-1.5 h-3 overflow-hidden rounded-full border-2 border-line bg-surface">
            <div className="h-full rounded-full bg-pink transition-[width] duration-500" style={{ width: `${ratio * 100}%` }} />
          </div>
        </div>
      </section>

      {reviewWeek && <WeekReviewButton week={reviewWeek} last={reviewWeek === prefs.weeks} />}

      <JourneyBoard key={id} planId={id} goal={goal} today={today} tasks={tasks} themes={analysis.weeks} />

      {/* Miu's reading */}
      <section className="grid gap-6 border-t-2 border-line/10 pt-8 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <h3 className="font-display text-xl font-extrabold">Miu nhận xét</h3>
          <p className="mt-2 font-semibold leading-relaxed text-ink-soft">{analysis.summary}</p>
          <p className="mt-3 text-sm font-bold text-ink-soft">
            Bắt đầu từ: <span className="text-ink">{LEVEL_VI[analysis.startLevel] ?? analysis.startLevel}</span>
            {analysis.placement && <span> · theo bài kiểm tra ({analysis.placement.overall})</span>}
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
          {analysis.strengths.length > 0 && (
            <div>
              <h4 className="font-display font-extrabold text-success">Bạn đang tốt ở</h4>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 font-semibold text-ink-soft">
                {analysis.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}
          {analysis.weaknesses.length > 0 && (
            <div>
              <h4 className="font-display font-extrabold text-pink">Cần luyện thêm</h4>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 font-semibold text-ink-soft">
                {analysis.weaknesses.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
        {analysis.gaps.length > 0 && <GapDrafts gaps={analysis.gaps} items={gapItemsOf(analysis, prefs.level)} drafts={drafts} aiReady={aiReady} />}
      </section>

      {/* Week by week */}
      <section className="border-t-2 border-line/10 pt-8">
        <h3 className="font-display text-xl font-extrabold">Lịch học</h3>
        <ol className="mt-4 space-y-3">
          {weeks.map((w) => {
            const past = w.n < currentWeek;
            return (
              <li key={w.n}>
                <details open={w.n === currentWeek} className="group rounded-3xl border-2 border-line/15 bg-surface open:border-line">
                  <summary className="flex cursor-pointer list-none items-center gap-4 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
                    <span
                      className={cn(
                        "grid h-11 w-11 shrink-0 place-items-center rounded-2xl font-display text-lg font-extrabold tabular",
                        w.n === currentWeek ? "bg-pink text-white" : past ? "bg-success/15 text-success" : "bg-surface-2 text-ink-soft",
                      )}
                    >
                      {w.n}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-lg font-extrabold leading-tight">{w.theme ?? `Tuần ${w.n}`}</span>
                      {w.goal && <span className="mt-0.5 block text-sm font-semibold text-ink-soft">{w.goal}</span>}
                    </span>
                    <span className="shrink-0 text-sm font-bold tabular text-muted">
                      {w.done}/{w.total}
                    </span>
                    <ChevronDown className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="space-y-4 px-4 pb-4 sm:px-5 sm:pb-5">
                    {analysis.reviews?.[w.n] && <WeekReviewNotes review={analysis.reviews[w.n]} nextWeek={w.n < prefs.weeks ? w.n + 1 : null} />}
                    {w.days.map((d) => (
                      <div key={d.day}>
                        <p className={cn("font-display text-sm font-extrabold", d.day === today ? "text-pink" : "text-ink-soft")}>
                          {shortDate(d.day)}
                          {d.day === today && " · Hôm nay"}
                          <span className="ml-2 font-bold text-muted">{d.tasks.reduce((s, t) => s + t.minutes, 0)} phút</span>
                        </p>
                        <ul className="divide-y-2 divide-line/5">
                          {d.tasks.map((t) => (
                            <TaskRow key={t.id} task={t} />
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t-2 border-line/10 pt-6">
        <Link href="/lo-trinh/kiem-tra" className="inline-flex items-center gap-2 font-display font-bold text-ink-soft hover:text-pink">
          <ClipboardCheck className="h-4 w-4" /> {analysis.placement ? "Kiểm tra lại trình độ" : "Kiểm tra trình độ"}
        </Link>
        <button
          type="button"
          onClick={restart}
          disabled={pending}
          className="inline-flex items-center gap-2 font-display font-bold text-ink-soft hover:text-pink disabled:opacity-50"
        >
          <RefreshCw className={cn("h-4 w-4", pending && "animate-spin")} /> Làm lộ trình mới
        </button>
      </div>
    </div>
  );
}
