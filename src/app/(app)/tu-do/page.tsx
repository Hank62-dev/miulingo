import type { Metadata } from "next";
import { parseMascotConfig } from "@/features/mascot/lib/mascot-data";
import { WardrobeView } from "@/features/shop/components/wardrobe-view";
import { getShopItems } from "@/features/shop/lib/items";
import { createClient } from "@/shared/supabase/server";

export const metadata: Metadata = { title: "Tủ đồ" };

export default async function WardrobePage() {
  const supabase = await createClient();
  const [items, looks] = await Promise.all([
    getShopItems(),
    supabase.from("saved_outfits").select("id, name, skin, head, face, pet").order("created_at", { ascending: false }),
  ]);
  if (looks.error) console.error("[wardrobe]", looks.error.message);
  return <WardrobeView items={items} looks={(looks.data ?? []).map((l) => ({ id: l.id, name: l.name, outfit: parseMascotConfig(l) }))} />;
}
