"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, RotateCw, Search } from "lucide-react";
import { setActivationRequired } from "@/features/admin/activation-actions";
import { Btn, EmptyState, Input, Toggle, useAdminAction, useToast } from "@/features/admin/components/ui";

export type ActivationRow = {
  user_id: string;
  display_name: string | null;
  email: string | null;
  email_confirmed: boolean;
  code: string;
  created_at: string;
  activated_at: string | null;
  expires_at: string;
  renewed: boolean;
};

const when = (iso: string) => new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });

export function ActivationPanel({ required, rows }: { required: boolean; rows: ActivationRow[] }) {
  const { pending, exec } = useAdminAction();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const found = rows.filter((r) => !q || `${r.display_name ?? ""} ${r.email ?? ""}`.toLowerCase().includes(q));
  const waiting = found.filter((r) => !r.activated_at);
  const done = found.filter((r) => r.activated_at);

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border-2 border-line bg-surface p-4 sm:p-5" aria-busy={pending}>
        <div className={pending ? "pointer-events-none opacity-60" : undefined}>
          <Toggle
            checked={required}
            onChange={(on) => exec(() => setActivationRequired(on), on ? "Đã bật mã kích hoạt." : "Đã tắt mã kích hoạt.", () => router.refresh())}
            label="Bắt nhập mã kích hoạt khi đăng ký"
          />
        </div>
        <p className="mt-2 max-w-2xl text-sm font-semibold text-ink-soft">
          {required
            ? "Đang bật: ai đăng ký mới phải nhập đúng mã của mình mới vào học được. Tài khoản đã có từ trước không bị hỏi."
            : "Đang tắt: ai đăng ký cũng vào học được ngay. Bật lên thì chỉ những tài khoản đăng ký từ lúc đó mới cần mã."}
        </p>
      </section>

      <section aria-labelledby="waiting">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="waiting" className="font-display text-xl font-extrabold">
            Chờ kích hoạt ({waiting.length})
          </h2>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            {rows.length > 0 && (
              <div className="relative min-w-0 flex-1 sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm tên hoặc email" aria-label="Tìm tên hoặc email" style={{ paddingLeft: "2.25rem" }} />
              </div>
            )}
            <Btn onClick={() => router.refresh()} aria-label="Tải lại danh sách">
              <RotateCw className="h-4 w-4" />
            </Btn>
          </div>
        </div>
        {!required && waiting.length > 0 && (
          <p className="mt-2 text-sm font-semibold text-ink-soft">Mã kích hoạt đang tắt nên những người này vẫn vào được. Bật lại thì họ phải nhập mã.</p>
        )}
        {waiting.length === 0 ? (
          <div className="mt-3">
            <EmptyState title={q ? "Không tìm thấy ai" : "Không có ai đang chờ"}>
              {q ? "Thử tìm bằng tên hoặc email khác." : "Khi có người đăng ký mới, mã của họ hiện ở đây để bạn sao chép."}
            </EmptyState>
          </div>
        ) : (
          <ul className="mt-2 divide-y-2 divide-line/10 border-y-2 border-line/10">
            {waiting.map((r) => (
              <li key={r.user_id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="truncate font-extrabold">{r.display_name ?? "Chưa đặt tên"}</p>
                  <p className="break-all text-sm font-semibold text-ink-soft">{r.email}</p>
                  <p className="text-xs font-semibold text-muted">
                    Đăng ký {when(r.created_at)}
                    {!r.email_confirmed && ", chưa xác nhận email"}
                  </p>
                  <p className="text-xs font-bold text-ink-soft">
                    {r.renewed && "Mã cũ đã hết hạn, đây là mã mới. "}Dùng được đến {when(r.expires_at)}
                  </p>
                </div>
                <CopyCode code={r.code} name={r.display_name ?? r.email ?? ""} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {done.length > 0 && (
        <section aria-labelledby="done">
          <h2 id="done" className="font-display text-lg font-extrabold">
            Đã kích hoạt ({done.length})
          </h2>
          <ul className="mt-2 divide-y-2 divide-line/10 border-y-2 border-line/10">
            {done.map((r) => (
              <li key={r.user_id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
                <span className="min-w-0 flex-1 basis-56 break-all">
                  <span className="font-bold">{r.display_name ?? "Chưa đặt tên"}</span> <span className="font-semibold text-ink-soft">{r.email}</span>
                </span>
                <span className="font-semibold text-muted">{when(r.activated_at!)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** The code itself is the button: one tap copies it. */
function CopyCode({ code, name }: { code: string; name: string }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <Btn
      aria-label={`Sao chép mã ${code} của ${name}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          toast(true, `Đã sao chép mã ${code}`);
        } catch {
          toast(false, "Trình duyệt không cho sao chép. Hãy bôi đen mã để chép tay.");
        }
      }}
    >
      <span className="select-text font-mono text-lg tracking-widest">{code}</span>
      {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4 text-pink" />}
    </Btn>
  );
}
