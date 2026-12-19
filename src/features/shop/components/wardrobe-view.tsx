"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { BookmarkPlus, Check, Loader2, Plus, Trash2 } from "lucide-react";
import { MascotStill } from "@/features/mascot/components/mascot";
import type { MascotConfig } from "@/features/mascot/lib/mascot-data";
import { deleteLook, saveLook } from "@/features/shop/actions";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { safeAction } from "@/shared/lib/safe-action";
import { cn } from "@/shared/lib/utils";
import { emptyOf, PieceTile, RACKS, RackTabs, rackOf, RoomToast, sameOutfit, Stage, useFittingRoom, type FittingRoom, type ShopItem } from "./fitting-room";

export type Look = { id: string; name: string; outfit: MascotConfig };
const MAX_LOOKS = 12;

/** Everything Miu owns, and the outfits kept for one-tap changes. */
export function WardrobeView({ items, looks }: { items: ShopItem[]; looks: Look[] }) {
  const room = useFittingRoom(items);
  const { user, owned, rack, draft, equipped, wear, takeOff } = room;
  if (!user) return null;
  const mine = items.filter((i) => rackOf(i) === rack && owned.has(i.id));
  const empty = emptyOf(rack);

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-8">
      <Stage room={room} title="Tủ đồ" />

      <div className="space-y-7 pt-5 lg:pt-0">
        <Looks room={room} looks={looks} />

        <section aria-labelledby="pieces">
          <h2 id="pieces" className="mb-3 font-display text-xl font-extrabold">
            Đồ của Miu
          </h2>
          <RackTabs room={room} />
          <ul className="mt-4 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
            {[null, ...mine].map((item) => {
              const id = item?.id ?? empty;
              return (
                <li key={id}>
                  <PieceTile
                    id={id}
                    rack={rack}
                    name={item?.name ?? RACKS.find((r) => r.key === rack)!.empty}
                    hint={item?.description}
                    on={draft[rack] === id}
                    onClick={() => (item ? wear(rack, id) : takeOff(rack))}
                  >
                    {equipped[rack] === id && <span className="text-success">Đang mặc</span>}
                  </PieceTile>
                </li>
              );
            })}
            <li>
              <Link href="/shop" className="group block">
                <span className="grid aspect-square place-items-center rounded-[1.25rem] border-2 border-dashed border-line/25 text-muted transition-colors group-hover:border-pink group-hover:text-pink">
                  <Plus className="h-8 w-8" />
                </span>
                <span className="mt-1.5 block text-sm font-bold leading-tight">Mua thêm</span>
              </Link>
            </li>
          </ul>
        </section>
      </div>

      <RoomToast room={room} />
    </div>
  );
}

function Looks({ room, looks }: { room: FittingRoom; looks: Look[] }) {
  const { draft, equipped, busy, putOn, flashToast } = room;
  const confirm = useConfirm();
  const [name, setName] = useState("");
  const [saving, startSave] = useTransition();
  const [removing, startRemove] = useTransition();
  const kept = looks.find((l) => sameOutfit(l.outfit, draft));
  const full = looks.length >= MAX_LOOKS;

  const save = () =>
    startSave(async () => {
      const r = await safeAction(saveLook(name.trim() || `Bộ ${looks.length + 1}`, draft));
      if (r.ok) setName("");
      flashToast(r.ok ? "Đã lưu bộ này vào tủ." : r.error, r.ok);
    });
  const remove = async (look: Look) => {
    const ok = await confirm({ title: `Bỏ bộ "${look.name}"?`, description: "Chỉ bỏ cách phối này. Các món đồ vẫn còn trong tủ.", confirmLabel: "Bỏ bộ này", tone: "danger" });
    if (!ok) return;
    startRemove(async () => {
      const r = await safeAction(deleteLook(look.id));
      if (!r.ok) flashToast(r.error, false);
    });
  };

  return (
    <section aria-labelledby="looks">
      <h2 id="looks" className="font-display text-xl font-extrabold">
        Bộ đã phối
      </h2>
      {looks.length === 0 ? (
        <p className="mt-1 text-sm font-semibold text-ink-soft">Phối một bộ ưng ý ở bên dưới rồi lưu lại. Lần sau chạm một cái là Miu thay cả bộ.</p>
      ) : (
        <ul className="-mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-2 pt-1 [scrollbar-width:thin] lg:mx-0 lg:px-1">
          {looks.map((l) => {
            const on = sameOutfit(l.outfit, equipped);
            return (
              <li key={l.id} className="relative w-28 shrink-0">
                <button
                  type="button"
                  disabled={busy}
                  aria-pressed={on}
                  aria-label={`Mặc bộ ${l.name}`}
                  onClick={() => putOn(l.outfit, `Miu đã mặc bộ "${l.name}".`)}
                  className="group block w-full text-left"
                >
                  <span
                    className={cn(
                      "grid h-32 place-items-center overflow-hidden rounded-[1.25rem] bg-pink-faint pt-4 transition-[box-shadow,transform] group-active:scale-95",
                      on ? "shadow-[0_0_0_3px_var(--color-pink)]" : "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-line)_12%,transparent)]",
                    )}
                  >
                    <MascotStill config={l.outfit} size={84} />
                  </span>
                  <span className="mt-1.5 block truncate text-sm font-bold leading-tight">{l.name}</span>
                  {on && <span className="block text-xs font-semibold text-success">Đang mặc</span>}
                </button>
                <button
                  type="button"
                  disabled={removing}
                  onClick={() => remove(l)}
                  aria-label={`Bỏ bộ ${l.name}`}
                  className="absolute right-0 top-0 grid h-9 w-9 place-items-center rounded-full text-ink-soft hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {kept ? (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-bold text-ink-soft">
          <Check className="h-4 w-4 text-success" /> Bộ đang thử đã lưu với tên &ldquo;{kept.name}&rdquo;.
        </p>
      ) : full ? (
        <p className="mt-3 text-sm font-bold text-ink-soft">Tủ đã đủ {MAX_LOOKS} bộ. Bỏ bớt một bộ để lưu bộ mới.</p>
      ) : (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            aria-label="Tên bộ đồ"
            placeholder={`Đặt tên, ví dụ: Bộ ${looks.length + 1}`}
            className="h-11 min-w-0 flex-1 rounded-2xl border-2 border-line/20 bg-surface px-4 text-base font-semibold outline-none placeholder:text-muted focus:border-pink sm:text-sm"
          />
          <button type="submit" disabled={saving} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-2xl bg-pink px-4 text-sm font-extrabold text-white disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <BookmarkPlus className="h-4 w-4" />} Lưu bộ này
          </button>
        </form>
      )}
    </section>
  );
}
