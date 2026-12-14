import Link from "next/link";
import { ArrowRight, Clapperboard, FileUp, GraduationCap, Library, MessagesSquare, Sparkles, Users } from "lucide-react";
import { createClient } from "@/shared/supabase/server";
import { daysAgoIso } from "@/features/admin/lib/admin";
import { AdminHeader } from "@/features/admin/components/ui";
import { AuditList } from "@/features/admin/components/audit-list";

export const metadata = { title: "Tổng quan" };

export default async function AdminHome() {
  const supabase = await createClient();
  const head = { count: "exact" as const, head: true };
  const [decks, words, videos, scenarios, lessons, learners, active, log] = await Promise.all([
    supabase.from("decks").select("id", head).is("created_by", null),
    supabase.from("vocabularies").select("id", head),
    supabase.from("videos").select("id", head).is("created_by", null),
    supabase.from("scenarios").select("id", head),
    supabase.from("lessons").select("id", head),
    supabase.from("profiles").select("id", head),
    supabase.from("activity_log").select("user_id").gte("created_at", daysAgoIso(7)).limit(5000),
    supabase.from("admin_audit").select("id, action, entity, entity_id, summary, created_at").order("created_at", { ascending: false }).limit(8),
  ]);
  const activeLearners = new Set((active.data ?? []).map((r) => r.user_id)).size;

  const content = [
    { href: "/admin/decks", label: "Bộ từ", value: decks.count ?? 0, sub: `${(words.count ?? 0).toLocaleString("vi-VN")} từ`, icon: Library },
    { href: "/admin/lessons", label: "Bài giảng", value: lessons.count ?? 0, icon: GraduationCap },
    { href: "/admin/videos", label: "Nghe & hội thoại", value: videos.count ?? 0, icon: Clapperboard },
    { href: "/admin/scenarios", label: "Tình huống nói", value: scenarios.count ?? 0, icon: MessagesSquare },
  ];

  return (
    <div className="space-y-10">
      <AdminHeader title="Tổng quan" description="Quản lý toàn bộ nội dung học: từ vựng, bài giảng, bài nghe và tình huống luyện nói." />

      <section className="grid grid-cols-2 gap-x-6 gap-y-6 border-y-2 border-line/10 py-6 sm:grid-cols-3 lg:grid-cols-6">
        {content.map((c) => (
          <Link key={c.href} href={c.href} className="group">
            <c.icon className="h-5 w-5 text-pink" strokeWidth={2.4} />
            <p className="tabular mt-2 font-display text-3xl font-extrabold leading-none">{c.value.toLocaleString("vi-VN")}</p>
            <p className="mt-1 text-sm font-bold text-ink-soft group-hover:text-pink">{c.label}</p>
            {c.sub && <p className="text-xs font-semibold text-muted">{c.sub}</p>}
          </Link>
        ))}
        <div>
          <Users className="h-5 w-5 text-pink" strokeWidth={2.4} />
          <p className="tabular mt-2 font-display text-3xl font-extrabold leading-none">{(learners.count ?? 0).toLocaleString("vi-VN")}</p>
          <p className="mt-1 text-sm font-bold text-ink-soft">Học viên</p>
        </div>
        <div>
          <Sparkles className="h-5 w-5 text-pink" strokeWidth={2.4} />
          <p className="tabular mt-2 font-display text-3xl font-extrabold leading-none">{activeLearners}</p>
          <p className="mt-1 text-sm font-bold text-ink-soft">Học trong 7 ngày</p>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { href: "/admin/import", title: "Nhập từ vựng từ file", desc: "Tải PDF, ảnh chụp, CSV hoặc dán bài đọc. AI tách từ, chia chủ đề, bạn duyệt rồi lưu.", icon: FileUp },
          { href: "/admin/import?mode=topic", title: "AI tạo bộ từ theo chủ đề", desc: "Nhập chủ đề và trình độ, AI soạn bộ từ có phiên âm và ví dụ.", icon: Sparkles },
          { href: "/admin/videos/new", title: "Thêm hội thoại hoặc video", desc: "Viết hội thoại, để AI soạn, hoặc thêm video YouTube kèm phụ đề.", icon: Clapperboard },
        ].map((a) => (
          <Link key={a.href} href={a.href} className="key-3d group flex flex-col rounded-2xl bg-surface p-5">
            <a.icon className="h-6 w-6 text-pink" strokeWidth={2.4} />
            <p className="mt-3 font-display text-lg font-extrabold">{a.title}</p>
            <p className="mt-1 flex-1 text-sm font-semibold text-ink-soft">{a.desc}</p>
            <ArrowRight className="mt-3 h-4 w-4 text-muted transition-transform group-hover:translate-x-1" />
          </Link>
        ))}
      </section>

      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-xl font-extrabold">Thay đổi gần đây</h2>
          <Link href="/admin/audit" className="text-sm font-bold text-pink">
            Xem tất cả
          </Link>
        </div>
        <AuditList rows={log.data ?? []} />
      </section>
    </div>
  );
}
