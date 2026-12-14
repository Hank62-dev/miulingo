import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/shared/supabase/server";
import { LevelBadge } from "@/shared/ui/badge";
import { LessonMarkdown } from "@/features/lessons/components/markdown";
import { hasOpenLessonTask } from "@/features/plan/lib/plan-data";
import { LessonDone } from "@/features/plan/components/lesson-done";

const getLesson = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase.from("lessons").select("slug, title, topic, level, summary, body, is_public").eq("slug", slug).maybeSingle();
  return data;
});

export async function generateMetadata({ params }: PageProps<"/learn/lessons/[slug]">): Promise<Metadata> {
  return { title: (await getLesson((await params).slug))?.title ?? "Bài giảng" };
}

export default async function LessonPage({ params }: PageProps<"/learn/lessons/[slug]">) {
  const lesson = await getLesson((await params).slug);
  if (!lesson) notFound();
  const inPlan = await hasOpenLessonTask(lesson.slug);
  return (
    <article className="mx-auto max-w-2xl">
      <Link href="/learn/lessons" className="inline-flex items-center gap-1 text-sm font-bold text-ink-soft hover:text-pink">
        <ArrowLeft className="h-4 w-4" /> Bài giảng
      </Link>
      <p className="mt-5 flex items-center gap-2 text-sm font-bold text-[#7a5cf0] dark:text-[#b7a3ff]">
        {lesson.topic} <LevelBadge level={lesson.level} />
        {!lesson.is_public && <span className="text-muted">(bản nháp, chỉ admin thấy)</span>}
      </p>
      <h1 className="mt-2 font-display text-[2rem] font-extrabold leading-tight tracking-tight sm:text-5xl">{lesson.title}</h1>
      {lesson.summary && <p className="mt-3 text-lg font-semibold text-ink-soft">{lesson.summary}</p>}
      <LessonMarkdown source={lesson.body} className="mt-8" />
      {inPlan && <LessonDone slug={lesson.slug} />}
    </article>
  );
}
