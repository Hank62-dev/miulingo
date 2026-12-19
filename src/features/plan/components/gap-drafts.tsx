"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CheckCircle2, Clock, Loader2, Sparkles, TriangleAlert, XCircle } from "lucide-react";
import { draftGap } from "@/features/plan/actions";
import { GAP_KIND_LABEL, type GapItem } from "@/features/plan/lib/tasks";
import type { DraftStatus } from "@/features/plan/lib/plan-data";
import { safeAction } from "@/shared/lib/safe-action";
import { cn } from "@/shared/lib/utils";

/** What the plan needs that the app lacks, with a way to have Miu write it. */
export function GapDrafts({ gaps, items, drafts, aiReady }: { gaps: string[]; items?: GapItem[]; drafts: DraftStatus[]; aiReady: boolean }) {
  const canDraft = Boolean(items?.length) && aiReady;
  return (
    <div className="flex gap-3 rounded-2xl bg-[#fff7e8] p-4 dark:bg-[#2e2718] lg:col-span-2">
      <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#d9822b]" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">App chưa có bài cho phần này</p>
        <ul className="mt-2 space-y-2">
          {(items ?? gaps.map((text) => ({ text }) as Partial<GapItem> & { text: string })).map((g, i) => (
            <GapRow key={i} index={i} gap={g} draft={drafts.find((d) => d.gapIndex === i)} canDraft={canDraft && Boolean(g.kind)} />
          ))}
        </ul>
        {canDraft && (
          <p className="mt-3 text-xs font-semibold text-ink-soft">
            Mỗi lần soạn dùng 1 lượt Miu AI. Bản nháp cần được duyệt trong trang quản trị rồi mới vào lộ trình của bạn.
          </p>
        )}
      </div>
    </div>
  );
}

function GapRow({ index, gap, draft, canDraft }: { index: number; gap: Partial<GapItem> & { text: string }; draft?: DraftStatus; canDraft: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      setError(null);
      const r = await safeAction(draftGap(index));
      if (!r.ok) return setError(r.error);
      router.refresh();
    });

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="min-w-0 flex-1 text-sm font-semibold text-ink-soft">
        {gap.kind && <span className="mr-1.5 font-bold text-ink">{GAP_KIND_LABEL[gap.kind]}:</span>}
        {gap.text}
      </span>
      {draft ? (
        <DraftBadge draft={draft} />
      ) : canDraft ? (
        <button
          type="button"
          onClick={run}
          disabled={pending}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border-2 border-line bg-surface px-3 text-sm font-extrabold hover:border-pink hover:text-pink disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {pending ? "Miu đang soạn…" : "Để Miu soạn"}
        </button>
      ) : null}
      {error && (
        <p role="alert" className="w-full text-sm font-bold text-danger">
          {error}
        </p>
      )}
    </li>
  );
}

function DraftBadge({ draft }: { draft: DraftStatus }) {
  const view =
    draft.status === "pending"
      ? { icon: Clock, text: "Chờ duyệt", tone: "text-[#d9822b] dark:text-[#ffbf6b]" }
      : draft.status === "rejected"
        ? { icon: XCircle, text: "Không được duyệt", tone: "text-muted" }
        : draft.scheduled
          ? { icon: CheckCircle2, text: "Đã vào lộ trình", tone: "text-success" }
          : { icon: Clock, text: "Đã duyệt, chờ đăng", tone: "text-[#7a5cf0] dark:text-[#b7a3ff]" };
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 text-sm font-extrabold", view.tone)} title={draft.title}>
      <view.icon className="h-4 w-4" /> {view.text}
    </span>
  );
}
