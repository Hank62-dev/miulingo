"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, CircleAlert, CircleCheck, Loader2, Plus, Save, Sparkles, Trash2, Undo2, X } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { useConfirm } from "@/shared/ui/confirm-dialog";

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

/** Lowercase, without Vietnamese accents, for matching what is typed against the list. */
const fold = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().trim();

/**
 * A text box with a dropdown of known choices (topics, categories): ▾ or ↓ opens the whole list,
 * typing narrows it, and a value that isn't in the list is still allowed, as a new choice.
 */
export function ComboInput({
  value,
  onChange,
  options,
  required,
  placeholder,
  newLabel = "Dùng mục mới",
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  required?: boolean;
  placeholder?: string;
  newLabel?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  // Opened with ▾ (or with a value already from the list): show everything, not just matches.
  const [showAll, setShowAll] = useState(false);
  const [active, setActive] = useState(-1);

  const choices = [...new Set(options.filter(Boolean))];
  const q = fold(value);
  const list = showAll || !q ? choices : choices.filter((o) => fold(o).includes(q));
  const isNew = Boolean(value.trim()) && !choices.some((o) => fold(o) === q);

  const show = (all: boolean) => {
    setShowAll(all);
    setActive(Math.max(0, (all ? choices : list).findIndex((o) => fold(o) === q)));
    setOpen(true);
  };
  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    input.current?.focus();
  };

  return (
    <div className="relative">
      <input
        ref={input}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off"
        required={required}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setShowAll(false);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => show(true)}
        onClick={() => !open && show(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (!open) return show(true);
            const step = e.key === "ArrowDown" ? 1 : -1;
            setActive((i) => (list.length ? (i + step + list.length) % list.length : -1));
          } else if (e.key === "Enter" && open && list[active]) {
            e.preventDefault();
            pick(list[active]);
          } else if (e.key === "Escape" && open) {
            e.preventDefault();
            setOpen(false);
          }
        }}
        className={cn(inputClass, "pr-10")}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={open ? "Đóng danh sách" : "Mở danh sách"}
        // Keep focus in the box, so the list doesn't close and reopen.
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => (open ? setOpen(false) : (input.current?.focus(), show(true)))}
        className="absolute inset-y-0 right-0 grid w-10 place-items-center text-ink-soft hover:text-ink"
      >
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (list.length > 0 || isNew) && (
        <ul
          id={`${id}-list`}
          role="listbox"
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border-2 border-line bg-surface-solid p-1 shadow-brut-sm"
        >
          {list.map((o, i) => {
            const selected = fold(o) === q;
            return (
              <li
                key={o}
                id={`${id}-${i}`}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(o)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-[15px] font-semibold",
                  i === active && "bg-pink-faint",
                  selected && "text-pink",
                )}
              >
                {o}
                {selected && <Check className="h-4 w-4 shrink-0" aria-hidden />}
              </li>
            );
          })}
          {isNew && (
            <li className="flex items-center gap-2 border-t-2 border-dashed border-line/30 px-3 py-2 text-sm font-bold text-ink-soft" aria-hidden>
              <Plus className="h-4 w-4 text-pink" /> {newLabel}: “{value.trim()}”
            </li>
          )}
        </ul>
      )}
    </div>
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

