"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { finishLesson } from "@/features/plan/actions";

/** At the end of a lesson that is in the plan: lessons have no game, so the learner says when. */
export function LessonDone({ slug }: { slug: string }) {
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  if (done) {
    return (
      <p className="mt-10 inline-flex items-center gap-2 font-display font-bold text-success">
        <Check className="h-5 w-5" strokeWidth={3} /> Đã đánh dấu xong trong lộ trình
      </p>
    );
  }
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await finishLesson(slug);
          if (r.ok) setDone(true);
        })
      }
      className="key-3d mt-10 inline-flex h-12 items-center gap-2 rounded-2xl bg-pink px-6 font-display font-extrabold text-white disabled:opacity-50"
    >
      <Check className="h-5 w-5" strokeWidth={3} /> Học xong bài này
    </button>
  );
}
