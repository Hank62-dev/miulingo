import Link from "next/link";
import { ChevronLeft, ChevronRight, FilePlus2, FilePen, FileX2, FileUp, Sparkles } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { EmptyState } from "./ui";

export const AUDIT_PAGE_SIZE = 25;

const ICON = { create: FilePlus2, update: FilePen, delete: FileX2, import: FileUp, generate: Sparkles } as const;
const VERB: Record<string, string> = { create: "Tạo", update: "Sửa", delete: "Xoá", import: "Nhập", generate: "AI phân tích" };
const ENTITY: Record<string, string> = {
  deck: "bộ từ",
  deck_words: "từ trong bộ",
  word: "từ",
  vocabulary: "từ vựng",
  video: "video",
  dialogue: "hội thoại",
  scenario: "tình huống",
  lesson: "bài giảng",
  content_draft: "bản nháp AI",
  activation: "mã kích hoạt",
  account: "tài khoản",
  security_alerts: "báo qua Discord",
};

type Row = { id: number; action: string; entity: string; summary: string | null; created_at: string };

export function AuditList({ rows }: { rows: Row[] }) {
  if (!rows.length) return <EmptyState title="Chưa có thay đổi nào">Mọi thao tác thêm, sửa, xoá nội dung sẽ được ghi lại ở đây.</EmptyState>;
  return (
    <ul className="mt-2 divide-y-2 divide-line/10">
      {rows.map((r) => {
        const Icon = ICON[r.action as keyof typeof ICON] ?? FilePen;
        return (
          <li key={r.id} className="flex items-start gap-3 py-3">
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-ink-soft" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">
                {VERB[r.action] ?? r.action} {ENTITY[r.entity] ?? r.entity}
                {r.summary && <span className="font-semibold text-ink-soft">: {r.summary}</span>}
              </p>
            </div>
            <time className="shrink-0 text-xs font-semibold text-muted" dateTime={r.created_at}>
              {new Date(r.created_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" })}
            </time>
          </li>
        );
      })}
    </ul>
  );
}

/** Page numbers to show: the first, the last, and two either side of the current one, with gaps as null. */
export function pageList(page: number, pages: number): (number | null)[] {
  const keep = new Set([1, pages, page - 2, page - 1, page, page + 1, page + 2].filter((n) => n >= 1 && n <= pages));
  const sorted = [...keep].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}

const href = (n: number) => (n === 1 ? "/admin/audit" : `/admin/audit?trang=${n}`);

export function AuditPager({ page, pages, from, shown, total }: { page: number; pages: number; from: number; shown: number; total: number }) {
  if (pages <= 1) return null;
  const step = "inline-flex h-10 items-center gap-1 rounded-xl px-3 font-display text-sm font-extrabold";
  return (
    <nav aria-label="Phân trang nhật ký" className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-line/10 pt-4">
      <p className="text-sm font-semibold text-muted">
        {from + 1}–{from + shown} trong {total.toLocaleString("vi-VN")}
      </p>
      <div className="flex flex-wrap items-center gap-1">
        {page > 1 ? (
          <Link href={href(page - 1)} className={cn(step, "hover:bg-ink/5")} rel="prev">
            <ChevronLeft className="h-4 w-4" /> Trước
          </Link>
        ) : (
          <span className={cn(step, "text-muted opacity-50")} aria-disabled>
            <ChevronLeft className="h-4 w-4" /> Trước
          </span>
        )}
        {pageList(page, pages).map((n, i) =>
          n === null ? (
            <span key={`gap-${i}`} className="px-1 text-muted" aria-hidden>
              …
            </span>
          ) : (
            <Link
              key={n}
              href={href(n)}
              aria-current={n === page ? "page" : undefined}
              aria-label={`Trang ${n}`}
              className={cn(
                "grid h-10 min-w-10 place-items-center rounded-xl px-2 font-display text-sm font-extrabold tabular",
                n === page ? "border-2 border-line bg-pink text-white" : "hover:bg-ink/5",
              )}
            >
              {n}
            </Link>
          ),
        )}
        {page < pages ? (
          <Link href={href(page + 1)} className={cn(step, "hover:bg-ink/5")} rel="next">
            Sau <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <span className={cn(step, "text-muted opacity-50")} aria-disabled>
            Sau <ChevronRight className="h-4 w-4" />
          </span>
        )}
      </div>
    </nav>
  );
}
