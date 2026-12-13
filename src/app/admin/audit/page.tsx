import { createClient } from "@/lib/supabase/server";
import { AdminHeader } from "@/components/admin/ui";
import { AuditList } from "@/components/admin/audit-list";

export const metadata = { title: "Nhật ký" };

export default async function AuditPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("admin_audit").select("id, action, entity, entity_id, summary, created_at").order("created_at", { ascending: false }).limit(300);
  return (
    <div className="space-y-6">
      <AdminHeader title="Nhật ký quản trị" description="300 thay đổi gần nhất. Nhật ký chỉ được thêm, không sửa hay xoá được." />
      <AuditList rows={data ?? []} />
    </div>
  );
}
