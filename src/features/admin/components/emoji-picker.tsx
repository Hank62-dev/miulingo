"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { EMOJI_GROUPS } from "@/features/admin/lib/emoji-data";
import { emojiUrl } from "@/shared/lib/emoji";
import { cn } from "@/shared/lib/utils";

const fold = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
/** True for a short run of emoji (what someone pastes in to use their own). */
const isEmoji = (t: string) => /^\p{Extended_Pictographic}/u.test(t.trim()) && [...t.trim()].length <= 8;

/** An emoji drawn as a Fluent 3D picture, falling back to the plain character if the picture is missing. */
export function EmojiImg({ emoji, className }: { emoji: string; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!emoji || failed === emoji) return <span className={cn("inline-grid place-items-center leading-none", className)}>{emoji}</span>;
  return (
    // A plain <img>: these are tiny, cached by the CDN, and next/image would only add a round trip.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={emojiUrl(emoji)} alt={emoji} loading="lazy" decoding="async" draggable={false} onError={() => setFailed(emoji)} className={cn("inline-block object-contain", className)} />
  );
}

/** The "Biểu tượng" box: shows the chosen icon; a click opens the icon library with search. */
export function EmojiPicker({ value, onChange, label = "Chọn biểu tượng" }: { value: string; onChange: (v: string) => void; label?: string }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [alignRight, setAlignRight] = useState(false);

  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const toggle = () => {
    const r = box.current?.getBoundingClientRect();
    // Open towards whichever side has room for the panel.
    if (r) setAlignRight(r.left + 320 > window.innerWidth);
    setQ("");
    setOpen((v) => !v);
  };
  const pick = (e: string) => {
    onChange(e);
    setOpen(false);
  };

  const term = fold(q.trim());
  const groups = EMOJI_GROUPS.map((g) => ({ ...g, items: term ? g.items.filter(([e, words]) => e === q.trim() || fold(words).includes(term)) : g.items })).filter((g) => g.items.length);
  const own = isEmoji(q) && !EMOJI_GROUPS.some((g) => g.items.some(([e]) => e === q.trim())) ? q.trim() : null;

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        aria-label={`${label}, đang chọn ${value || "không có"}`}
        className={cn(
          "grid h-11 w-full place-items-center rounded-xl border-2 border-line bg-surface transition-shadow hover:shadow-[0_0_0_3px_var(--pink-soft)]",
          open && "shadow-[0_0_0_3px_var(--pink-soft)]",
        )}
      >
        {value ? <EmojiImg emoji={value} className="h-7 w-7 text-2xl" /> : <span className="text-sm font-bold text-muted">Chọn</span>}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={`${id}-panel`}
            role="dialog"
            aria-label={label}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className={cn(
              "absolute top-full z-50 mt-1.5 w-[min(20rem,calc(100vw-2rem))] origin-top rounded-2xl border-2 border-line bg-surface-solid p-2 shadow-brut-sm",
              alignRight ? "right-0" : "left-0",
            )}
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <input
                ref={search}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  const first = own ?? groups[0]?.items[0]?.[0];
                  if (first) pick(first);
                }}
                placeholder="Tìm: cà phê, sân bay, travel..."
                aria-label="Tìm biểu tượng"
                className="h-10 w-full rounded-xl border-2 border-line/30 bg-surface pl-8 pr-8 text-sm font-semibold outline-none focus:border-pink"
              />
              {q && (
                <button type="button" onClick={() => setQ("")} aria-label="Xoá tìm kiếm" className="absolute right-1.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-ink">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="mt-2 max-h-72 overflow-y-auto overscroll-contain pr-0.5">
              {own && (
                <button type="button" onClick={() => pick(own)} className="mb-2 flex w-full items-center gap-2 rounded-xl bg-pink-faint px-3 py-2 text-left text-sm font-bold">
                  <EmojiImg emoji={own} className="h-6 w-6 text-xl" /> Dùng biểu tượng này
                </button>
              )}
              {groups.length === 0 && !own && (
                <p className="px-2 py-6 text-center text-sm font-semibold text-muted">Không thấy “{q}”. Thử từ khác, hoặc dán một emoji bất kỳ vào ô tìm.</p>
              )}
              {groups.map((g) => (
                <section key={g.name} className="mb-2">
                  <h3 className="sticky top-0 z-10 bg-surface-solid px-1 py-1 text-xs font-extrabold text-muted">{g.name}</h3>
                  <div className="grid grid-cols-7 gap-0.5">
                    {g.items.map(([e, words]) => (
                      <button
                        key={e}
                        type="button"
                        onClick={() => pick(e)}
                        title={words.split(" ").slice(0, 3).join(" ")}
                        aria-label={words.split(" ").slice(0, 2).join(" ")}
                        aria-pressed={e === value}
                        className={cn("grid aspect-square place-items-center rounded-xl transition-transform hover:scale-110 hover:bg-pink-faint focus-visible:outline-2 focus-visible:outline-pink", e === value && "bg-pink-soft ring-2 ring-pink")}
                      >
                        <EmojiImg emoji={e} className="h-7 w-7 text-2xl" />
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The labelled "Biểu tượng" field. Not a <label>: a label would forward clicks inside the panel to the button. */
export function EmojiField({ value, onChange, label = "Biểu tượng", className }: { value: string; onChange: (v: string) => void; label?: string; className?: string }) {
  return (
    <div className={className}>
      <span className="mb-1 block text-sm font-extrabold">{label}</span>
      <EmojiPicker value={value} onChange={onChange} label={label} />
    </div>
  );
}
