"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CircleHelp, Trash2, type LucideIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";

export type ConfirmOptions = {
  title: string;
  description?: React.ReactNode;
  /** Label of the button that goes ahead, e.g. "Xoá", "Lưu", "Mua". */
  confirmLabel?: string;
  cancelLabel?: string;
  /** danger = red button and a bin icon, for things that cannot be undone. */
  tone?: "danger" | "default";
  icon?: LucideIcon;
};

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

const ConfirmCtx = createContext<((o: ConfirmOptions) => Promise<boolean>) | null>(null);

/**
 * `const confirm = useConfirm(); if (!(await confirm({ title: "Xoá bộ từ?" }))) return;`
 * Resolves true only when the person presses the confirm button.
 */
export function useConfirm() {
  const ctx = useContext(ConfirmCtx);
  if (!ctx) throw new Error("useConfirm needs <ConfirmProvider>");
  return ctx;
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const confirm = useCallback(
    (o: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setPending((prev) => {
          prev?.resolve(false);
          return { ...o, resolve };
        });
      }),
    [],
  );
  const close = useCallback((ok: boolean) => {
    setPending((p) => {
      p?.resolve(ok);
      return null;
    });
  }, []);
  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      <ConfirmDialog pending={pending} onClose={close} />
    </ConfirmCtx.Provider>
  );
}

function ConfirmDialog({ pending, onClose }: { pending: Pending | null; onClose: (ok: boolean) => void }) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const open = Boolean(pending);
  const danger = pending?.tone === "danger";

  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    // Destructive actions start on "Huỷ" so a stray Enter never deletes anything.
    (danger ? cancelRef : confirmRef).current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose(false);
      if (e.key === "Tab") {
        const els = [cancelRef.current, confirmRef.current].filter(Boolean) as HTMLElement[];
        const i = els.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        els[(i + (e.shiftKey ? els.length - 1 : 1)) % els.length]?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      returnFocus.current?.focus?.();
    };
  }, [open, danger, onClose]);

  if (typeof document === "undefined") return null;
  const Icon = pending?.icon ?? (danger ? Trash2 : CircleHelp);

  return createPortal(
    <AnimatePresence>
      {pending && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (e.target === e.currentTarget) onClose(false);
          }}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby={pending.description ? "confirm-desc" : undefined}
            initial={{ y: 24, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 16, scale: 0.98, opacity: 0 }}
            transition={{ type: "spring", stiffness: 480, damping: 34 }}
            className="w-full max-w-sm rounded-[1.5rem] border-2 border-line bg-surface-solid p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-brut-lg sm:pb-5"
          >
            <span
              className={cn(
                "grid h-12 w-12 place-items-center rounded-2xl border-2 border-line",
                danger ? "bg-danger-soft text-danger" : "bg-pink-soft text-pink",
              )}
            >
              <Icon className="h-6 w-6" strokeWidth={2.4} />
            </span>
            <h2 id="confirm-title" className="mt-4 font-display text-xl font-extrabold leading-snug tracking-tight">
              {pending.title}
            </h2>
            {pending.description && (
              <div id="confirm-desc" className="mt-1.5 text-sm font-semibold text-ink-soft">
                {pending.description}
              </div>
            )}
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => onClose(false)}
                className="key-3d h-12 rounded-xl bg-surface-solid font-display font-extrabold [--key-depth:3px]"
              >
                {pending.cancelLabel ?? "Huỷ"}
              </button>
              <button
                ref={confirmRef}
                type="button"
                onClick={() => onClose(true)}
                className={cn("key-3d h-12 rounded-xl font-display font-extrabold text-white [--key-depth:3px]", danger ? "bg-danger" : "bg-pink")}
              >
                {pending.confirmLabel ?? "Đồng ý"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
