import { createClient } from "@/shared/supabase/server";
import { AdminHeader } from "@/features/admin/components/ui";
import { AuditList, AuditPager, AUDIT_PAGE_SIZE } from "@/features/admin/components/audit-list";

export const metadata = { title: "Nhật ký" };

export default async function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  const sp = await searchParams;
  const asked = Math.max(1, Math.floor(Number(Array.isArray(sp.trang) ? sp.trang[0] : sp.trang) || 1));
  const supabase = await createClient();
  const { count } = await supabase.from("admin_audit").select("id", { count: "exact", head: true });
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE));
  const page = Math.min(asked, pages);
  const from = (page - 1) * AUDIT_PAGE_SIZE;
  const { data } = await supabase
    .from("admin_audit")
    .select("id, action, entity, entity_id, summary, created_at")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, from + AUDIT_PAGE_SIZE - 1);
  return (
    <div className="space-y-6">
      <AdminHeader
        title="Nhật ký quản trị"
        description={`${total.toLocaleString("vi-VN")} thay đổi, mới nhất ở trên. Nhật ký chỉ được thêm, không sửa hay xoá được.`}
      />
      <AuditList rows={data ?? []} />
      <AuditPager page={page} pages={pages} from={from} shown={(data ?? []).length} total={total} />
    </div>
  );
}
