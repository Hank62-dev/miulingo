import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, NotebookPen } from "lucide-react";
import { createClient, getUser } from "@/shared/supabase/server";
import { NotebookList } from "@/features/vocab/components/notebook-list";

export const metadata: Metadata = { title: "Sổ tay từ vựng" };

export default async function NotebookPage() {
  const [user, supabase] = await Promise.all([getUser(), createClient()]);
  const { data } = await supabase
    .from("notebook_words")
    .select("id, word, phonetic, meaning_vi, part_of_speech, context_sentence, source, created_at")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <Link href="/learn" className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Từ vựng
      </Link>
      <header>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl"><span className="inline-flex items-center gap-3">Sổ tay của tôi <NotebookPen className="h-8 w-8 text-pink" /></span></h1>
        <p className="mt-1 text-ink-soft">Những từ bạn lưu khi xem video hoặc trò chuyện với AI. Miu sẽ hỏi lại đúng lúc trong phần Ôn tập, kèm câu gốc.</p>
      </header>
      <NotebookList initial={data ?? []} />
    </div>
  );
}
