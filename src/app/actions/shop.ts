"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { parseMascotConfig, type MascotConfig } from "@/components/mascot/mascot-data";

const ItemId = z.string().regex(/^[a-z0-9-]{1,40}$/);

const BUY_ERRORS: Record<string, string> = {
  "not enough coins": "Bạn chưa đủ xu. Học thêm chút nữa nhé!",
  "already owned": "Bạn đã có vật phẩm này rồi.",
  "item not found": "Vật phẩm không tồn tại.",
};

export async function buyItem(id: string): Promise<{ ok: true; coins: number; ownedItems: string[] } | { ok: false; error: string }> {
  if (!ItemId.safeParse(id).success) return { ok: false, error: "Vật phẩm không hợp lệ." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("buy_item", { p_item_id: id });
  if (error) return { ok: false, error: BUY_ERRORS[error.message] ?? "Không mua được, thử lại nhé." };
  const d = data as { coins: number; owned_items: string[] };
  revalidatePath("/", "layout");
  return { ok: true, coins: d.coins, ownedItems: d.owned_items };
}

export async function equipItem(slot: "accessory" | "skin", id: string): Promise<{ ok: true; mascot: MascotConfig } | { ok: false; error: string }> {
  if (!["accessory", "skin"].includes(slot) || !ItemId.safeParse(id).success) return { ok: false, error: "Không hợp lệ." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("equip_item", { p_slot: slot, p_item_id: id });
  if (error) return { ok: false, error: "Không trang bị được, thử lại nhé." };
  revalidatePath("/", "layout");
  return { ok: true, mascot: parseMascotConfig(data) };
}
