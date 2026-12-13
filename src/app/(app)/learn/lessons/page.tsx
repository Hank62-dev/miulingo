import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, GraduationCap } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { LevelBadge } from "@/components/ui/badge";
import { PageHero } from "@/components/ui/page-hero";

export const metadata: Metadata = { title: "Bài giảng" };

export default async function LessonsPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("lessons").select("slug, title, topic, level, summary").eq("is_public", true).order("position").order("created_at");
  const lessons = data ?? [];
  const topics = [...new Set(lessons.map((l) => l.topic))];
  return (
    <div className="space-y-8">
      <PageHero
        tint="lilac"
        eyebrow={
          <>
            <GraduationCap className="h-4 w-4" /> Bài giảng
          </>
        }
        title="Hiểu chắc, dùng đúng"
        subtitle="Bài học ngắn về ngữ pháp, phát âm và giao tiếp. Mỗi bài có ví dụ và câu hỏi tự luyện ở cuối."
        mascot="thinking"
      />
      {lessons.length === 0 && <p className="font-semibold text-ink-soft">Bài giảng đang được soạn, quay lại sau nhé!</p>}
      {topics.map((t) => (
        <section key={t}>
          <h2 className="font-display text-xl font-extrabold tracking-tight">{t}</h2>
          <ul className="mt-1 divide-y-2 divide-line/10">
            {lessons
              .filter((l) => l.topic === t)
              .map((l) => (
                <li key={l.slug}>
                  <Link href={`/learn/lessons/${l.slug}`} className="group flex items-center gap-3 py-3.5 active:opacity-70">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold group-hover:text-pink">{l.title}</p>
                      {l.summary && <p className="line-clamp-2 text-sm font-semibold text-ink-soft">{l.summary}</p>}
                    </div>
                    <LevelBadge level={l.level} />
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
