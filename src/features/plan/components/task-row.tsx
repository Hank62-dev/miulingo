"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { BookOpen, Check, Clapperboard, Dumbbell, GraduationCap, MessageCircleHeart, RotateCcw, type LucideIcon } from "lucide-react";
import { setTaskDone } from "@/features/plan/actions";
import { shortDate, taskHref, type PlanTask, type TaskKind } from "@/features/plan/lib/tasks";
import { cn } from "@/shared/lib/utils";

export const KIND_LOOK: Record<TaskKind, { icon: LucideIcon; tint: string; label: string }> = {
  review: { icon: RotateCcw, tint: "bg-pink-faint text-pink", label: "Ôn tập" },
  weak: { icon: Dumbbell, tint: "bg-[#fff0d6] text-[#d9822b] dark:bg-[#3a2e16] dark:text-[#ffbf6b]", label: "Từ yếu" },
  deck: { icon: BookOpen, tint: "bg-pink-faint text-pink", label: "Từ vựng" },
  lesson: { icon: GraduationCap, tint: "bg-[#efe6ff] text-[#7a5cf0] dark:bg-[#2a2440] dark:text-[#b7a3ff]", label: "Bài giảng" },
  video: { icon: Clapperboard, tint: "bg-[#e6f3ff] text-[#2f7fd8] dark:bg-[#1c2a3a] dark:text-[#8cc4ff]", label: "Nghe" },
  speak: { icon: MessageCircleHeart, tint: "bg-[#dcf7ec] text-[#1a9a6b] dark:bg-[#1c3329] dark:text-[#6fe0b4]", label: "Nói" },
};

/** One task: tap the text to open it, tap the circle to tick it off by hand. */
export function TaskRow({ task, className }: { task: PlanTask; className?: string }) {
  const [done, setDone] = useOptimistic(Boolean(task.done_at));
  const [, start] = useTransition();
  const look = KIND_LOOK[task.kind];
  const Icon = look.icon;
  const toggle = () =>
    start(async () => {
      setDone(!done);
      await setTaskDone(task.id, !done);
    });

  return (
    <li className={cn("flex items-center gap-3 py-2.5", className)}>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={done}
        aria-label={done ? `Bỏ đánh dấu: ${task.title}` : `Đánh dấu xong: ${task.title}`}
        className={cn(
          "grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition-colors",
          done ? "border-success bg-success text-white" : "border-line/40 hover:border-pink",
        )}
      >
        {done && <Check className="h-4 w-4" strokeWidth={3} />}
      </button>
      <Link href={taskHref(task)} className="group flex min-w-0 flex-1 items-center gap-3">
        <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", look.tint)} aria-hidden>
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate font-bold group-hover:text-pink", done && "text-muted line-through decoration-2")}>{task.title}</span>
          {(task.note || task.moved_from) && (
            <span className="block truncate text-sm font-semibold text-ink-soft">
              {task.moved_from && <span className="mr-1.5 font-bold text-[#d9822b] dark:text-[#ffbf6b]">Dời từ {shortDate(task.moved_from)}</span>}
              {task.note}
            </span>
          )}
        </span>
        <span className="shrink-0 text-sm font-bold tabular text-muted">{task.minutes}′</span>
      </Link>
    </li>
  );
}
