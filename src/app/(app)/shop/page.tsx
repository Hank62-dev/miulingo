import type { Metadata } from "next";
import { createClient } from "@/shared/supabase/server";
import { ShopView, type ShopItem } from "@/features/shop/components/shop-view";

export const metadata: Metadata = { title: "Cửa hàng" };

export default async function ShopPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("shop_items").select("id, name, description, category, slot, price, emoji").order("sort_order");
  return <ShopView items={(data ?? []) as ShopItem[]} />;
}
