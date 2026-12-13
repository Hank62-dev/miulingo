"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CircleAlert, CircleCheck, Loader2, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ───────── Inputs ───────── */

export const inputClass =
  "w-full rounded-xl border-2 border-line bg-surface px-3 py-2 text-[15px] font-semibold outline-none transition-shadow placeholder:font-medium placeholder:text-muted focus:shadow-[0_0_0_3px_var(--pink-soft)] disabled:opacity-60";

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-sm font-extrabold">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs font-bold text-[#e5484d]">{error}</span> : hint && <span className="mt-1 block text-xs font-semibold text-muted">{hint}</span>}
    </label>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputClass, props.className)} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(inputClass, "min-h-24 resize-y leading-relaxed", props.className)} />;
}

export function Select({ options, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { options: readonly (string | { value: string; label: string })[] }) {
  return (
    <select {...props} className={cn(inputClass, "pr-8", props.className)}>
      {options.map((o) => {
        const v = typeof o === "string" ? o : o.value;
        return (
          <option key={v} value={v}>
            {typeof o === "string" ? (LEVEL_VI[o] ?? o) : o.label}
          </option>
        );
      })}
    </select>
  );
}

export const LEVEL_VI: Record<string, string> = { Beginner: "Cơ bản", Intermediate: "Trung cấp", Advanced: "Nâng cao" };

export function Toggle({ checked, onChange, label, ariaLabel }: { checked: boolean; onChange: (v: boolean) => void; label: string; ariaLabel?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 text-sm font-extrabold"
    >
      <span className={cn("relative h-6 w-11 rounded-full border-2 border-line transition-colors", checked ? "bg-success" : "bg-surface-2")}>
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 600, damping: 35 }}
          className={cn("absolute top-0.5 h-4 w-4 rounded-full border-2 border-line bg-surface", checked ? "right-0.5" : "left-0.5")}
        />
      </span>
      {label}
    </button>
  );
}

/* ───────── Buttons ───────── */

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "pink" | "plain" | "danger" | "ghost"; busy?: boolean; size?: "sm" | "md" };

export function Btn({ tone = "plain", busy, size = "md", className, children, disabled, ...props }: BtnProps) {
  return (
    <button
      {...props}
      disabled={disabled || busy}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-xl font-display font-extrabold disabled:cursor-not-allowed disabled:opacity-60",
        size === "sm" ? "h-9 px-3 text-sm" : "h-11 px-4",
        tone === "ghost" ? "text-ink-soft hover:bg-ink/5 active:scale-95" : "key-3d [--key-depth:3px]",
        tone === "pink" && "bg-pink text-white",
        tone === "plain" && "bg-surface",
        tone === "danger" && "bg-[#ffe4e4] text-[#c62828] dark:bg-[#3a1c1c] dark:text-[#ff8a8a]",
        className,
      )}
    >
      {busy && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

/** Delete button that asks for a second tap instead of a modal; the confirm state times out after 4s. */
export function ConfirmDelete({ onConfirm, label = "Xoá", what, size = "sm" }: { onConfirm: () => Promise<void> | void; label?: string; what: string; size?: "sm" | "md" }) {
  const [armed, setArmed] = useState(false);
  const [busy, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Btn
      tone={armed ? "danger" : "ghost"}
      size={size}
      busy={busy}
      aria-label={armed ? `Xác nhận xoá ${what}` : `Xoá ${what}`}
      onClick={() => {
        if (!armed) {
          setArmed(true);
          timer.current = setTimeout(() => setArmed(false), 4000);
          return;
        }
        clearTimeout(timer.current);
        start(async () => {
          await onConfirm();
          setArmed(false);
        });
      }}
    >
      <Trash2 className="h-4 w-4" />
      {armed ? "Bấm lần nữa để xoá" : label}
    </Btn>
  );
}

/* ───────── Toasts ───────── */

type Toast = { id: number; ok: boolean; text: string };
const ToastCtx = createContext<(ok: boolean, text: string) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((ok: boolean, text: string) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s.slice(-2), { id, ok, text }]);
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), ok ? 3200 : 6000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              className={cn(
                "pointer-events-auto flex max-w-md items-start gap-2 rounded-2xl border-2 border-line px-4 py-3 text-sm font-bold shadow-brut-sm",
                t.ok ? "bg-surface" : "bg-[#ffe4e4] text-[#9b1c1c] dark:bg-[#3a1c1c] dark:text-[#ffb4b4]",
              )}
            >
              {t.ok ? <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />}
              <span className="flex-1">{t.text}</span>
              <button type="button" aria-label="Đóng" onClick={() => setItems((s) => s.filter((x) => x.id !== t.id))}>
                <X className="h-4 w-4 opacity-60" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

type Result<T> = { ok: true; data?: T } | { ok: false; error: string };

/** Runs a server action in a transition and reports the outcome as a toast. */
export function useAdminAction() {
  const toast = useToast();
  const [pending, start] = useTransition();
  const exec = useCallback(
    <T,>(fn: () => Promise<Result<T>>, success?: string | ((data: T | undefined) => string), after?: (data: T | undefined) => void) =>
      start(async () => {
        const r = await fn();
        if (!r.ok) return toast(false, r.error);
        if (success) toast(true, typeof success === "function" ? success(r.data) : success);
        after?.(r.data);
      }),
    [toast],
  );
  return { pending, exec };
}

/* ───────── Layout bits ───────── */

export function AdminHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm font-semibold text-ink-soft">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-line/30 px-6 py-10 text-center">
      <p className="font-display text-lg font-extrabold">{title}</p>
      {children && <div className="mt-2 text-sm font-semibold text-ink-soft">{children}</div>}
    </div>
  );
}

export function StatusDot({ on, onLabel = "Đang hiện", offLabel = "Bản nháp" }: { on: boolean; onLabel?: string; offLabel?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink-soft">
      <span className={cn("h-2 w-2 rounded-full", on ? "bg-success" : "bg-muted")} />
      {on ? onLabel : offLabel}
    </span>
  );
}
