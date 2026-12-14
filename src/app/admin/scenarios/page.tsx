import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { createClient } from "@/shared/supabase/server";
import { AdminHeader, EmptyState, LEVEL_VI, StatusDot } from "@/features/admin/components/ui";

export const metadata = { title: "Tình huống nói" };

export default async function AdminScenarios() {
  const supabase = await createClient();
  const { data } = await supabase.from("scenarios").select("id, title, emoji, level, is_public, mission").order("position").order("created_at");
  const rows = data ?? [];
  return (
    <div className="space-y-6">
      <AdminHeader title="Tình huống luyện nói" description="Mỗi tình huống là một vai AI đóng, bối cảnh và nhiệm vụ học viên cần hoàn thành khi nói chuyện.">
        <Link href="/admin/scenarios/new" className="key-3d inline-flex h-11 items-center gap-1.5 rounded-xl bg-pink px-4 font-display font-extrabold text-white [--key-depth:3px]">
          <Plus className="h-4 w-4" /> Tình huống mới
        </Link>
      </AdminHeader>
      {rows.length === 0 ? (
        <EmptyState title="Chưa có tình huống nào" />
      ) : (
        <ul className="divide-y-2 divide-line/10 border-y-2 border-line/10">
          {rows.map((s) => (
            <li key={s.id}>
              <Link href={`/admin/scenarios/${s.id}`} className="group flex items-center gap-3 py-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-line bg-pink-faint text-lg">{s.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold group-hover:text-pink">{s.title}</p>
                  <p className="flex flex-wrap gap-x-3 text-xs font-semibold text-muted">
                    <span>{LEVEL_VI[s.level] ?? s.level}</span>
                    <span>{s.mission.length} nhiệm vụ</span>
                    <StatusDot on={s.is_public} />
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
