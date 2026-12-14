import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { createClient } from "@/shared/supabase/server";
import { AdminHeader, EmptyState, LEVEL_VI, StatusDot } from "@/features/admin/components/ui";

export const metadata = { title: "Bài giảng" };

export default async function AdminLessons() {
  const supabase = await createClient();
  const { data } = await supabase.from("lessons").select("id, title, topic, level, is_public, summary").order("topic").order("position").order("created_at");
  const rows = data ?? [];
  const topics = [...new Set(rows.map((r) => r.topic))];
  return (
    <div className="space-y-6">
      <AdminHeader title="Bài giảng" description="Bài học ngắn về ngữ pháp, phát âm và kỹ năng. Học viên đọc ở mục Từ vựng > Bài giảng.">
        <Link href="/admin/lessons/new" className="key-3d inline-flex h-11 items-center gap-1.5 rounded-xl bg-pink px-4 font-display font-extrabold text-white [--key-depth:3px]">
          <Plus className="h-4 w-4" /> Bài giảng mới
        </Link>
      </AdminHeader>
      {rows.length === 0 ? (
        <EmptyState title="Chưa có bài giảng nào">Viết bài đầu tiên, hoặc nhờ AI soạn từ một chủ đề.</EmptyState>
      ) : (
        topics.map((t) => (
          <section key={t}>
            <h2 className="font-display text-lg font-extrabold">{t}</h2>
            <ul className="mt-1 divide-y-2 divide-line/10">
              {rows
                .filter((r) => r.topic === t)
                .map((l) => (
                  <li key={l.id}>
                    <Link href={`/admin/lessons/${l.id}`} className="group flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold group-hover:text-pink">{l.title}</p>
                        <p className="flex flex-wrap gap-x-3 text-xs font-semibold text-muted">
                          <span>{LEVEL_VI[l.level] ?? l.level}</span>
                          <StatusDot on={l.is_public} />
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted" />
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
