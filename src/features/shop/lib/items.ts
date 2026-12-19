import "server-only";
import { createClient } from "@/shared/supabase/server";
import type { ShopItem } from "@/features/shop/components/fitting-room";

export async function getShopItems(): Promise<ShopItem[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("shop_items").select("id, name, description, category, slot, price, emoji").order("sort_order");
  return (data ?? []) as ShopItem[];
}
