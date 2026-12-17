import { notFound } from "next/navigation";
import { createClient } from "@/shared/supabase/server";
import { hasGemini } from "@/shared/ai/gemini";
import { LessonEditor } from "@/features/admin/components/lesson-editor";

export const metadata = { title: "Sửa bài giảng" };

export default async function AdminLesson({ params }: PageProps<"/admin/lessons/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: topicRows } = await supabase.from("lessons").select("topic");
  const topics = [...new Set((topicRows ?? []).map((t) => t.topic))];
  if (id === "new")
    return <LessonEditor aiReady={hasGemini()} topics={topics} initial={{ title: "", slug: "", topic: "Ngữ pháp", level: "Beginner", summary: "", body: "", is_public: false }} />;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await supabase.from("lessons").select("id, title, slug, topic, level, summary, body, is_public").eq("id", id).maybeSingle();
  if (!data) notFound();
  return <LessonEditor key={data.id} aiReady={hasGemini()} topics={topics} initial={{ ...data, summary: data.summary ?? "" }} />;
}
