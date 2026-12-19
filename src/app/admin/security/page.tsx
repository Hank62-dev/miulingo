import { SecurityPanel } from "@/features/admin/components/security-panel";
import { AdminHeader } from "@/features/admin/components/ui";
import type { SecurityReport } from "@/features/admin/lib/security";
import { createClient } from "@/shared/supabase/server";

export const metadata = { title: "An ninh" };

export default async function AdminSecurity() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_security");
  if (error) throw new Error(`Không đọc được dữ liệu an ninh: ${error.message}`);
  return (
    <div className="space-y-6">
      <AdminHeader title="An ninh" description="Ai đang gọi nhiều bất thường, ai đang bị khóa, và lưu lượng trong ngày." />
      <SecurityPanel report={data as unknown as SecurityReport} />
    </div>
  );
}
