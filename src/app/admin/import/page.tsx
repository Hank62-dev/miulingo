import { createClient } from "@/lib/supabase/server";
import { hasGemini } from "@/lib/gemini";
import { ImportStudio } from "@/components/admin/import-studio";
import { ContentPackImport } from "@/components/admin/content-pack";

export const metadata = { title: "Nhập bằng AI" };

export default async function AdminImport({ searchParams }: PageProps<"/admin/import">) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from("decks").select("id, title, topic").is("created_by", null).order("topic").order("title");
  return (
    <>
      <ImportStudio decks={data ?? []} initialMode={sp.mode === "topic" ? "topic" : "file"} aiReady={hasGemini()} />
      <ContentPackImport />
    </>
  );
}
