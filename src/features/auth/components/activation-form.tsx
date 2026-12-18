"use client";

import { useActionState, useState } from "react";
import { Loader2, LogOut } from "lucide-react";
import { signOut, signOutToLanding } from "@/features/auth/actions";
import { activateAccount, type ActivateState } from "@/features/auth/activation-actions";
import { Mascot } from "@/features/mascot/components/mascot";
import { Button } from "@/shared/ui/button";

/** Shown to a new account until it enters the code the admin gives out. */
export function ActivationForm({ email }: { email?: string }) {
  const [state, action, pending] = useActionState<ActivateState, FormData>(activateAccount, undefined);
  const [code, setCode] = useState("");
  return (
    <div>
      <Mascot mood="happy" size={110} />
      <h1 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl">Nhập mã kích hoạt</h1>
      <p className="mt-2 text-ink-soft">Tài khoản đã tạo xong. Hãy xin quản trị viên mã 6 ký tự của bạn rồi nhập vào đây để bắt đầu học.</p>
      {email && (
        <p className="mt-3 text-sm font-semibold text-ink-soft">
          Đang đăng nhập bằng <span className="break-all font-extrabold text-ink">{email}</span>
        </p>
      )}

      <form action={action} className="mt-6">
        <label htmlFor="code" className="block text-sm font-extrabold">
          Mã kích hoạt
        </label>
        <input
          id="code"
          name="code"
          value={code}
          onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6))}
          autoComplete="one-time-code"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoFocus
          required
          aria-invalid={!!state?.error}
          aria-describedby={state?.error ? "code-error" : undefined}
          className="mt-1.5 h-16 w-full rounded-2xl border-2 border-line bg-surface text-center font-mono text-3xl font-bold tracking-[0.3em] outline-none focus:border-pink"
        />
        {state?.error && (
          <p id="code-error" role="alert" className="mt-2 text-sm font-bold text-danger">
            {state.error}
          </p>
        )}
        <Button type="submit" size="lg" className="mt-5 w-full" disabled={pending || code.length !== 6}>
          {pending && <Loader2 className="h-5 w-5 animate-spin" />}
          {pending ? "Đang kiểm tra…" : "Kích hoạt"}
        </Button>
      </form>

      <div className="mt-6 border-t-2 border-line/15 pt-5">
        <p className="font-display text-lg font-extrabold">Chưa có mã?</p>
        <p className="mt-1 text-ink-soft">Bạn cứ thoát ra. Khi nào có mã thì đăng nhập lại đúng tài khoản này, trang nhập mã sẽ hiện lên. Mỗi mã dùng được trong 7 ngày.</p>
        <form action={signOutToLanding} className="mt-4">
          <Button type="submit" variant="secondary" className="w-full">
            Thoát về trang chủ
          </Button>
        </form>
        <form action={signOut} className="mt-2 text-center">
          <button type="submit" className="inline-flex h-10 items-center gap-2 text-sm font-bold text-ink-soft hover:text-ink">
            <LogOut className="h-4 w-4" /> Dùng tài khoản khác
          </button>
        </form>
      </div>
    </div>
  );
}
