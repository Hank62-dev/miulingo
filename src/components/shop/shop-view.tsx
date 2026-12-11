"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Coins, Loader2, Lock, Sparkles } from "lucide-react";
import { buyItem, equipItem } from "@/app/actions/shop";
import { Mascot } from "@/components/mascot/mascot";
import { ItemIcon } from "@/components/mascot/accessories";
import { burstConfetti } from "@/components/layout/reward-overlay";
import { sfx } from "@/lib/sfx";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/store/useUserStore";

export type ShopItem = {
  id: string;
  name: string;
  description: string | null;
  category: "accessory" | "skin";
  price: number;
  emoji: string | null;
};

const DEFAULTS: Record<ShopItem["category"], ShopItem> = {
  accessory: { id: "none", name: "Không đeo gì", description: "Miu tự nhiên nhất.", category: "accessory", price: 0, emoji: "✨" },
  skin: { id: "default", name: "Lông Hồng", description: "Bộ lông nguyên bản của Miu.", category: "skin", price: 0, emoji: "🩷" },
};

const TABS = [
  { key: "accessory", label: "Phụ kiện" },
  { key: "skin", label: "Bộ lông" },
] as const;

export function ShopView({ items }: { items: ShopItem[] }) {
  const user = useUserStore((s) => s.user);
  const patch = useUserStore((s) => s.patch);
  const say = useUserStore((s) => s.say);
  const [tab, setTab] = useState<ShopItem["category"]>("accessory");
  const [preview, setPreview] = useState<{ accessory?: string; skin?: string }>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);

  if (!user) return null;
  const owned = new Set(["none", "default", ...user.ownedItems]);
  const equipped = user.mascot;
  const shown = { ...equipped, ...preview };
  const list = [DEFAULTS[tab], ...items.filter((i) => i.category === tab)];

  function flash(text: string, ok: boolean) {
    setToast({ text, ok });
    setTimeout(() => setToast(null), 2600);
  }

  async function equip(item: ShopItem) {
    setBusy(item.id);
    const r = await equipItem(item.category, item.id);
    setBusy(null);
    if (!r.ok) return flash(r.error, false);
    patch({ mascot: r.mascot });
    setPreview({});
    sfx.pop();
  }

  async function buy(item: ShopItem) {
    setBusy(item.id);
    const r = await buyItem(item.id);
    if (!r.ok) {
      setBusy(null);
      sfx.wrong();
      return flash(r.error, false);
    }
    patch({ coins: r.coins, ownedItems: r.ownedItems });
    sfx.coin();
    burstConfetti(0.6);
    say("happy", `Cảm ơn! Mình thích ${item.name.toLowerCase()} lắm!`, 3000);
    flash(`Đã mua ${item.name}!`, true);
    await equip(item);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card bg-dots flex flex-col items-center gap-3 p-6">
          <Mascot mood={busy ? "thinking" : "happy"} config={shown} size={200} />
          <div className="text-center">
            <p className="font-display text-xl font-extrabold">Miu của {user.displayName}</p>
            {(preview.accessory || preview.skin) && <p className="text-sm font-semibold text-pink">Đang thử đồ · chưa lưu</p>}
          </div>
          <div className="chip h-11 bg-gold-soft px-4 text-base">
            <Coins className="h-5 w-5 text-gold" />
            <span className="tabular font-extrabold">{user.coins}</span> xu
          </div>
          <p className="text-center text-xs font-semibold text-muted">Học bài và chơi game để kiếm thêm xu. Mỗi 3 XP = 1 xu.</p>
        </div>
      </aside>

      <section className="space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Cửa hàng</h1>
            <p className="text-ink-soft">Bấm để thử, mua bằng xu kiếm được khi học.</p>
          </div>
          <div className="flex rounded-2xl border-2 border-line bg-surface p-1 shadow-brut-sm" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={cn("relative h-9 rounded-xl px-4 text-sm font-extrabold", tab === t.key ? "text-white" : "text-ink-soft")}
              >
                {tab === t.key && <motion.span layoutId="shop-tab" className="absolute inset-0 rounded-xl bg-pink" />}
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((item) => {
            const has = owned.has(item.id);
            const isOn = equipped[item.category] === item.id;
            const trying = preview[item.category] === item.id;
            const short = item.price - user.coins;
            return (
              <div
                key={item.id}
                className={cn("card flex flex-col gap-3 p-4 transition-transform", trying && "-translate-y-1 shadow-brut-pink", isOn && "bg-pink-faint")}
              >
                <button
                  type="button"
                  onClick={() => setPreview((p) => ({ ...p, [item.category]: trying ? undefined : item.id }))}
                  className="flex items-center gap-3 text-left"
                  aria-label={`Thử ${item.name}`}
                >
                  <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-line bg-pink-faint text-ink">
                    <ItemIcon id={item.id} category={item.category} size={item.category === "skin" ? 52 : 44} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display font-extrabold leading-tight">{item.name}</span>
                    <span className="block text-xs text-ink-soft">{item.description}</span>
                  </span>
                </button>
                <div className="mt-auto">
                  {isOn ? (
                    <span className="flex h-10 items-center justify-center gap-1.5 rounded-xl border-2 border-line bg-success text-sm font-extrabold text-white">
                      <Check className="h-4 w-4" /> Đang dùng
                    </span>
                  ) : has ? (
                    <button
                      type="button"
                      onClick={() => equip(item)}
                      disabled={!!busy}
                      className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-line bg-surface text-sm font-extrabold shadow-brut-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                    >
                      {busy === item.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Trang bị
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => buy(item)}
                      disabled={!!busy || short > 0}
                      className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-line bg-pink text-sm font-extrabold text-white shadow-brut-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:bg-surface-2 disabled:text-muted disabled:shadow-none"
                    >
                      {busy === item.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : short > 0 ? (
                        <>
                          <Lock className="h-4 w-4" /> Thiếu {short} xu
                        </>
                      ) : (
                        <>
                          <Coins className="h-4 w-4" /> Mua · {item.price} xu
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <AnimatePresence>
        {toast && (
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            role="status"
            className={cn(
              "card fixed bottom-24 left-1/2 z-50 -translate-x-1/2 px-5 py-3 font-extrabold lg:bottom-8",
              toast.ok ? "bg-success text-white" : "bg-danger text-white",
            )}
          >
            {toast.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
