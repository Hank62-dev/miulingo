import { createClient } from "@/shared/supabase/server";
import { AdminHeader, EmptyState } from "@/features/admin/components/ui";
import { LEVEL_VI } from "@/features/admin/lib/levels";
import { DraftReview, type DraftRow } from "@/features/admin/components/draft-review";
import { GAP_KIND_LABEL, type GapKind } from "@/features/plan/lib/tasks";

export const metadata = { title: "Bản nháp AI" };

export default async function AdminDrafts() {
  const supabase = await createClient();
  const [{ data: pending }, { data: done }] = await Promise.all([
    supabase.from("content_drafts").select("id, kind, level, title, gap, payload, created_at").eq("status", "pending").order("created_at"),
    supabase.from("content_drafts").select("id, kind, level, title, status, reviewed_at").neq("status", "pending").order("reviewed_at", { ascending: false }).limit(15),
  ]);
  const rows = (pending ?? []) as DraftRow[];
  return (
    <div className="space-y-6">
      <AdminHeader
        title="Bản nháp AI"
        description="Khi lộ trình của học viên cần nội dung app chưa có, Miu soạn bản nháp ở đây. Duyệt và đăng thì bài vào app và tự thêm vào lộ trình đó."
      />
      {rows.length === 0 ? (
        <EmptyState title="Không có bản nháp nào chờ duyệt">Bản nháp mới xuất hiện khi học viên bấm &quot;Để Miu soạn&quot; trong trang Lộ trình.</EmptyState>
      ) : (
        <div className="space-y-4">
          {rows.map((d) => (
            <DraftReview key={d.id} draft={d} />
          ))}
        </div>
      )}
      {(done ?? []).length > 0 && (
        <section>
          <h2 className="font-display text-lg font-extrabold">Đã xử lý gần đây</h2>
          <ul className="mt-2 divide-y-2 divide-line/10 border-y-2 border-line/10">
            {(done ?? []).map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-x-3 py-2.5 text-sm">
                <span className="min-w-0 flex-1 font-bold">{d.title}</span>
                <span className="font-semibold text-muted">
                  {GAP_KIND_LABEL[d.kind as GapKind]} · {LEVEL_VI[d.level] ?? d.level}
                </span>
                <span className={d.status === "approved" ? "font-extrabold text-success" : "font-extrabold text-muted"}>
                  {d.status === "approved" ? "Đã duyệt" : "Không duyệt"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
