import { createClient } from "@/shared/supabase/server";
import { AdminHeader } from "@/features/admin/components/ui";
import { LearnerList } from "@/features/admin/components/learner-list";

export const metadata = { title: "Học viên" };

export default async function AdminLearners() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_learners");
  if (error) throw new Error(`Không đọc được danh sách học viên: ${error.message}`);
  return (
    <div className="space-y-6">
      <AdminHeader title="Học viên" description={`${data.length.toLocaleString("vi-VN")} tài khoản. Bấm vào một người để xem họ đang học gì và đã học những gì.`} />
      <LearnerList rows={data} now={new Date().getTime()} />
    </div>
  );
}
