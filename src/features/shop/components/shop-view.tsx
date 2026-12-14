"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Coins, Loader2, Lock, RotateCcw, Sparkles, X } from "lucide-react";
import { useUser } from "@/features/shell/components/store-hydrator";
import { buyItems, buyStreakFreeze, saveOutfit } from "@/features/shop/actions";
import { Mascot } from "@/features/mascot/components/mascot";
import { ItemIcon } from "@/features/mascot/components/accessories";
import { NO_OUTFIT, type MascotConfig, type MascotMood } from "@/features/mascot/lib/mascot-data";
import { burstConfetti } from "@/features/shell/components/reward-overlay";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { sfx } from "@/shared/lib/sfx";
import { cn } from "@/shared/lib/utils";
import { useUserStore } from "@/features/profile/store/useUserStore";

export type ShopItem = {
  id: string;
  name: string;
  description: string | null;
  category: "accessory" | "skin";
  slot: "head" | "face" | "pet" | null;
  price: number;
  emoji: string | null;
};

type Rack = keyof MascotConfig;

const RACKS: { key: Rack; label: string; empty: string }[] = [
  { key: "head", label: "Đầu", empty: "Để đầu trần" },
  { key: "face", label: "Mặt", empty: "Không đeo gì" },
  { key: "pet", label: "Linh vật", empty: "Đi một mình" },
  { key: "skin", label: "Bộ lông", empty: "Lông Hồng" },
];

const rackOf = (item: ShopItem): Rack => (item.category === "skin" ? "skin" : (item.slot ?? "head"));
const emptyOf = (rack: Rack) => (rack === "skin" ? "default" : "none");
const sameOutfit = (a: MascotConfig, b: MascotConfig) => RACKS.every((r) => a[r.key] === b[r.key]);

function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(min-width: 1024px)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => false,
  );
}

