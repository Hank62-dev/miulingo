import type { Metadata } from "next";
import { ShopView } from "@/features/shop/components/shop-view";
import { getShopItems } from "@/features/shop/lib/items";

export const metadata: Metadata = { title: "Cửa hàng" };

export default async function ShopPage() {
  return <ShopView items={await getShopItems()} />;
}
