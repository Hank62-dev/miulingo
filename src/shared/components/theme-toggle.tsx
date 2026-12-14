"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { Check, SwatchBook, X } from "lucide-react";
import { SKINS, SKIN_BY_ID, isSkinId, type Skin, type SkinPref } from "@/shared/lib/themes";
import { cn } from "@/shared/lib/utils";

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-skin"] });
  return () => obs.disconnect();
}

export function useIsDark() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
}

export function useSkinPref(): SkinPref {
  return useSyncExternalStore(
    subscribe,
    () => {
      const s = document.documentElement.dataset.skin;
      return isSkinId(s) ? s : "auto";
    },
    () => "auto",
  );
}

/** Applies a theme now and remembers it on this device. "auto" follows the system light/dark setting. */
export function setSkin(pref: SkinPref) {
  const html = document.documentElement;
  try {
    if (pref === "auto") localStorage.removeItem("pl-skin");
    else localStorage.setItem("pl-skin", pref);
    localStorage.removeItem("pl-theme");
  } catch {}
  if (pref === "auto") {
    delete html.dataset.skin;
    html.classList.toggle("dark", window.matchMedia("(prefers-color-scheme: dark)").matches);
  } else {
    html.dataset.skin = pref;
    html.classList.toggle("dark", SKIN_BY_ID[pref].dark);
  }
}

/** Opens the theme gallery. */
export function ThemeButton({ className, withLabel }: { className?: string; withLabel?: boolean }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={btn}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label="Đổi giao diện"
        className={cn(
          "inline-flex h-10 items-center justify-center gap-2 rounded-xl border-2 border-line bg-surface shadow-brut-sm transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
          withLabel ? "shrink-0 whitespace-nowrap px-3 text-sm font-bold" : "w-10",
          className,
        )}
      >
        <SwatchBook className="h-5 w-5" />
        {withLabel && "Giao diện"}
      </button>
      <ThemeGallery
        open={open}
        onClose={() => {
          setOpen(false);
          btn.current?.focus();
        }}
      />
    </>
  );
}

function ThemeGallery({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pref = useSkinPref();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("[aria-checked='true']")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const drag = useDragControls();
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          // The whole overlay is the scroller (like an iOS sheet): some phone browsers won't scroll
          // a box inside a fixed layer, but they always scroll the fixed layer itself.
          className="fixed inset-0 z-[70] touch-pan-y overflow-y-auto overscroll-contain bg-black/45"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          // React events bubble through portals: stop them here so a parent (the "Thêm" sheet,
          // which drags to close) never steals the swipe meant to scroll this gallery.
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div
            className="flex min-h-full items-end justify-center pt-[12vh] sm:items-center sm:p-6"
            onClick={(e) => e.target === e.currentTarget && onClose()}
          >
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="theme-gallery-title"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
            // Like the "Thêm" sheet: pull the handle (or the title) down to close. Only those drag,
            // so swiping over the themes still scrolls the gallery.
            drag="y"
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => (info.offset.y > 80 || info.velocity.y > 500) && onClose()}
            className="w-full rounded-t-[1.75rem] border-2 border-b-0 border-line bg-bg p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-w-3xl sm:rounded-[1.75rem] sm:border-b-2 sm:p-6"
          >
            <div
              className="-mx-4 -mt-4 mb-1 flex cursor-grab touch-none justify-center pb-2 pt-4 active:cursor-grabbing sm:hidden"
              onPointerDown={(e) => drag.start(e)}
              aria-hidden
            >
              <span className="h-1.5 w-12 rounded-full bg-muted/40" />
            </div>
            <div className="flex touch-none items-start justify-between gap-3 sm:touch-auto" onPointerDown={(e) => !(e.target as Element).closest("button") && drag.start(e)}>
              <div>
                <h2 id="theme-gallery-title" className="font-display text-xl font-extrabold">
                  Giao diện
                </h2>
                <p className="mt-0.5 text-sm font-semibold text-ink-soft">Mỗi giao diện một phong cách, lúc nào cũng có màu hồng của Miu.</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Đóng" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl hover:bg-pink-faint">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div role="radiogroup" aria-label="Chọn giao diện" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Tile active={pref === "auto"} onPick={() => setSkin("auto")} name="Tự động" note="Sáng hay tối theo máy">
                <div className="grid h-full grid-cols-2">
                  <Preview skin={SKIN_BY_ID.miu} bare />
                  <Preview skin={SKIN_BY_ID.night} bare />
                </div>
              </Tile>
              {SKINS.map((s) => (
                <Tile key={s.id} active={pref === s.id} onPick={() => setSkin(s.id)} name={s.name} note={s.note}>
                  <Preview skin={s} />
                </Tile>
              ))}
            </div>
          </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Tile({ active, onPick, name, note, children }: { active: boolean; onPick: () => void; name: string; note: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onPick}
      className={cn(
        "group relative rounded-2xl p-1.5 text-left transition-[transform,background-color] duration-150 hover:bg-pink-faint active:scale-[0.97]",
        active && "bg-pink-faint",
      )}
    >
      <div className={cn("h-24 overflow-hidden rounded-xl border-2 transition-colors", active ? "border-pink" : "border-line/15")}>{children}</div>
      <div className="flex items-center gap-1.5 px-1 pb-0.5 pt-2">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-sm font-extrabold">{name}</span>
          <span className="block truncate text-xs font-semibold text-muted">{note}</span>
        </span>
        {active && (
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-pink text-white">
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
          </span>
        )}
      </div>
    </button>
  );
}

/** A miniature screen wearing the skin: background, one card, two text lines and a pink button. */
function Preview({ skin, bare }: { skin: Skin; bare?: boolean }) {
  return (
    <div data-skin={skin.id} className={cn("skin-preview h-full", bare ? "p-2" : "p-3")}>
      <div className="card flex h-full flex-col gap-1.5 p-2.5" style={{ borderRadius: "calc(var(--radius) * 0.55)" }}>
        <span className="h-1.5 w-3/4 rounded-full bg-ink" />
        <span className="h-1.5 w-1/2 rounded-full bg-muted" />
        <span className="mt-auto h-4 w-9 self-end rounded-md bg-pink shadow-brut-sm" />
      </div>
    </div>
  );
}
