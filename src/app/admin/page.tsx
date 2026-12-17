import Link from "next/link";
import { ArrowRight, CircleCheck, Clapperboard, FileUp, GraduationCap, Library, MessagesSquare, Plus, Sparkles } from "lucide-react";
import { createClient } from "@/shared/supabase/server";
import { LEVELS } from "@/features/admin/lib/admin";
import { AuditList } from "@/features/admin/components/audit-list";
import { LEVEL_VI } from "@/features/admin/components/ui";
import { cn } from "@/shared/lib/utils";

export const metadata = { title: "Tổng quan" };

const TZ = "Asia/Ho_Chi_Minh";

function greeting(now: Date) {
  const h = Number(now.toLocaleString("en-GB", { timeZone: TZ, hour: "2-digit", hour12: false }));
  return h < 11 ? "Chào buổi sáng" : h < 14 ? "Chào buổi trưa" : h < 18 ? "Chào buổi chiều" : "Chào buổi tối";
}

export default async function AdminHome() {
  const supabase = await createClient();
  const n = { count: "exact" as const, head: true };
  const [decks, words, videos, scenarios, lessons, log, drafts, hDecks, hLessons, hVideos, hScenarios] = await Promise.all([
    supabase.from("decks").select("level").is("created_by", null),
    supabase.from("vocabularies").select("id", n),
    supabase.from("videos").select("level").is("created_by", null),
    supabase.from("scenarios").select("level"),
    supabase.from("lessons").select("level"),
    supabase.from("admin_audit").select("id, action, entity, entity_id, summary, created_at").order("created_at", { ascending: false }).limit(6),
    supabase.from("content_drafts").select("id", n).eq("status", "pending"),
    supabase.from("decks").select("id", n).is("created_by", null).eq("is_public", false),
    supabase.from("lessons").select("id", n).eq("is_public", false),
    supabase.from("videos").select("id", n).is("created_by", null).eq("is_public", false),
    supabase.from("scenarios").select("id", n).eq("is_public", false),
  ]);

  const now = new Date();
  const total = (r: { data: unknown[] | null }) => r.data?.length ?? 0;
  // How many items each kind has at each level: an empty cell is a gap worth filling.
  const byLevel = (r: { data: { level: string | null }[] | null }) => LEVELS.map((l) => (r.data ?? []).filter((x) => x.level === l).length);
  const coverage = [
    { label: "Bộ từ vựng", href: "/admin/decks", counts: byLevel(decks) },
    { label: "Bài giảng", href: "/admin/lessons", counts: byLevel(lessons) },
    { label: "Nghe & hội thoại", href: "/admin/videos", counts: byLevel(videos) },
    { label: "Tình huống nói", href: "/admin/scenarios", counts: byLevel(scenarios) },
  ];
  const peak = Math.max(1, ...coverage.flatMap((c) => c.counts));
  const gaps = coverage.flatMap((c) => c.counts.map((v, i) => (v === 0 ? `${c.label.toLowerCase()} ${LEVEL_VI[LEVELS[i]].toLowerCase()}` : null))).filter(Boolean);

  const todo = [
    { href: "/admin/drafts", n: drafts.count ?? 0, text: "bản nháp AI chờ duyệt", hint: "Học viên đang đợi nội dung này trong lộ trình", urgent: true },
    { href: "/admin/decks", n: hDecks.count ?? 0, text: "bộ từ còn ẩn" },
    { href: "/admin/lessons", n: hLessons.count ?? 0, text: "bài giảng còn ẩn" },
    { href: "/admin/videos", n: hVideos.count ?? 0, text: "bài nghe còn ẩn" },
    { href: "/admin/scenarios", n: hScenarios.count ?? 0, text: "tình huống còn ẩn" },
  ].filter((t) => t.n > 0);

  const content = [
    { href: "/admin/decks", label: "Bộ từ vựng", icon: Library, total: total(decks), hidden: hDecks.count ?? 0, sub: `${(words.count ?? 0).toLocaleString("vi-VN")} từ` },
    { href: "/admin/lessons", label: "Bài giảng", icon: GraduationCap, total: total(lessons), hidden: hLessons.count ?? 0 },
    { href: "/admin/videos", label: "Nghe & hội thoại", icon: Clapperboard, total: total(videos), hidden: hVideos.count ?? 0 },
    { href: "/admin/scenarios", label: "Tình huống nói", icon: MessagesSquare, total: total(scenarios), hidden: hScenarios.count ?? 0 },
  ];

  const quick = [
    { href: "/admin/import", label: "Nhập bằng AI", icon: FileUp, pink: true },
    { href: "/admin/lessons/new", label: "Bài giảng", icon: Plus },
    { href: "/admin/videos/new", label: "Bài nghe", icon: Plus },
    { href: "/admin/scenarios/new", label: "Tình huống", icon: Plus },
  ];

  return (
    <div className="space-y-10">
      {/* Greeting: what matters today in one line, and the ways to add content. */}
      <header className="relative overflow-hidden rounded-3xl border-2 border-line bg-pink-faint px-5 py-6 sm:px-8 sm:py-8 dark:bg-white/[0.04]">
        <div aria-hidden className="pointer-events-none absolute -right-4 -top-6 text-pink/15 max-sm:hidden">
          <Library className="h-44 w-44 rotate-12" strokeWidth={1.5} />
          <Sparkles className="absolute -left-10 bottom-2 h-12 w-12 text-pink/40" strokeWidth={2} />
        </div>
        <p className="text-sm font-extrabold text-pink-text">{greeting(now)}</p>
        <h1 className="mt-1 max-w-xl font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Hôm nay soạn thêm gì cho Miu?</h1>
        <p className="mt-2 max-w-xl text-sm font-semibold text-ink-soft">
          Kho đang có {(words.count ?? 0).toLocaleString("vi-VN")} từ vựng trong {total(decks)} bộ, {total(lessons)} bài giảng, {total(videos)} bài nghe và {total(scenarios)} tình huống nói.
          {(drafts.count ?? 0) > 0 && ` Có ${drafts.count} bản nháp AI đang chờ bạn duyệt.`}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {quick.map((q) => (
            <Link
              key={q.href}
              href={q.href}
              className={
                q.pink
                  ? "key-3d inline-flex h-11 items-center gap-1.5 rounded-xl bg-pink px-4 font-display font-extrabold text-white [--key-depth:3px]"
                  : "key-3d inline-flex h-11 items-center gap-1.5 rounded-xl bg-surface px-4 font-display font-extrabold [--key-depth:3px]"
              }
            >
              <q.icon className="h-4 w-4" /> {q.label}
            </Link>
          ))}
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="levels">
          <h2 id="levels" className="font-display text-xl font-extrabold">
            Nội dung theo trình độ
          </h2>
          <p className="mt-1 text-sm font-semibold text-ink-soft">
            {gaps.length ? `Còn trống: ${gaps.slice(0, 3).join(", ")}${gaps.length > 3 ? ` và ${gaps.length - 3} ô nữa` : ""}.` : "Trình độ nào cũng đã có nội dung."}
          </p>
          <table className="mt-3 w-full border-separate border-spacing-[3px] text-sm">
            <thead>
              <tr className="text-xs font-extrabold text-muted">
                <th className="text-left font-extrabold">
                  <span className="sr-only">Loại nội dung</span>
                </th>
                {LEVELS.map((l) => (
                  <th key={l} scope="col" className="w-[22%] pb-1 text-center font-extrabold">
                    {LEVEL_VI[l]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {coverage.map((c) => (
                <tr key={c.href}>
                  <th scope="row" className="pr-2 text-left font-bold">
                    <Link href={c.href} className="hover:text-pink">
                      {c.label}
                    </Link>
                  </th>
                  {c.counts.map((v, i) => (
                    <td
                      key={LEVELS[i]}
                      // One hue, light to dark with the count; an empty cell is dashed so it is not colour alone.
                      className={cn(
                        "tabular h-11 rounded-lg text-center font-display text-base font-extrabold",
                        v === 0 ? "border-2 border-dashed border-pink/50 text-pink-text" : v / peak > 0.6 ? "bg-pink text-white" : v / peak > 0.3 ? "bg-pink/45" : "bg-pink/15",
                      )}
                    >
                      {v === 0 ? <span className="text-xs">Trống</span> : v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="todo">
          <h2 id="todo" className="font-display text-xl font-extrabold">
            Cần xử lý
          </h2>
          {todo.length === 0 ? (
            <div className="mt-3 flex items-start gap-3 rounded-2xl bg-success-soft px-4 py-4">
              <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" />
              <p className="text-sm font-bold">Không có gì đang chờ. Mọi nội dung đều đã hiện cho học viên.</p>
            </div>
          ) : (
            <ul className="mt-2 divide-y-2 divide-line/10">
              {todo.map((t) => (
                <li key={t.href}>
                  <Link href={t.href} className="group flex items-center gap-3 py-3">
                    <span
                      className={
                        t.urgent
                          ? "tabular grid h-10 min-w-10 place-items-center rounded-xl bg-pink px-2 font-display text-lg font-extrabold text-white"
                          : "tabular grid h-10 min-w-10 place-items-center rounded-xl bg-surface-2 px-2 font-display text-lg font-extrabold"
                      }
                    >
                      {t.n}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold group-hover:text-pink">{t.text}</span>
                      {t.hint && <span className="block text-xs font-semibold text-muted">{t.hint}</span>}
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="content">
        <h2 id="content" className="font-display text-xl font-extrabold">
          Kho nội dung
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {content.map((c) => {
            const shown = c.total - c.hidden;
            return (
              <Link key={c.href} href={c.href} className="key-3d group flex flex-col rounded-2xl bg-surface p-4 [--key-depth:4px]">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-pink-faint text-pink transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 dark:bg-pink/10">
                  <c.icon className="h-5 w-5" strokeWidth={2.4} />
                </span>
                <p className="tabular mt-3 font-display text-3xl font-extrabold leading-none">{c.total.toLocaleString("vi-VN")}</p>
                <p className="mt-1 font-bold">{c.label}</p>
                <p className="text-xs font-semibold text-muted">{c.sub ?? (c.hidden ? `${c.hidden} đang ẩn` : "Đều đang hiện")}</p>
                {/* Share learners can see: a thin bar, the number beside it in text. */}
                <div className="mt-3 flex items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line/30">
                    <span className="block h-full rounded-full bg-pink" style={{ width: `${c.total ? (shown / c.total) * 100 : 0}%` }} />
                  </span>
                  <span className="tabular text-[11px] font-extrabold text-ink-soft">
                    {shown}/{c.total} hiện
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="recent">
        <div className="flex items-baseline justify-between">
          <h2 id="recent" className="font-display text-xl font-extrabold">
            Thay đổi gần đây
          </h2>
          <Link href="/admin/audit" className="text-sm font-bold text-pink">
            Xem nhật ký
          </Link>
        </div>
        <AuditList rows={log.data ?? []} />
      </section>
    </div>
  );
}
