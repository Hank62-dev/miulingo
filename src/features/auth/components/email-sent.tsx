"use client";

import { useEffect, useState, useTransition } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, ExternalLink, Loader2, MailCheck, RotateCw } from "lucide-react";
import { resendConfirmation } from "@/features/auth/actions";
import { Mascot } from "@/features/mascot/components/mascot";
import { buttonClass } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";

const RESEND_AFTER = 60;

/** Webmail for the common providers, so "Mở hộp thư" lands in the right inbox. */
function inboxFor(email: string): { name: string; url: string } | null {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  if (domain === "gmail.com" || domain === "googlemail.com") return { name: "Gmail", url: "https://mail.google.com/mail/u/0/#inbox" };
  if (/^(outlook|hotmail|live|msn)\./.test(domain)) return { name: "Outlook", url: "https://outlook.live.com/mail/0/" };
  if (domain.startsWith("yahoo.")) return { name: "Yahoo Mail", url: "https://mail.yahoo.com/" };
  if (domain === "icloud.com" || domain === "me.com") return { name: "iCloud Mail", url: "https://www.icloud.com/mail" };
  return null;
}

/** Replaces the sign-up form once the confirmation email is on its way. */
export function EmailSent({ email, onBack }: { email: string; onBack: () => void }) {
  const [wait, setWait] = useState(RESEND_AFTER);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const inbox = inboxFor(email);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  function resend() {
    setError(null);
    start(async () => {
      const r = await resendConfirmation(email);
      if (r.ok) {
        setResent(true);
        setWait(RESEND_AFTER);
      } else setError(r.error);
    });
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: "easeOut" }} role="status">
      <div className="flex items-end gap-3">
        <Mascot mood="happy" size={110} className="shrink-0" />
        <motion.span
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.2 }}
          className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-pink text-white shadow-brut-pink"
          aria-hidden
        >
          <MailCheck className="h-7 w-7" />
        </motion.span>
      </div>

      <h1 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl">Kiểm tra hộp thư nhé!</h1>
      <p className="mt-2 text-ink-soft">
        Miu vừa gửi thư xác nhận tới
        <span className="mt-1 block break-all font-display text-lg font-extrabold text-ink">{email}</span>
      </p>

      <ol className="mt-6 space-y-3">
        {[
          "Mở hộp thư của email trên.",
          "Tìm thư từ MiuLingo. Không thấy thì xem thêm mục Spam hoặc Quảng cáo.",
          "Bấm vào liên kết xác nhận trong thư, bạn sẽ được đưa thẳng vào app.",
        ].map((step, i) => (
          <li key={i} className="flex items-start gap-3">
            <span className="tabular grid h-7 w-7 shrink-0 place-items-center rounded-full bg-pink-faint font-display text-sm font-extrabold text-pink">{i + 1}</span>
            <span className="pt-0.5 font-semibold">{step}</span>
          </li>
        ))}
      </ol>

      {inbox && (
        <a href={inbox.url} target="_blank" rel="noopener noreferrer" className={cn(buttonClass("primary", "lg"), "mt-7 w-full")}>
          Mở {inbox.name} <ExternalLink className="h-4 w-4" />
        </a>
      )}

      <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2", inbox ? "mt-4" : "mt-7")}>
        <button
          type="button"
          onClick={resend}
          disabled={wait > 0 || pending}
          className="inline-flex h-10 items-center gap-2 rounded-xl px-1 text-sm font-bold text-pink disabled:text-muted"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />}
          {pending ? "Đang gửi lại…" : wait > 0 ? `Gửi lại sau ${wait}s` : "Gửi lại email"}
        </button>
        <button type="button" onClick={onBack} className="inline-flex h-10 items-center gap-2 rounded-xl px-1 text-sm font-bold text-ink-soft hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Sửa lại email
        </button>
      </div>

      {resent && !error && (
        <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-success">
          <CheckCircle2 className="h-4 w-4" /> Đã gửi lại, thư mới nhất mới dùng được.
        </p>
      )}
      {error && (
        <p className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-sm font-semibold text-danger" role="alert">
          {error}
        </p>
      )}
    </motion.div>
  );
}
