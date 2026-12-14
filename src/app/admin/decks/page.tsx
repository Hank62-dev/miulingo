import { createClient } from "@/shared/supabase/server";
import { DeckLibrary } from "@/features/admin/components/deck-library";

export const metadata = { title: "Kho từ vựng" };

export default async function AdminDecks() {
  const supabase = await createClient();
  // Library decks only: decks learners made for themselves are theirs, not the admin's.
  const { data } = await supabase
    .from("decks")
    .select("id, slug, title, topic, level, emoji, is_public, position, created_at, vocabularies(count)")
    .is("created_by", null)
    .order("topic")
    .order("position")
    .order("created_at");
  const decks = (data ?? []).map(({ vocabularies, ...d }) => ({ ...d, words: (vocabularies as unknown as { count: number }[])[0]?.count ?? 0 }));
  return <DeckLibrary decks={decks} />;
}
