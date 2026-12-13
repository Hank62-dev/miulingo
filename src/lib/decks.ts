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

/** The learner's own "deck" of weak words, played with the same games as any deck. */
export const WEAK_SLUG = "tu-yeu";
/** Games need at least this many words to build their rounds. */
export const WEAK_MIN = 4;

/** Words the learner missed and hasn't yet answered right 3 times in a row, most missed first. */
export const getWeakDeck = cache(async (userId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_vocab_progress")
    .select(`lapses, vocabularies(${VOCAB_COLUMNS})`)
    .eq("user_id", userId)
    .gt("lapses", 0)
    .lt("recent_correct", 3)
    .order("lapses", { ascending: false })
    .order("last_wrong_at", { ascending: false, nullsFirst: false })
    .limit(20);
  const words = (data ?? []).flatMap((r) => (r.vocabularies ? [{ ...(r.vocabularies as Vocab), lapses: r.lapses }] : []));
  return {
    id: WEAK_SLUG,
    slug: WEAK_SLUG,
    title: "Từ yếu",
    description: "Những từ bạn hay sai. Trả lời đúng 3 lần liền thì từ đó rời danh sách.",
    emoji: null,
    level: "",
    words,
  };
});
