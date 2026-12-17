import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/shared/supabase/server";
import { AdminHeader } from "@/features/admin/components/ui";
import { ContentList } from "@/features/admin/components/content-list";

export const metadata = { title: "Bài giảng" };

export default async function AdminLessons() {
  const supabase = await createClient();
  const { data } = await supabase.from("lessons").select("id, title, slug, topic, level, is_public, summary").order("topic").order("position").order("created_at");
  const items = (data ?? []).map((l) => ({
    id: l.id,
    title: l.title,
    href: `/admin/lessons/${l.id}`,
    level: l.level,
    is_public: l.is_public,
    group: l.topic,
    search: `${l.slug} ${l.summary ?? ""}`,
  }));
  return (
    <div className="space-y-6">
      <AdminHeader title="Bài giảng" description="Bài học ngắn về ngữ pháp, phát âm và kỹ năng. Học viên đọc ở mục Từ vựng > Bài giảng.">
        <Link href="/admin/lessons/new" className="key-3d inline-flex h-11 items-center gap-1.5 rounded-xl bg-pink px-4 font-display font-extrabold text-white [--key-depth:3px]">
          <Plus className="h-4 w-4" /> Bài giảng mới
        </Link>
      </AdminHeader>
      <ContentList table="lessons" items={items} noun="bài giảng" groupNoun="chủ đề" empty="Viết bài đầu tiên, hoặc nhờ AI soạn từ một chủ đề." />
    </div>
  );
}
