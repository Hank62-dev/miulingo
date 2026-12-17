import { notFound } from "next/navigation";
import { createClient } from "@/shared/supabase/server";
import { ScenarioEditor } from "@/features/admin/components/scenario-editor";
import { hasGemini } from "@/shared/ai/gemini";

export const metadata = { title: "Sửa tình huống" };

export default async function AdminScenario({ params }: PageProps<"/admin/scenarios/[id]">) {
  const { id } = await params;
  if (id === "new")
    return (
      <ScenarioEditor
        aiReady={hasGemini()}
        initial={{ id: "", title: "", emoji: "💬", level: "Beginner", role: "", setting: "", mission: [""], opening_en: "", opening_vi: "", is_public: false }}
      />
    );
  const supabase = await createClient();
  const { data } = await supabase.from("scenarios").select("id, title, emoji, level, role, setting, mission, opening_en, opening_vi, is_public").eq("id", id).maybeSingle();
  if (!data) notFound();
  return <ScenarioEditor key={data.id} aiReady={hasGemini()} originalId={data.id} initial={data} />;
}
