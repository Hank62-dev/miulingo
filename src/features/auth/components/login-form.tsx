"use client";

import { useActionState, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { signIn, signInWithGoogle, signUp, type AuthState } from "@/features/auth/actions";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { EmailSent } from "./email-sent";

type Mode = "signin" | "signup";

export function LoginForm({ next, initialError, initialMode }: { next: string; initialError?: string; initialMode: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [signInState, signInAction, signingIn] = useActionState<AuthState, FormData>(signIn, undefined);
  const [signUpState, signUpAction, signingUp] = useActionState<AuthState, FormData>(signUp, undefined);
  const state = mode === "signin" ? signInState : signUpState;
  const pending = signingIn || signingUp;
  const error = state?.error ?? (state ? undefined : initialError);
  // "Sửa lại email" hides the inbox screen for this sign-up result only.
  const [dismissed, setDismissed] = useState<AuthState>(undefined);

  if (mode === "signup" && signUpState?.sentTo && dismissed !== signUpState) {
    return <EmailSent email={signUpState.sentTo} onBack={() => setDismissed(signUpState)} />;
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
        {mode === "signin" ? "Chào mừng trở lại!" : "Bắt đầu hành trình"}
      </h1>
      <p className="mt-2 text-ink-soft">
        {mode === "signin" ? "Miu đang chờ bạn học bài hôm nay đó 🐾" : "Tạo tài khoản miễn phí, chỉ mất 30 giây."}
      </p>

      <div className="mt-6 grid grid-cols-2 rounded-2xl border-2 border-line bg-surface p-1" role="tablist">
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "relative h-10 rounded-xl font-display text-sm font-bold transition-colors",
              mode === m ? "text-white" : "text-ink-soft hover:text-ink",
            )}
          >
            {mode === m && (
              <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-xl bg-obsidian dark:bg-pink" transition={{ type: "spring", stiffness: 500, damping: 35 }} />
            )}
            <span className="relative">{m === "signin" ? "Đăng nhập" : "Đăng ký"}</span>
          </button>
        ))}
      </div>

      <form action={signInWithGoogle} className="mt-6">
        <input type="hidden" name="next" value={next} />
        <Button type="submit" variant="secondary" size="lg" className="w-full">
          <GoogleIcon /> Tiếp tục với Google
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-muted">
        <span className="h-0.5 flex-1 bg-line/15" /> hoặc dùng email <span className="h-0.5 flex-1 bg-line/15" />
      </div>

      <form action={mode === "signin" ? signInAction : signUpAction} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={next} />
        <AnimatePresence initial={false}>
          {mode === "signup" && (
            // The slide needs overflow-hidden, which would clip the input's focus shadow: the inner
            // padding gives the shadow room and the negative margins keep the layout where it was.
            <motion.div
              initial={{ height: 0, opacity: 0, marginTop: 0, marginBottom: 0 }}
              animate={{ height: "auto", opacity: 1, marginTop: -12, marginBottom: 4 }}
              exit={{ height: 0, opacity: 0, marginTop: 0, marginBottom: 0 }}
              className="-mx-3 overflow-hidden"
            >
              <div className="p-3">
                <Field label="Tên của bạn" name="name" autoComplete="name" placeholder="Ví dụ: Ngọc Anh" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <Field label="Email" name="email" type="email" autoComplete="email" placeholder="ban@email.com" />
        <Field
          label="Mật khẩu"
          name="password"
          type="password"
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          placeholder="Ít nhất 6 ký tự"
        />

        <AnimatePresence mode="wait">
          {error && (
            <motion.p key={error} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="animate-shake rounded-xl border-2 border-danger bg-danger-soft px-3 py-2 text-sm font-semibold" role="alert">
              {error}
            </motion.p>
          )}
        </AnimatePresence>

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending && <Loader2 className="h-5 w-5 animate-spin" />}
          {mode === "signin" ? "Đăng nhập" : "Tạo tài khoản"}
        </Button>
      </form>
    </div>
  );
}

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-bold">{label}</span>
      <input
        {...props}
        className="h-12 w-full rounded-2xl border-2 border-line bg-surface px-4 text-[15px] outline-none transition-shadow placeholder:text-muted focus:shadow-brut-pink"
      />
    </label>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.07-1.1-.16-1.6H12z" />
    </svg>
  );
}
