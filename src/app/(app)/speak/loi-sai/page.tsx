import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BookX } from "lucide-react";
import { createClient, getUser } from "@/shared/supabase/server";
import { MistakeBook } from "@/features/speak/components/mistake-book";

export const metadata: Metadata = { title: "Sổ lỗi sai" };

export default async function MistakesPage() {
  const [user, supabase] = await Promise.all([getUser(), createClient()]);
  const { data } = await supabase
    .from("speaking_mistakes")
    .select("id, scenario_title, said, wrong, right_text, explain_vi, practised, mastered, created_at")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(300);

  return (
    <div className="space-y-6">
      <Link href="/speak" className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Luyện nói AI
      </Link>
      <header>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
          <span className="inline-flex items-center gap-3">
            Sổ lỗi sai <BookX className="h-8 w-8 text-pink" />
          </span>
        </h1>
        <p className="mt-1 max-w-xl text-ink-soft">
          Những chỗ Miu đã sửa khi bạn luyện nói. Sửa lại đúng 2 lần liền thì lỗi đó được tính là đã nhớ.
        </p>
      </header>
      <MistakeBook initial={data ?? []} />
    </div>
  );
}
