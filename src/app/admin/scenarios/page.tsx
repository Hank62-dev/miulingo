import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/shared/supabase/server";
import { AdminHeader } from "@/features/admin/components/ui";
import { ContentList } from "@/features/admin/components/content-list";

export const metadata = { title: "Tình huống nói" };

export default async function AdminScenarios() {
  const supabase = await createClient();
  const { data } = await supabase.from("scenarios").select("id, title, emoji, level, is_public, mission").order("position").order("created_at");
  const items = (data ?? []).map((s) => ({
    id: s.id,
    title: s.title,
    href: `/admin/scenarios/${s.id}`,
    level: s.level,
    is_public: s.is_public,
    emoji: s.emoji,
    meta: [`${s.mission.length} nhiệm vụ`],
    search: s.id,
  }));
  return (
    <div className="space-y-6">
      <AdminHeader title="Tình huống luyện nói" description="Mỗi tình huống là một vai AI đóng, bối cảnh và nhiệm vụ học viên cần hoàn thành khi nói chuyện.">
        <Link href="/admin/scenarios/new" className="key-3d inline-flex h-11 items-center gap-1.5 rounded-xl bg-pink px-4 font-display font-extrabold text-white [--key-depth:3px]">
          <Plus className="h-4 w-4" /> Tình huống mới
        </Link>
      </AdminHeader>
      <ContentList table="scenarios" items={items} noun="tình huống" empty="Tạo tình huống đầu tiên: mô tả ngắn rồi để AI soạn vai, bối cảnh và nhiệm vụ." />
    </div>
  );
}
