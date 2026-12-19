import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { activityText, daysAgo, liveStreak, type LearnerDetail } from "@/features/admin/lib/learners";
import { LEVEL_VI } from "@/features/admin/lib/levels";
import { lastDaysVN, todayVN } from "@/features/profile/lib/user-stats";
import { weekOf } from "@/features/plan/lib/rollover";
import { shortDate } from "@/features/plan/lib/tasks";
import { cn } from "@/shared/lib/utils";
import { AccountLockControl } from "./account-lock";
import { EmojiImg } from "./emoji-picker";
import { Initial } from "./learner-list";

const num = (n: number) => n.toLocaleString("vi-VN");
const when = (iso: string) => new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });

export type LearnerLock = React.ComponentProps<typeof AccountLockControl>["lock"];

/** One learner's studies, for the admin: where they are now, then everything they have done by kind. */
export function LearnerReport({ learner: l, now, lock, lockable }: { learner: LearnerDetail; now: number; lock: LearnerLock; lockable: boolean }) {
  const p = l.profile;
  const name = p.display_name ?? "Chưa đặt tên";
  const days = lastDaysVN(28).map((d) => ({ ...d, xp: l.days[d.date] ?? 0 }));
  const active = days.filter((d) => d.xp > 0).length;
  const facts = [
    ["Từ đã học", num(l.words.total), `${num(l.words.mastered)} từ đã thuộc`],
    ["Từ hay quên", num(l.words.weak), `${num(l.words.due)} từ đến hạn ôn`],
    ["Chuỗi ngày", num(liveStreak(p, now)), `dài nhất ${num(p.best_streak)} ngày`],
    ["Tổng XP", num(p.xp), `từ ${new Date(p.created_at).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}`],
  ];
  return (
    <div className="space-y-10">
      <header>
        <Link href="/admin/learners" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-ink-soft hover:text-pink">
          <ArrowLeft className="h-4 w-4" /> Học viên
        </Link>
        <div className="mt-2 flex items-center gap-4">
          <Initial name={name} className="h-16 w-16 text-2xl" />
          <div className="min-w-0">
            <h1 className="truncate font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{name}</h1>
            <p className="break-all text-sm font-semibold text-ink-soft">{p.email}</p>
            <p className="text-sm font-semibold text-muted">Học lần cuối: {daysAgo(l.recent[0]?.created_at ?? null, now)}</p>
          </div>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y-2 border-line/10 py-4 sm:grid-cols-4">
          {facts.map(([k, v, note]) => (
            <div key={k}>
              <dt className="text-sm font-semibold text-ink-soft">{k}</dt>
              <dd>
                <span className="tabular block font-display text-2xl font-extrabold">{v}</span>
                <span className="block text-xs font-semibold text-muted">{note}</span>
              </dd>
            </div>
          ))}
        </dl>
        {lockable && (
          <div className="mt-5">
            <AccountLockControl userId={p.id} name={name} lock={lock} />
          </div>
        )}
      </header>

      <div className="grid gap-10 lg:grid-cols-2">
        <Section title="Lộ trình đang theo">{l.plan ? <Plan plan={l.plan} /> : <Nothing>Chưa tạo lộ trình nào.</Nothing>}</Section>
        <Section title="28 ngày gần đây" note={active ? `Có học ${active} ngày, được ${num(days.reduce((n, d) => n + d.xp, 0))} XP` : undefined}>
          {active ? <Days days={days} /> : <Nothing>Không học ngày nào trong 28 ngày qua.</Nothing>}
        </Section>
      </div>

      <Section title="Bộ từ đã học" count={l.decks.length}>
        {l.decks.length === 0 ? (
          <Nothing>Chưa học bộ từ nào trong kho chung.</Nothing>
        ) : (
          <ul className="grid gap-x-10 md:grid-cols-2">
            {l.decks.map((d) => (
              <li key={d.id} className="border-b-2 border-line/10">
                <Link href={`/admin/decks/${d.id}`} className="group flex items-center gap-3 py-3">
                  <EmojiImg emoji={d.emoji || "📚"} className="h-9 w-9 text-2xl" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate font-bold group-hover:text-pink">{d.title}</span>
                      <span className="tabular shrink-0 text-sm font-extrabold">
                        {d.learned}/{d.total} từ
                      </span>
                    </span>
                    <Bar value={d.learned} of={d.total} className="my-1.5" />
                    <span className="block text-xs font-semibold text-muted">
                      {LEVEL_VI[d.level] ?? d.level}, thuộc {d.mastered} từ{d.last_at && `, ôn ${daysAgo(d.last_at, now).toLowerCase()}`}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <div className="grid gap-10 lg:grid-cols-2">
        <Section title="Luyện nói" count={l.speaking.length}>
          <Rows
            empty="Chưa có buổi nói nào được chấm điểm."
            rows={l.speaking.map((s) => ({ key: s.title, main: s.title, sub: `${s.times} buổi, gần nhất ${daysAgo(s.last_at, now).toLowerCase()}`, end: s.best === null ? "" : `${s.best} điểm` }))}
          />
        </Section>
        <Section title="Nghe & Hội thoại" count={l.videos.length}>
          <Rows
            empty="Chưa nghe bài nào."
            rows={l.videos.map((v) => ({
              key: v.title,
              main: v.title,
              sub: `${v.completed_at ? `Xong ${daysAgo(v.completed_at, now).toLowerCase()}` : `Nghe ${v.watched_lines}/${v.lines} câu`}${v.best_dictation === null ? "" : `, chép chính tả ${v.best_dictation}%`}`,
              end: v.completed_at ? "Đã xong" : "Đang nghe",
            }))}
          />
        </Section>
        <Section title="Bài giảng đã xong" count={l.lessons.length}>
          <Rows empty="Chưa xong bài giảng nào trong lộ trình." rows={l.lessons.map((x) => ({ key: x.title, main: x.title, sub: "", end: daysAgo(x.done_at, now) }))} />
        </Section>
        <Section title="Từ hay quên" count={l.weak_words.length}>
          <Rows empty="Không có từ nào đang bị quên." rows={l.weak_words.map((w) => ({ key: w.word, main: w.word, sub: w.meaning_vi, end: `sai ${w.lapses} lần` }))} />
        </Section>
        <Section title="Lỗi khi nói" count={l.mistakes.length}>
          <Rows
            empty="Chưa ghi nhận lỗi nào."
            rows={l.mistakes.map((m) => ({ key: m.wrong + m.right_text, main: m.right_text, sub: `Đã nói: ${m.wrong}${m.explain_vi ? `. ${m.explain_vi}` : ""}`, end: m.mastered ? "Đã sửa được" : "" }))}
          />
        </Section>
        <Section title="Vừa làm gần đây">
          <Rows empty="Chưa có hoạt động nào." rows={l.recent.map((a, i) => ({ key: `${a.created_at}-${i}`, main: activityText(a), sub: when(a.created_at), end: a.xp_earned ? `+${a.xp_earned} XP` : "" }))} />
        </Section>
      </div>

      <p className="text-sm font-semibold text-muted">Trang này chỉ có tiến độ học. Nội dung trò chuyện với Miu, điều Miu nhớ về học viên và nội dung riêng họ tự tạo không hiện ở đây.</p>
    </div>
  );
}

function Section({ title, count, note, children }: { title: string; count?: number; note?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0">
      <h2 className="font-display text-xl font-extrabold">
        {title} {Boolean(count) && <span className="text-sm font-bold text-muted">{count}</span>}
      </h2>
      {note && <p className="text-sm font-semibold text-ink-soft">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

const Nothing = ({ children }: { children: React.ReactNode }) => <p className="text-sm font-semibold text-ink-soft">{children}</p>;

function Bar({ value, of, className }: { value: number; of: number; className?: string }) {
  return (
    <span aria-hidden className={cn("block h-1.5 overflow-hidden rounded-full bg-line/15", className)}>
      <span className="block h-full rounded-full bg-pink" style={{ width: `${of ? Math.min(100, (value / of) * 100) : 0}%` }} />
    </span>
  );
}

/** Long lists show their first rows; the rest open on request. */
function Rows({ rows, empty }: { rows: { key: string; main: string; sub: string; end: string }[]; empty: string }) {
  if (!rows.length) return <Nothing>{empty}</Nothing>;
  const item = (r: (typeof rows)[number]) => (
    <li key={r.key} className="flex items-baseline gap-4 py-2.5">
      <span className="min-w-0 flex-1">
        <span className="block break-words font-bold">{r.main}</span>
        {r.sub && <span className="block break-words text-sm font-semibold text-muted">{r.sub}</span>}
      </span>
      {r.end && <span className="tabular shrink-0 text-sm font-extrabold text-ink-soft">{r.end}</span>}
    </li>
  );
  const list = "divide-y-2 divide-line/10";
  return (
    <div className="border-y-2 border-line/10">
      <ul className={list}>{rows.slice(0, 6).map(item)}</ul>
      {rows.length > 6 && (
        <details className="group border-t-2 border-line/10">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-extrabold text-pink-text group-open:hidden">Xem thêm {rows.length - 6}</summary>
          <ul className={list}>{rows.slice(6).map(item)}</ul>
        </details>
      )}
    </div>
  );
}

function Plan({ plan }: { plan: NonNullable<LearnerDetail["plan"]> }) {
  const week = Math.max(1, Math.min(plan.weeks, weekOf(plan.start_date, todayVN())));
  const theme = plan.themes?.[week - 1]?.theme;
  return (
    <div>
      <p className="font-bold">{plan.goal}</p>
      <p className="mt-1 text-sm font-semibold text-ink-soft">
        {shortDate(plan.start_date)} đến {shortDate(plan.end_date)}
      </p>
      <p className="mt-3 text-sm font-bold">
        Tuần {week}/{plan.weeks}
        {theme && `: ${theme}`}
      </p>
      <Bar value={plan.done} of={plan.total} className="mt-2 h-2.5" />
      <p className="tabular mt-1.5 text-sm font-semibold text-ink-soft">
        Xong {plan.done}/{plan.total} việc
      </p>
    </div>
  );
}

/** XP a day as bars. Hover, focus or tap a day for its number; screen readers get the list. */
function Days({ days }: { days: { date: string; xp: number }[] }) {
  const peak = Math.max(...days.map((d) => d.xp));
  return (
    <div>
      <ul className="flex h-32 items-end gap-0.5 border-b-2 border-line/20">
        {days.map((d) => (
          <li key={d.date} tabIndex={0} aria-label={`${shortDate(d.date)}: ${d.xp} XP`} className="group relative flex h-full flex-1 items-end outline-none">
            <span className={cn("block w-full rounded-t", d.xp ? "bg-pink group-hover:bg-pink-text group-focus:bg-pink-text" : "bg-transparent")} style={{ height: d.xp ? `${Math.max(4, (d.xp / peak) * 100)}%` : 0 }} />
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs font-bold text-surface-solid group-first:left-0 group-first:translate-x-0 group-last:left-auto group-last:right-0 group-last:translate-x-0 group-hover:block group-focus:block"
            >
              {shortDate(d.date)}: {d.xp} XP
            </span>
          </li>
        ))}
      </ul>
      <p aria-hidden className="mt-1.5 flex justify-between text-xs font-semibold text-muted">
        <span>{shortDate(days[0].date)}</span>
        <span>Hôm nay</span>
      </p>
    </div>
  );
}