export function ShopView({ items }: { items: ShopItem[] }) {
  const user = useUser();
  const patch = useUserStore((s) => s.patch);
  const confirm = useConfirm();
  const desktop = useIsDesktop();

  const equipped = user?.mascot ?? NO_OUTFIT;
  const [draft, setDraft] = useState<MascotConfig>(equipped);
  // When the saved outfit changes (after saving), start the next look from it.
  const [base, setBase] = useState(equipped);
  if (!sameOutfit(base, equipped)) {
    setBase(equipped);
    setDraft(equipped);
  }

  const [rack, setRack] = useState<Rack>("head");
  const [flash, setFlash] = useState(0);
  const [mood, setMood] = useState<MascotMood>("wave");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);
  const moodTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(moodTimer.current), []);

  if (!user) return null;

  const byId = new Map(items.map((i) => [i.id, i]));
  const owned = new Set(user.ownedItems);
  const toBuy = RACKS.map((r) => byId.get(draft[r.key])).filter((i): i is ShopItem => !!i && !owned.has(i.id));
  const total = toBuy.reduce((sum, i) => sum + i.price, 0);
  const short = total - user.coins;
  const dirty = !sameOutfit(draft, equipped);
  const shelf = items.filter((i) => rackOf(i) === rack);

  function cheer(next: MascotMood = "happy") {
    setMood(next);
    clearTimeout(moodTimer.current);
    moodTimer.current = setTimeout(() => setMood("idle"), 1400);
  }

  function flashToast(text: string, ok: boolean) {
    setToast({ text, ok });
    setTimeout(() => setToast(null), 2600);
  }

  function wear(r: Rack, id: string) {
    setDraft((d) => ({ ...d, [r]: d[r] === id ? emptyOf(r) : id }));
    setFlash((n) => n + 1);
    sfx.pop();
    cheer();
  }

  async function commit() {
    if (busy) return;
    if (toBuy.length) {
      const ok = await confirm({
        title: toBuy.length === 1 ? `Mua ${toBuy[0].name}?` : `Mua ${toBuy.length} món này?`,
        description: `${toBuy.map((i) => `${i.name} (${i.price} xu)`).join(", ")}. Tổng ${total} xu, còn lại ${user!.coins - total} xu. Mua xong Miu mặc luôn bộ này.`,
        confirmLabel: `Mua · ${total} xu`,
        icon: Coins,
      });
      if (!ok) return;
    }
    setBusy(true);
    setMood("thinking");
    if (toBuy.length) {
      const r = await buyItems(toBuy.map((i) => i.id));
      if (!r.ok) {
        setBusy(false);
        setMood("sad");
        sfx.wrong();
        return flashToast(r.error, false);
      }
      patch({ coins: r.coins, ownedItems: r.ownedItems });
      sfx.coin();
      burstConfetti(0.6);
    }
    const s = await saveOutfit(draft);
    setBusy(false);
    if (!s.ok) {
      setMood("sad");
      return flashToast(s.error, false);
    }
    patch({ mascot: s.mascot });
    setFlash((n) => n + 1);
    cheer("happy");
    flashToast(toBuy.length ? "Đã mua và mặc bộ mới!" : "Miu đã thay bộ mới!", true);
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-8">
      {/* ---------- The runway ---------- */}
      <section
        aria-label="Sàn diễn của Miu"
        className="stage sticky top-[66px] z-20 -mx-4 -mt-6 h-[clamp(330px,52svh,430px)] overflow-hidden text-white lg:top-24 lg:mx-0 lg:mt-0 lg:h-[calc(100svh-8rem)] lg:min-h-[540px] lg:rounded-[2rem]"
      >
        {/* spotlights from the rig above */}
        <span aria-hidden className="stage-beam" style={{ "--w": "62%", "--from": "-2deg", "--to": "2deg", "--t": "9s" } as React.CSSProperties} />
        <span aria-hidden className="stage-beam" style={{ "--w": "40%", "--c": "rgba(255,92,154,.55)", "--from": "24deg", "--to": "14deg", "--t": "7s", left: "18%" } as React.CSSProperties} />
        <span aria-hidden className="stage-beam" style={{ "--w": "40%", "--c": "rgba(180,140,255,.5)", "--from": "-24deg", "--to": "-14deg", "--t": "8s", left: "82%" } as React.CSSProperties} />
        {/* lamps */}
        <span aria-hidden className="absolute left-1/2 top-0 h-3 w-16 -translate-x-1/2 rounded-b-full bg-[#fff2f8] shadow-[0_0_30px_10px_rgba(255,220,240,.6)]" />
        <span aria-hidden className="absolute left-[18%] top-0 h-2.5 w-10 -translate-x-1/2 rounded-b-full bg-[#ff8fbf] shadow-[0_0_24px_8px_rgba(255,92,154,.55)]" />
        <span aria-hidden className="absolute left-[82%] top-0 h-2.5 w-10 -translate-x-1/2 rounded-b-full bg-[#cdb4ff] shadow-[0_0_24px_8px_rgba(180,140,255,.5)]" />
        <span aria-hidden className="stage-dust absolute inset-0 opacity-60" />

        {/* floor: a lit pool on a glossy platform */}
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-[24%] bg-gradient-to-b from-[#3a1033] to-[#12050f]" />
        <span aria-hidden className="absolute bottom-[14%] left-1/2 h-[13%] w-[78%] max-w-[460px] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,235,245,.55),rgba(255,120,180,.18)_60%,transparent)]" />
        <span aria-hidden className="absolute bottom-[15%] left-1/2 h-[9%] w-[60%] max-w-[360px] -translate-x-1/2 rounded-[50%] border border-[#ff8fbf]/50 bg-[#2a0c26]/60 shadow-[0_0_24px_rgba(255,92,154,.35)]" />

        {/* camera flash when a piece goes on */}
        <AnimatePresence>
          {flash > 0 && (
            <motion.span
              key={flash}
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_45%,rgba(255,245,250,.55),transparent)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 0.55, times: [0, 0.15, 1] }}
            />
          )}
        </AnimatePresence>

        <div className="relative flex h-full flex-col px-4 pb-3 pt-3 lg:px-6 lg:pb-5 lg:pt-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-lg font-extrabold leading-tight lg:text-2xl">Phòng thay đồ</h1>
              <p className="text-xs font-semibold text-white/60 lg:text-sm">Miu của {user.displayName}</p>
            </div>
            <p className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-sm font-bold ring-1 ring-white/15 backdrop-blur" aria-label={`${user.coins} xu`}>
              <Coins className="h-4 w-4 text-gold" />
              <span className="tabular">{user.coins}</span>
            </p>
          </div>

          {/* Miu on its mark */}
          <div className="flex min-h-0 flex-1 items-end justify-center pb-[6%]">
            <div className="stage-reflect">
              <Mascot mood={mood} config={draft} size={desktop ? 300 : 178} seasonal={false} groundShadow={false} />
            </div>
          </div>

          {/* the look being worn, piece by piece */}
          <div className="flex items-end justify-between gap-2">
            <ul className="flex gap-1.5" aria-label="Bộ đồ đang thử">
              {RACKS.map((r) => {
                const id = draft[r.key];
                const on = id !== emptyOf(r.key) || r.key === "skin";
                return (
                  <li key={r.key} className="relative">
                    <button
                      type="button"
                      onClick={() => setRack(r.key)}
                      aria-label={`${r.label}: ${byId.get(id)?.name ?? r.empty}`}
                      aria-pressed={rack === r.key}
                      className={cn(
                        "grid h-11 w-11 place-items-center overflow-hidden rounded-2xl bg-white/10 ring-1 ring-white/15 backdrop-blur transition-[box-shadow,background-color] lg:h-12 lg:w-12",
                        rack === r.key && "bg-white/20 ring-2 ring-[#ff8fbf]",
                      )}
                    >
                      {on ? (
                        <ItemIcon id={id} category={r.key === "skin" ? "skin" : "accessory"} size={r.key === "skin" ? 44 : 32} />
                      ) : (
                        <span className="text-xs font-bold text-white/85">{r.label}</span>
                      )}
                    </button>
                    {on && r.key !== "skin" && (
                      <button
                        type="button"
                        onClick={() => wear(r.key, id)}
                        aria-label={`Bỏ ${byId.get(id)?.name ?? "món này"}`}
                        className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-white text-[#2b0c28] shadow"
                      >
                        <X className="h-3 w-3" strokeWidth={3} />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <AnimatePresence>
              {dirty && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="flex items-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => setDraft(equipped)}
                    disabled={busy}
                    aria-label="Trả lại bộ đang mặc"
                    className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15 backdrop-blur"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={commit}
                    disabled={busy || short > 0}
                    className="inline-flex h-11 items-center gap-1.5 rounded-2xl bg-pink px-3.5 text-sm font-extrabold text-white shadow-[0_6px_24px_rgba(255,92,154,.5)] disabled:bg-white/15 disabled:text-white/60 disabled:shadow-none lg:px-5"
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : short > 0 ? (
                      <Lock className="h-4 w-4" />
                    ) : toBuy.length ? (
                      <Coins className="h-4 w-4" />
                    ) : (
                      <Check className="h-4 w-4" strokeWidth={3} />
                    )}
                    {short > 0 ? `Thiếu ${short} xu · ~${Math.ceil(short / 10)} bài` : toBuy.length ? `Mua ${toBuy.length} món · ${total}` : "Mặc bộ này"}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* ---------- The wardrobe ---------- */}
      <section aria-label="Tủ đồ" className="pt-5 lg:pt-0">
        <div className="hidden lg:block">
          <h2 className="font-display text-3xl font-extrabold">Tủ đồ của Miu</h2>
          <p className="mt-1 font-semibold text-ink-soft">Chạm để thử. Mỗi chỗ một món: phối mũ, kính và một linh vật đi cùng Miu.</p>
        </div>
        <p className="text-sm font-semibold text-ink-soft lg:hidden">Chạm để thử, phối mũ, kính và linh vật cùng lúc.</p>

        <div role="tablist" aria-label="Loại đồ" className="mt-4 grid grid-cols-4 gap-1 rounded-2xl bg-surface-2 p-1">
          {RACKS.map((r) => (
            <button
              key={r.key}
              role="tab"
              aria-selected={rack === r.key}
              onClick={() => setRack(r.key)}
              className={cn("relative h-10 rounded-xl text-sm font-extrabold", rack === r.key ? "text-white" : "text-ink-soft")}
            >
              {rack === r.key && <motion.span layoutId="rack-tab" className="absolute inset-0 rounded-xl bg-pink" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              <span className="relative">{r.label}</span>
            </button>
          ))}
        </div>

        <ul className="mt-4 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
          {[null, ...shelf].map((item) => {
            const id = item?.id ?? emptyOf(rack);
            const name = item?.name ?? RACKS.find((r) => r.key === rack)!.empty;
            const trying = draft[rack] === id;
            const wearing = equipped[rack] === id;
            const has = !item || owned.has(item.id);
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => (item ? wear(rack, id) : setDraft((d) => ({ ...d, [rack]: id })))}
                  aria-pressed={trying}
                  title={item?.description ?? undefined}
                  className="group w-full text-left"
                >
                  <span
                    className={cn(
                      "relative grid aspect-square place-items-center overflow-hidden rounded-[1.25rem] bg-pink-faint text-ink transition-[box-shadow,transform] group-active:scale-95",
                      trying ? "shadow-[0_0_0_3px_var(--color-pink)]" : "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-line)_12%,transparent)]",
                    )}
                  >
                    <ItemIcon id={id} category={rack === "skin" ? "skin" : "accessory"} size={rack === "skin" ? 92 : 62} />
                    {trying && (
                      <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-pink text-white">
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </span>
                  <span className="mt-1.5 block truncate text-sm font-bold leading-tight">{name}</span>
                  <span className="block text-xs font-semibold">
                    {wearing ? (
                      <span className="text-success">Đang mặc</span>
                    ) : has ? (
                      <span className="text-muted">Đã có</span>
                    ) : (
                      <span className={cn("inline-flex items-center gap-1", item!.price > user.coins ? "text-muted" : "text-ink-soft")}>
                        <Coins className="h-3.5 w-3.5 text-gold" />
                        <span className="tabular">{item!.price}</span>
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <RestDays
          freezes={user.streakFreezes}
          coins={user.coins}
          onBought={(coins, streakFreezes) => {
            patch({ coins, streakFreezes });
            cheer();
            flashToast("Đã thêm 1 ngày nghỉ phép", true);
          }}
          onError={(text) => flashToast(text, false)}
        />

        <p className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-muted">
          <Sparkles className="h-3.5 w-3.5 text-pink" /> Học bài và chơi game để kiếm xu: mỗi 3 XP được 1 xu.
        </p>
      </section>

      <AnimatePresence>
        {toast && (
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            role="status"
            className={cn(
              "fixed bottom-28 left-1/2 z-50 -translate-x-1/2 rounded-2xl px-5 py-3 font-extrabold text-white shadow-lg lg:bottom-8",
              toast.ok ? "bg-success" : "bg-danger",
            )}
          >
            {toast.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

const FREEZE_PRICE = 60;

/** Rest days: each one covers a missed day so the streak survives. */
function RestDays({ freezes, coins, onBought, onError }: { freezes: number; coins: number; onBought: (coins: number, freezes: number) => void; onError: (text: string) => void }) {
  const [busy, setBusy] = useState(false);
  const full = freezes >= 2;
  return (
    <div className="mt-8 flex flex-wrap items-center gap-4 rounded-3xl border-2 border-line bg-[#e8f6ff] p-4 dark:bg-[#16263a]">
      <span className="text-4xl" aria-hidden>
        🧊
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg font-extrabold">Ngày nghỉ phép · {freezes}/2</p>
        <p className="text-sm font-semibold text-ink-soft">Lỡ một ngày không học, chuỗi vẫn giữ nguyên. Tự dùng khi cần.</p>
      </div>
      <button
        type="button"
        disabled={busy || full || coins < FREEZE_PRICE}
        onClick={async () => {
          setBusy(true);
          const r = await buyStreakFreeze();
          setBusy(false);
          if (r.ok) onBought(r.coins, r.streakFreezes);
          else onError(r.error);
        }}
        className="inline-flex h-11 items-center gap-1.5 rounded-2xl border-2 border-line bg-surface px-4 text-sm font-extrabold shadow-brut-sm disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Coins className="h-4 w-4 text-gold" />}
        {full ? "Đã đủ" : coins < FREEZE_PRICE ? `Cần ${FREEZE_PRICE} xu` : `Mua · ${FREEZE_PRICE} xu`}
      </button>
    </div>
  );
}
