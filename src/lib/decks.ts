import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { VOCAB_COLUMNS, type Vocab } from "@/lib/vocab";

export const getDeck = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("decks")
    .select(`id, slug, title, description, emoji, level, vocabularies(${VOCAB_COLUMNS}, position)`)
    .eq("slug", slug)
    .maybeSingle();
  if (!data) return null;
  const words = [...(data.vocabularies ?? [])].sort((a, b) => a.position - b.position) as (Vocab & { position: number })[];
  return { ...data, words };
});
