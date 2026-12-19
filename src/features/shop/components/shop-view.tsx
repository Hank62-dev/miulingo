"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Coins, Loader2, Shirt, Sparkles } from "lucide-react";
import { buyStreakFreeze } from "@/features/shop/actions";
import { cn } from "@/shared/lib/utils";
import { useUserStore } from "@/features/profile/store/useUserStore";
import { PieceTile, RackTabs, rackOf, RoomToast, Stage, useFittingRoom, type ShopItem } from "./fitting-room";

/** What Miu does not have yet, to try on and buy. Bought pieces live in the wardrobe. */
export function ShopView({ items }: { items: ShopItem[] }) {
  const patch = useUserStore((s) => s.patch);
  const room = useFittingRoom(items);
  const { user, owned, rack, draft, wear, cheer, flashToast } = room;
  if (!user) return null;
  const shelf = items.filter((i) => rackOf(i) === rack && !owned.has(i.id));
  const ownedCount = items.filter((i) => owned.has(i.id)).length;

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-8">
      <Stage room={room} title="Phòng thử đồ" />

      <section aria-label="Cửa hàng" className="pt-5 lg:pt-0">
        <h2 className="hidden font-display text-3xl font-extrabold lg:block">Cửa hàng</h2>
        <p className="text-sm font-semibold text-ink-soft lg:mt-1 lg:text-base">Chạm để thử trước khi mua, phối mũ, kính và linh vật cùng lúc.</p>
        <Link href="/tu-do" className="mb-4 mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-pink-text hover:underline">
          <Shirt className="h-4 w-4" /> Tủ đồ của bạn có {ownedCount} món <ArrowRight className="h-4 w-4" />
        </Link>

        <RackTabs room={room} />

        {shelf.length === 0 ? (
          <p className="py-10 text-center font-bold text-ink-soft">Bạn đã có đủ đồ ở mục này rồi. Xem trong Tủ đồ nhé.</p>
        ) : (
          <ul className="mt-4 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
            {shelf.map((item) => (
              <li key={item.id}>
                <PieceTile id={item.id} rack={rack} name={item.name} hint={item.description} on={draft[rack] === item.id} onClick={() => wear(rack, item.id)}>
                  <span className={cn("inline-flex items-center gap-1", item.price > user.coins ? "text-muted" : "text-ink-soft")}>
                    <Coins className="h-3.5 w-3.5 text-gold" />
                    <span className="tabular">{item.price}</span>
                  </span>
                </PieceTile>
              </li>
            ))}
          </ul>
        )}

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

      <RoomToast room={room} />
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
