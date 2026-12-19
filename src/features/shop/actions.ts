"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/shared/supabase/server";
import { parseMascotConfig, type MascotConfig } from "@/features/mascot/lib/mascot-data";

const ItemId = z.string().regex(/^[a-z0-9-]{1,40}$/);

const BUY_ERRORS: Record<string, string> = {
  "not enough coins": "Bạn chưa đủ xu. Học thêm chút nữa nhé!",
  "already owned": "Bạn đã có món này rồi.",
  "item not found": "Món đồ không tồn tại.",
};

/** Buys every piece at once, or none of them. */
export async function buyItems(ids: string[]): Promise<{ ok: true; coins: number; ownedItems: string[] } | { ok: false; error: string }> {
  if (!z.array(ItemId).min(1).max(20).safeParse(ids).success) return { ok: false, error: "Món đồ không hợp lệ." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("buy_items", { p_item_ids: ids });
  if (error) return { ok: false, error: BUY_ERRORS[error.message] ?? "Không mua được, thử lại nhé." };
  const d = data as { coins: number; owned_items: string[] };
  revalidatePath("/", "layout");
  return { ok: true, coins: d.coins, ownedItems: d.owned_items };
}

/** Puts on a whole outfit (fur, one piece per slot and a companion). */
export async function saveOutfit(outfit: MascotConfig): Promise<{ ok: true; mascot: MascotConfig } | { ok: false; error: string }> {
  const parts = [outfit.skin, outfit.head, outfit.face, outfit.pet];
  if (!parts.every((p) => ItemId.safeParse(p).success)) return { ok: false, error: "Bộ đồ không hợp lệ." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_outfit", { p_skin: outfit.skin, p_head: outfit.head, p_face: outfit.face, p_pet: outfit.pet });
  if (error) return { ok: false, error: "Chưa lưu được bộ đồ, thử lại nhé." };
  revalidatePath("/", "layout");
  return { ok: true, mascot: parseMascotConfig(data) };
}

/** Keeps an outfit in the wardrobe under a name. */
export async function saveLook(name: string, outfit: MascotConfig): Promise<{ ok: true } | { ok: false; error: string }> {
  const label = z.string().trim().min(1).max(24).safeParse(name);
  if (!label.success) return { ok: false, error: "Tên bộ đồ dài tối đa 24 ký tự." };
  const { skin, head, face, pet } = parseMascotConfig(outfit);
  if (!ItemId.safeParse(skin).success) return { ok: false, error: "Bộ đồ không hợp lệ." };
  const supabase = await createClient();
  const { error } = await supabase.from("saved_outfits").insert({ name: label.data, skin, head, face, pet });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "Bộ này đã có trong tủ rồi." };
    return { ok: false, error: error.message === "too many outfits" ? "Tủ đã đủ 12 bộ, bỏ bớt một bộ nhé." : "Chưa lưu được, thử lại nhé." };
  }
  revalidatePath("/tu-do");
  return { ok: true };
}

export async function deleteLook(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Bộ đồ không hợp lệ." };
  const supabase = await createClient();
  const { error } = await supabase.from("saved_outfits").delete().eq("id", id);
  if (error) return { ok: false, error: "Chưa bỏ được, thử lại nhé." };
  revalidatePath("/tu-do");
  return { ok: true };
}

/** Buys one rest day (60 coins, at most two kept). */
export async function buyStreakFreeze(): Promise<{ ok: true; coins: number; streakFreezes: number } | { ok: false; error: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("buy_streak_freeze");
  if (error) {
    const msg = error.message === "freezes full" ? "Bạn đã có đủ 2 ngày nghỉ rồi." : error.message === "not enough coins" ? "Bạn chưa đủ 60 xu." : "Chưa mua được, thử lại nhé.";
    return { ok: false, error: msg };
  }
  const d = data as { coins: number; streak_freezes: number };
  revalidatePath("/", "layout");
  return { ok: true, coins: d.coins, streakFreezes: d.streak_freezes };
}
