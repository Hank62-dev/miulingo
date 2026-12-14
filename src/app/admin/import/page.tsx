import { createClient } from "@/shared/supabase/server";
import { hasGemini } from "@/shared/ai/gemini";
import { ImportStudio } from "@/features/admin/components/import-studio";
import { ContentPackImport } from "@/features/admin/components/content-pack";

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
