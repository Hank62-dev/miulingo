"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { approveDraft, rejectDraft } from "@/features/admin/draft-actions";
import { Btn, LEVEL_VI, useAdminAction } from "@/features/admin/components/ui";
import { LessonMarkdown } from "@/features/lessons/components/markdown";
import { GAP_KIND_LABEL, type GapKind } from "@/features/plan/lib/tasks";

export type DraftRow = {
  id: string;
  kind: GapKind;
  level: string;
  title: string;
  gap: string;
  payload: unknown;
  created_at: string;
};

type Word = { word: string; phonetic?: string; meaning_vi: string; example_en?: string };
type Line = { speaker?: string; en: string; vi?: string };

/** One AI draft waiting for review: what the learner's plan asked for, a preview, and the decision. */
export function DraftReview({ draft }: { draft: DraftRow }) {
  const router = useRouter();
  const { pending, exec } = useAdminAction();
  const approve = (publish: boolean) =>
    exec(
      () => approveDraft(draft.id, publish),
      publish ? "Đã duyệt và đăng. Bài sẽ vào lộ trình của học viên." : "Đã duyệt. Sửa xong thì bật hiện để bài vào lộ trình.",
      (d) => (publish ? router.refresh() : d?.href && router.push(d.href)),
    );

  return (
    <article className="rounded-3xl border-2 border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold text-pink">
            {GAP_KIND_LABEL[draft.kind]} · {LEVEL_VI[draft.level] ?? draft.level}
          </p>
          <h2 className="mt-0.5 font-display text-xl font-extrabold leading-tight">{draft.title}</h2>
          <p className="mt-1 text-sm font-semibold text-ink-soft">Lộ trình cần: {draft.gap}</p>
        </div>
        <p className="text-xs font-bold text-muted">{new Date(draft.created_at).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}</p>
      </div>

      <details className="group mt-3 rounded-2xl bg-surface-2 open:bg-transparent open:ring-2 open:ring-line/10">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-extrabold [&::-webkit-details-marker]:hidden">
          Xem nội dung <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="max-h-[28rem] overflow-y-auto px-4 pb-4">
          <Preview kind={draft.kind} payload={draft.payload} />
        </div>
      </details>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Btn tone="pink" busy={pending} onClick={() => approve(true)}>
          Duyệt và đăng
        </Btn>
        <Btn busy={pending} onClick={() => approve(false)}>
          Duyệt, sửa trước
        </Btn>
        <Btn tone="ghost" disabled={pending} onClick={() => exec(() => rejectDraft(draft.id), "Đã bỏ bản nháp.", () => router.refresh())}>
          Không duyệt
        </Btn>
      </div>
    </article>
  );
}

function Preview({ kind, payload }: { kind: GapKind; payload: unknown }) {
  const p = (payload ?? {}) as Record<string, unknown>;
  if (kind === "deck") {
    const words = (Array.isArray(p.words) ? p.words : []) as Word[];
    return (
      <table className="w-full text-left text-sm">
        <thead className="text-xs font-extrabold text-muted">
          <tr>
            <th className="py-1.5 pr-3">Từ</th>
            <th className="py-1.5 pr-3">Nghĩa</th>
            <th className="hidden py-1.5 sm:table-cell">Ví dụ</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/10 font-semibold">
          {words.map((w) => (
            <tr key={w.word}>
              <td className="py-1.5 pr-3 align-top">
                <span className="font-bold">{w.word}</span> <span className="text-muted">{w.phonetic}</span>
              </td>
              <td className="py-1.5 pr-3 align-top">{w.meaning_vi}</td>
              <td className="hidden py-1.5 align-top text-ink-soft sm:table-cell">{w.example_en}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  if (kind === "lesson") {
    return (
      <div>
        {typeof p.summary === "string" && <p className="mb-3 font-semibold text-ink-soft">{p.summary}</p>}
        <LessonMarkdown source={String(p.body ?? "")} />
      </div>
    );
  }
  if (kind === "speak") {
    const missions = (Array.isArray(p.mission) ? p.mission : []) as string[];
    return (
      <dl className="space-y-2 text-sm font-semibold">
        <div>
          <dt className="font-extrabold">AI đóng vai</dt>
          <dd className="text-ink-soft">{String(p.role ?? "")}</dd>
        </div>
        <div>
          <dt className="font-extrabold">Bối cảnh</dt>
          <dd className="text-ink-soft">{String(p.setting ?? "")}</dd>
        </div>
        <div>
          <dt className="font-extrabold">Nhiệm vụ</dt>
          <dd>
            <ol className="list-decimal pl-5 text-ink-soft">
              {missions.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ol>
          </dd>
        </div>
        <div>
          <dt className="font-extrabold">Câu mở đầu</dt>
          <dd className="text-ink-soft">
            {String(p.opening_en ?? "")} <span className="text-muted">({String(p.opening_vi ?? "")})</span>
          </dd>
        </div>
      </dl>
    );
  }
  const lines = (Array.isArray(p.lines) ? p.lines : []) as Line[];
  return (
    <ol className="space-y-2 text-sm">
      {lines.map((l, i) => (
        <li key={i}>
          <span className="font-extrabold">{l.speaker}: </span>
          <span className="font-semibold">{l.en}</span>
          {l.vi && <span className="block font-semibold text-muted">{l.vi}</span>}
        </li>
      ))}
    </ol>
  );
}