/** Delete button that asks in a confirm dialog before anything is removed. */
export function ConfirmDelete({ onConfirm, label = "Xoá", what, size = "sm", detail }: { onConfirm: () => Promise<void> | void; label?: string; what: string; size?: "sm" | "md"; detail?: string }) {
  const [busy, start] = useTransition();
  const confirm = useConfirm();
  return (
    <Btn
      tone="ghost"
      size={size}
      busy={busy}
      aria-label={`Xoá ${what}`}
      onClick={async () => {
        const ok = await confirm({
          title: `Xoá ${what}?`,
          description: detail ?? "Thao tác này không hoàn tác được.",
          confirmLabel: "Xoá",
          tone: "danger",
        });
        if (ok) start(async () => void (await onConfirm()));
      }}
    >
      <Trash2 className="h-4 w-4" />
      {label}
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

/* ───────── Editing pages ───────── */

/** Asks the browser to warn before leaving the page while there are unsaved changes. */
export function useUnsaved(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
}

/**
 * The bar every editor ends with, pinned to the bottom of the screen: whether there are unsaved changes,
 * whether learners can see the item, and Save (also Ctrl+S / ⌘S). Nothing asks "are you sure?" to save.
 */
export function EditorBar({
  dirty,
  saving,
  onSave,
  onDiscard,
  isPublic,
  onPublicChange,
  isNew,
}: {
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard?: () => void;
  isPublic: boolean;
  onPublicChange: (v: boolean) => void;
  /** Not saved even once yet: the button says "Tạo" and is always on. */
  isNew?: boolean;
}) {
  const save = useRef(onSave);
  useEffect(() => {
    save.current = onSave;
  });
  const canSave = (dirty || isNew) && !saving;
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (canSave) save.current();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [canSave]);
  useUnsaved(dirty);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-surface-solid/95 px-4 py-2.5 backdrop-blur lg:left-60">
      <div className="mx-auto flex max-w-6xl items-center gap-3">
        <Toggle checked={isPublic} onChange={onPublicChange} label={isPublic ? "Học viên thấy" : "Bản nháp"} ariaLabel="Hiện cho học viên" />
        <p className="hidden min-w-0 flex-1 truncate text-sm font-bold sm:block" aria-live="polite">
          {isNew ? (
            <span className="text-ink-soft">Chưa tạo</span>
          ) : dirty ? (
            <span className="inline-flex items-center gap-1.5 text-pink-text">
              <span className="h-2 w-2 rounded-full bg-pink" /> Có thay đổi chưa lưu
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-ink-soft">
              <Check className="h-4 w-4 text-success" /> Đã lưu
            </span>
          )}
        </p>
        <div className="ml-auto flex items-center gap-2">
          {dirty && onDiscard && !isNew && (
            <Btn tone="ghost" onClick={onDiscard} disabled={saving} className="px-3">
              <Undo2 className="h-4 w-4" /> <span className="hidden sm:inline">Bỏ thay đổi</span>
            </Btn>
          )}
          <Btn tone="pink" onClick={onSave} busy={saving} disabled={!canSave && !saving} title="Ctrl+S">
            {!saving && <Save className="h-4 w-4" />} {isNew ? "Tạo" : "Lưu"}
            <kbd className="ml-1 hidden rounded border border-white/40 px-1 text-[10px] font-bold opacity-80 lg:inline">Ctrl S</kbd>
          </Btn>
        </div>
      </div>
    </div>
  );
}

/** Seconds since `on` turned true, for "AI đang soạn… 12 giây". */
export function useElapsed(on: boolean) {
  const [s, setS] = useState(0);
  useEffect(() => {
    if (!on) return;
    const start = Date.now();
    const t = setInterval(() => setS(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => {
      clearInterval(t);
      setS(0);
    };
  }, [on]);
  return s;
}

/** "AI đang soạn… 8 giây", shown while an AI job runs. */
export function AiWorking({ on, text = "AI đang soạn" }: { on: boolean; text?: string }) {
  const s = useElapsed(on);
  if (!on) return null;
  return (
    <p className="flex items-center gap-2 text-sm font-bold text-ink-soft" role="status">
      <Loader2 className="h-4 w-4 animate-spin text-pink" /> {text}… <span className="tabular text-muted">{s} giây</span>
      {s >= 20 && <span className="font-semibold text-muted">Máy chủ AI đang đông, Miu vẫn đang thử.</span>}
    </p>
  );
}

/** The pink box where an editor asks AI to draft something. */
export function AiPanel({ title, children, pending, className }: { title: string; children: React.ReactNode; pending?: boolean; className?: string }) {
  return (
    <section className={cn("rounded-2xl bg-pink-faint p-4 dark:bg-white/[0.04]", className)}>
      <h2 className="mb-3 flex items-center gap-1.5 font-display text-base font-extrabold">
        <Sparkles className="h-4 w-4 text-pink" /> {title}
      </h2>
      {children}
      {pending !== undefined && <div className="mt-3 empty:hidden">{pending && <AiWorking on />}</div>}
    </section>
  );
}

/** Settings most people never need (codes in links, etc.), folded away. */
export function Advanced({ children, label = "Nâng cao" }: { children: React.ReactNode; label?: string }) {
  return (
    <details className="group">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-sm font-extrabold text-ink-soft hover:text-ink [&::-webkit-details-marker]:hidden">
        <ChevronDown className="h-4 w-4 -rotate-90 transition-transform group-open:rotate-0" /> {label}
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}
