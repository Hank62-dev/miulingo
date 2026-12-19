"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BellRing, Check, CircleCheck, RotateCw } from "lucide-react";
import { eventText, type SecurityReport } from "@/features/admin/lib/security";
import { markSecuritySeen, setDiscordWebhook } from "@/features/admin/security-actions";
import { lockedUntil } from "@/features/security/lib/lock-text";
import { cn } from "@/shared/lib/utils";
import { UnlockButton } from "./account-lock";
import { Btn, Field, Input, useAdminAction } from "./ui";

const num = (n: number) => n.toLocaleString("vi-VN");
const when = (iso: string) => new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
const hour = (iso: string) => new Date(iso).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" });
const nameOf = (p: { display_name: string | null }) => p.display_name ?? "Chưa đặt tên";

const list = "mt-2 divide-y-2 divide-line/10 border-y-2 border-line/10";
const heading = "font-display text-xl font-extrabold";

export function SecurityPanel({ report: r }: { report: SecurityReport }) {
  const { pending, exec } = useAdminAction();
  const router = useRouter();
  const fresh = r.events.filter((e) => !e.seen).length;
  const hits = r.hours.reduce((n, h) => n + h.hits, 0);
  const blocked = r.hours.reduce((n, h) => n + h.blocked, 0);

  return (
    <div className="space-y-10">
      <section aria-labelledby="events">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="events" className={heading}>
            Đáng chú ý{fresh > 0 && ` (${fresh} mới)`}
          </h2>
          <div className="flex gap-2">
            {fresh > 0 && (
              <Btn size="sm" busy={pending} onClick={() => exec(markSecuritySeen)}>
                {!pending && <Check className="h-4 w-4" />} Đã xem hết
              </Btn>
            )}
            <Btn size="sm" onClick={() => router.refresh()} aria-label="Tải lại">
              <RotateCw className="h-4 w-4" />
            </Btn>
          </div>
        </div>
        {r.events.length === 0 ? (
          <p className="mt-3 flex items-start gap-3 rounded-2xl bg-success-soft px-4 py-4 text-sm font-bold">
            <CircleCheck className="h-5 w-5 shrink-0 text-success" /> Không có gì bất thường trong 30 ngày qua.
          </p>
        ) : (
          <ul className={list}>
            {r.events.map((e) => {
              const t = eventText(e);
              return (
                <li key={e.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3">
                  <div className="min-w-0 flex-1 basis-64">
                    <p className="font-extrabold">
                      {!e.seen && <span className="mr-2 rounded-full bg-pink px-2 py-0.5 text-xs font-extrabold text-white">Mới</span>}
                      {t.what}
                    </p>
                    <p className="text-sm font-semibold text-ink-soft">{t.done}</p>
                    <p className="break-words text-sm font-semibold text-muted">
                      <Link href={`/admin/learners/${e.user_id}`} className="font-bold text-ink hover:text-pink">
                        {nameOf(e)}
                      </Link>{" "}
                      {e.email}
                      {e.ip && <span className="tabular">, IP {e.ip}</span>}
                    </p>
                  </div>
                  <time className="tabular text-xs font-semibold text-muted" dateTime={e.last_at}>
                    {when(e.last_at)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {r.locks.length > 0 && (
        <section aria-labelledby="locks">
          <h2 id="locks" className={heading}>
            Đang khóa ({r.locks.length})
          </h2>
          <ul className={list}>
            {r.locks.map((l) => (
              <li key={l.user_id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <div className="min-w-0 flex-1 basis-56">
                  <Link href={`/admin/learners/${l.user_id}`} className="font-extrabold hover:text-pink">
                    {nameOf(l)}
                  </Link>
                  <p className="break-all text-sm font-semibold text-ink-soft">{l.email}</p>
                  <p className="text-sm font-semibold text-muted">
                    {l.auto ? "Tự khóa" : "Bạn khóa"} lúc {when(l.created_at)}, {lockedUntil(l.until)}
                  </p>
                </div>
                <UnlockButton userId={l.user_id} name={nameOf(l)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="traffic">
        <h2 id="traffic" className={heading}>
          Lưu lượng 24 giờ qua
        </h2>
        <p className="mt-1 max-w-2xl text-sm font-semibold text-ink-soft">
          {num(hits)} yêu cầu luyện nói và tra từ{blocked > 0 && `, chặn ${num(blocked)}`}. Không tính lượt mở trang và khách chưa đăng nhập: phần đó xem ở mục Firewall trên Vercel.
        </p>
        <Hours hours={r.hours} />
        <div className="mt-8 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-extrabold">Tài khoản gọi nhiều nhất</h3>
            {r.accounts.length === 0 ? (
              <p className="mt-2 text-sm font-semibold text-muted">Chưa có ai dùng trong 24 giờ qua.</p>
            ) : (
              <ul className={list}>
                {r.accounts.map((a) => (
                  <li key={a.user_id} className="flex items-center gap-4 py-2.5">
                    <span className="min-w-0 flex-1">
                      <Link href={`/admin/learners/${a.user_id}`} className="block truncate font-bold hover:text-pink">
                        {nameOf(a)}
                        {a.admin && <span className="font-semibold text-muted"> (quản trị)</span>}
                      </Link>
                      <span className="block truncate text-sm font-semibold text-ink-soft">{a.email}</span>
                    </span>
                    <span className="tabular shrink-0 text-right text-sm font-extrabold">
                      {num(a.hits)} yêu cầu
                      <span className="block text-xs font-semibold text-muted">
                        cao nhất {num(a.peak)}/phút{a.blocked > 0 && `, chặn ${num(a.blocked)}`}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-lg font-extrabold">IP gọi nhiều nhất</h3>
            {r.ips.length === 0 ? (
              <p className="mt-2 text-sm font-semibold text-muted">Chưa ghi nhận IP nào.</p>
            ) : (
              <ul className={list}>
                {r.ips.map((i) => (
                  <li key={i.ip} className="flex items-center gap-4 py-2.5 text-sm">
                    <span className="tabular min-w-0 flex-1 break-all font-bold">{i.ip}</span>
                    <span className="tabular shrink-0 text-right font-extrabold">
                      {num(i.hits)} yêu cầu
                      <span className="block text-xs font-semibold text-muted">{i.accounts} tài khoản</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <Discord on={r.discord} />

      <section aria-labelledby="rules" className="max-w-2xl">
        <h2 id="rules" className={heading}>
          Khi nào tự khóa
        </h2>
        <p className="mt-2 text-sm font-semibold text-ink-soft">Một tài khoản gửi hơn 60 yêu cầu trong một phút:</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm font-semibold">
          <li>Lần đầu: khóa 15 phút.</li>
          <li>Lần thứ hai trong 7 ngày: khóa 24 giờ.</li>
          <li>Lần thứ ba: khóa tới khi bạn mở lại.</li>
        </ol>
        <p className="mt-2 text-sm font-semibold text-ink-soft">
          Mở khóa bằng tay sẽ xóa các lần trước. Tài khoản quản trị không bao giờ bị khóa. Lưu lượng và cảnh báo tự xóa sau 30 ngày.
        </p>
      </section>
    </div>
  );
}

function Hours({ hours }: { hours: SecurityReport["hours"] }) {
  const peak = Math.max(1, ...hours.map((h) => h.hits + h.blocked));
  const anyBlocked = hours.some((h) => h.blocked > 0);
  return (
    <div className="mt-4">
      {anyBlocked && (
        <p className="mb-2 flex gap-4 text-xs font-bold text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-pink" /> Đã nhận
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-ink" /> Bị chặn
          </span>
        </p>
      )}
      <ul className="flex h-36 items-end gap-0.5 border-b-2 border-line/20">
        {hours.map((h, i) => {
          const label = `${hour(h.at)}: ${num(h.hits)} yêu cầu${h.blocked ? `, chặn ${num(h.blocked)}` : ""}`;
          const size = (n: number) => ({ height: `${(n / peak) * 100}%`, minHeight: 3 });
          return (
            <li key={h.at} tabIndex={0} aria-label={label} className="group relative flex h-full flex-1 flex-col justify-end gap-0.5 outline-none">
              {h.blocked > 0 && <span className="block w-full rounded-t bg-ink" style={size(h.blocked)} />}
              {h.hits > 0 && <span className={cn("block w-full bg-pink group-hover:bg-pink-text group-focus:bg-pink-text", !h.blocked && "rounded-t")} style={size(h.hits)} />}
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-xs font-bold text-surface-solid group-hover:block group-focus:block",
                  i < 6 ? "left-0" : i > 17 ? "right-0" : "left-1/2 -translate-x-1/2",
                )}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ul>
      <p aria-hidden className="tabular mt-1.5 flex justify-between text-xs font-semibold text-muted">
        <span>{hour(hours[0].at)} hôm qua</span>
        <span>Giờ này</span>
      </p>
    </div>
  );
}

function Discord({ on }: { on: boolean }) {
  const { pending, exec } = useAdminAction();
  const [url, setUrl] = useState("");
  return (
    <section aria-labelledby="discord" className="max-w-2xl">
      <h2 id="discord" className={heading}>
        Báo qua Discord
      </h2>
      {on ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-success-soft px-4 py-3">
          <p className="flex min-w-0 flex-1 basis-56 items-center gap-2 text-sm font-bold">
            <BellRing className="h-5 w-5 shrink-0 text-success" /> Đang bật. Có cảnh báo mới là kênh Discord của bạn nhận tin.
          </p>
          <Btn size="sm" busy={pending} onClick={() => exec(() => setDiscordWebhook(""), "Đã tắt báo qua Discord.")}>
            Tắt
          </Btn>
        </div>
      ) : (
        <form
          className="mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            exec(() => setDiscordWebhook(url), "Đã lưu. Xem kênh Discord đã có tin chào của MiuLingo chưa nhé.", () => setUrl(""));
          }}
        >
          <p className="text-sm font-semibold text-ink-soft">
            Trong Discord, vào phần cài đặt của một kênh, chọn <b className="text-ink">Tích hợp</b>, tạo một webhook, sao chép link của nó rồi dán vào đây.
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <Field label="Link webhook" className="min-w-0 flex-1 basis-64">
              <Input type="password" autoComplete="off" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://discord.com/api/webhooks/…" required />
            </Field>
            <Btn type="submit" tone="pink" busy={pending} disabled={!url.trim()}>
              Lưu và gửi thử
            </Btn>
          </div>
        </form>
      )}
    </section>
  );
}
