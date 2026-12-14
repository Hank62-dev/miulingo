"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { unlockAdmin, type UnlockState } from "@/features/admin/lock-actions";

/** Shown instead of the admin area until this device enters the admin passcode. */
export function AdminLock() {
  const [state, action, pending] = useActionState<UnlockState, FormData>(unlockAdmin, undefined);
  const [show, setShow] = useState(false);
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-10">
      <form action={action} className="w-full max-w-sm">
        <span className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-line bg-pink-soft text-pink shadow-brut-sm">
          <LockKeyhole className="h-7 w-7" strokeWidth={2.4} />
        </span>
        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight">Khu quản trị đang khóa</h1>
        <p className="mt-1 text-sm font-semibold text-ink-soft">Nhập mật khẩu quản trị để mở trên thiết bị này trong 12 giờ.</p>

        <label htmlFor="passcode" className="mt-6 block text-sm font-extrabold">
          Mật khẩu quản trị
        </label>
        <div className="relative mt-1.5">
          <input
            id="passcode"
            name="passcode"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            autoFocus
            required
            aria-invalid={!!state?.error}
            aria-describedby={state?.error ? "passcode-error" : undefined}
            className="h-12 w-full rounded-xl border-2 border-line bg-surface pl-3.5 pr-12 font-semibold outline-none focus:border-pink"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-ink-soft hover:bg-pink-faint"
          >
            {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
        {state?.error && (
          <p id="passcode-error" role="alert" className="mt-2 text-sm font-bold text-danger">
            {state.error}
          </p>
        )}

        <button type="submit" disabled={pending} className="key-3d mt-5 h-12 w-full rounded-xl bg-pink font-display font-extrabold text-white disabled:opacity-60">
          {pending ? "Đang kiểm tra..." : "Mở khóa"}
        </button>
        <Link href="/home" className="mt-4 block text-center text-sm font-bold text-ink-soft hover:text-ink">
          Về trang học
        </Link>
      </form>
    </main>
  );
}
