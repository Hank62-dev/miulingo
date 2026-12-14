"use client";

import { useActionState } from "react";
import { Loader2, Sparkles, Wand2 } from "lucide-react";
import { importVideo, type ImportState } from "@/features/watch/actions";
import { Button } from "@/shared/ui/button";

const LEVELS = [
  ["Beginner", "Cơ bản"],
  ["Intermediate", "Trung cấp"],
  ["Advanced", "Nâng cao"],
] as const;

const field =
  "w-full rounded-xl border-2 border-line bg-surface px-3 font-semibold outline-none placeholder:text-muted focus:shadow-brut-pink";

export function ImportForm({ canTranslate }: { canTranslate: boolean }) {
  const [state, action, pending] = useActionState<ImportState, FormData>(importVideo, {});
  const f = state.fields;

  return (
    <form action={action} className="card space-y-5 p-6">
      <label className="block text-sm font-extrabold">
        Link video YouTube
        <input
          name="url"
          required
          defaultValue={f?.url}
          placeholder="https://www.youtube.com/watch?v=…"
          className={`${field} mt-1.5 h-12`}
          inputMode="url"
        />
      </label>

      <label className="block text-sm font-extrabold">
        Phụ đề tiếng Anh
        <textarea
          name="transcript"
          required
          defaultValue={f?.transcript}
          rows={10}
          placeholder={"0:00\nHello everyone, welcome back to my channel\n0:04\nToday we're going to talk about…"}
          className={`${field} mt-1.5 resize-y py-3 font-mono text-sm`}
        />
      </label>

      <div className="rounded-2xl border-2 border-dashed border-line/40 bg-pink-faint p-4 text-sm text-ink-soft">
        <p className="font-extrabold text-ink">Lấy phụ đề thế nào?</p>
        <ol className="mt-1 list-decimal space-y-0.5 pl-5">
          <li>Mở video trên YouTube, bấm “…Thêm” dưới tiêu đề rồi chọn “Hiện bản chép lời”.</li>
          <li>Bôi đen toàn bộ bản chép lời (có mốc thời gian), copy và dán vào ô trên.</li>
          <li>Hoặc dán nội dung file phụ đề .srt / .vtt.</li>
        </ol>
      </div>

      <fieldset>
        <legend className="text-sm font-extrabold">Trình độ</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {LEVELS.map(([v, label]) => (
            <label key={v} className="chip cursor-pointer bg-surface px-4 py-2 text-sm has-[:checked]:bg-pink has-[:checked]:text-white">
              <input type="radio" name="level" value={v} defaultChecked={(f?.level ?? "Intermediate") === v} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <p className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
        <Sparkles className="h-4 w-4 text-pink" />
        {canTranslate
          ? "AI sẽ tự dịch phụ đề sang tiếng Việt."
          : "Miu AI đang tạm nghỉ nên video chỉ có phụ đề tiếng Anh. Bạn vẫn bấm vào từ để tra nghĩa được."}
      </p>

      {state.error && (
        <p role="alert" className="rounded-xl border-2 border-line bg-danger-soft px-3 py-2 text-sm font-bold text-danger">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Wand2 className="h-5 w-5" />}
        {pending ? (canTranslate ? "Đang xử lý và dịch phụ đề…" : "Đang xử lý…") : "Tạo bài học"}
      </Button>
    </form>
  );
}
