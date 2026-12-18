import { createClient } from "@/shared/supabase/server";
import { ActivationPanel } from "@/features/admin/components/activation-panel";
import { AdminHeader } from "@/features/admin/components/ui";

export const metadata = { title: "Mã kích hoạt" };

export default async function AdminActivation() {
  const supabase = await createClient();
  const [required, codes] = await Promise.all([supabase.rpc("admin_activation_required"), supabase.rpc("admin_activation_codes")]);
  // Showing "off" or an empty list after a failed read would mislead the admin.
  const error = required.error ?? codes.error;
  if (error) throw new Error(`Không đọc được mã kích hoạt: ${error.message}`);
  return (
    <div className="space-y-6">
      <AdminHeader title="Mã kích hoạt" description="Mỗi người đăng ký mới có một mã ngẫu nhiên 6 ký tự của riêng họ. Sao chép rồi gửi cho họ để mở tài khoản. Mã chưa dùng sau 7 ngày sẽ tự đổi thành mã mới." />
      <ActivationPanel required={required.data === true} rows={codes.data ?? []} />
    </div>
  );
}
