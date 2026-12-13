import { FilePlus2, FilePen, FileX2, FileUp, Sparkles } from "lucide-react";
import { EmptyState } from "@/components/admin/ui";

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
