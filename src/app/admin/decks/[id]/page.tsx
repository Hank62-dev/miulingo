import { notFound } from "next/navigation";
import { createClient } from "@/shared/supabase/server";
import { DeckEditor } from "@/features/admin/components/deck-editor";

export const metadata = { title: "Sửa bộ từ" };

export default async function AdminDeck({ params }: PageProps<"/admin/decks/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: deck }, { data: topics }] = await Promise.all([
    supabase
      .from("decks")
      .select("id, slug, title, topic, level, emoji, description, is_public, position, vocabularies(id, word, phonetic, part_of_speech, meaning_vi, example_en, example_vi, image_url, position)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("decks").select("topic").is("created_by", null),
  ]);
  if (!deck) notFound();
  const { vocabularies, ...meta } = deck;
  const words = [...(vocabularies ?? [])].sort((a, b) => a.position - b.position);
  return <DeckEditor key={words.map((w) => w.id).join()} deck={meta} words={words} topics={[...new Set((topics ?? []).map((t) => t.topic))]} />;
}
