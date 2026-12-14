"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, PenLine, Save, Wand2 } from "lucide-react";
import { aiGenerateLesson, deleteLesson, saveLesson } from "@/features/admin/actions";
import { Btn, ConfirmDelete, Field, Input, Select, Textarea, Toggle, useAdminAction, useToast } from "./ui";
import { LessonMarkdown } from "@/features/lessons/components/markdown";
import { cn } from "@/shared/lib/utils";
import type { Level } from "@/features/admin/lib/admin";
import { useConfirm } from "@/shared/ui/confirm-dialog";

type L = { id?: string; title: string; slug: string; topic: string; level: string; summary: string; body: string; is_public: boolean; position: number };
const TOPICS = ["Ngữ pháp", "Phát âm", "Giao tiếp", "Từ vựng", "Viết", "IELTS", "TOEIC"];

export function LessonEditor({ initial, aiReady, topics }: { initial: L; aiReady: boolean; topics: string[] }) {
  const router = useRouter();
  const toast = useToast();
  const { pending, exec } = useAdminAction();
  const confirm = useConfirm();
  const gen = useAdminAction();
  const [l, setL] = useState(initial);
  const [view, setView] = useState<"write" | "preview">("write");
  const [brief, setBrief] = useState("");

  return (
    <div className="space-y-6 pb-24">
      <Link href="/admin/lessons" className="inline-flex items-center gap-1 text-sm font-bold text-ink-soft hover:text-pink">
        <ArrowLeft className="h-4 w-4" /> Bài giảng
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{l.title || "Bài giảng mới"}</h1>
        {l.id && l.is_public && (
          <Link href={`/learn/lessons/${l.slug}`} target="_blank" className="inline-flex items-center gap-1 text-sm font-bold text-pink">
            <Eye className="h-4 w-4" /> Xem như học viên
          </Link>
        )}
      </div>

      {aiReady && (
        <form
          className="grid gap-3 rounded-2xl bg-pink-faint p-4 dark:bg-white/[0.04] sm:grid-cols-[1fr_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            gen.exec(
              () => aiGenerateLesson({ topic: brief, level: l.level as Level }),
              "AI đã soạn xong bản nháp. Đọc lại và chỉnh trước khi đăng nhé.",
              (d) => d && setL((x) => ({ ...x, title: x.title || d.title, summary: x.summary || d.summary, body: d.body })),
            );
          }}
        >
          <Field label="Nhờ AI soạn bài" hint="Ví dụ: “thì hiện tại hoàn thành và so sánh với quá khứ đơn”, “cách phát âm đuôi -ed”">
            <Input required minLength={3} value={brief} onChange={(e) => setBrief(e.target.value)} />
          </Field>
          <Btn tone="pink" busy={gen.pending}>
            <Wand2 className="h-4 w-4" /> Soạn
          </Btn>
        </form>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Tiêu đề" className="lg:col-span-2">
          <Input value={l.title} onChange={(e) => setL({ ...l, title: e.target.value })} />
        </Field>
        <Field label="Chủ đề">
          <Input list="lesson-topics" value={l.topic} onChange={(e) => setL({ ...l, topic: e.target.value })} />
          <datalist id="lesson-topics">
            {[...new Set([...topics, ...TOPICS])].map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </Field>
        <Field label="Trình độ">
          <Select value={l.level} onChange={(e) => setL({ ...l, level: e.target.value })} options={["Beginner", "Intermediate", "Advanced"]} />
        </Field>
        <Field label="Tóm tắt" hint="Một câu, hiện trong danh sách bài" className="sm:col-span-2 lg:col-span-3">
          <Input value={l.summary} onChange={(e) => setL({ ...l, summary: e.target.value })} />
        </Field>
        <Field label="Thứ tự">
          <Input type="number" min={0} value={l.position} onChange={(e) => setL({ ...l, position: Number(e.target.value) || 0 })} />
        </Field>
      </div>

      <section>
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5" role="tablist">
            {[
              { id: "write" as const, label: "Soạn", icon: PenLine },
              { id: "preview" as const, label: "Xem trước", icon: Eye },
            ].map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={view === t.id}
                onClick={() => setView(t.id)}
                className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border-2 px-3.5 text-sm font-extrabold", view === t.id ? "border-line bg-ink text-surface-solid" : "border-line/20 text-ink-soft")}
              >
                <t.icon className="h-4 w-4" /> {t.label}
              </button>
            ))}
          </div>
          <p className="hidden text-xs font-semibold text-muted sm:block">## Tiêu đề · - gạch đầu dòng · 1. bước · **đậm** · &gt; mẹo · | bảng |</p>
        </div>
        {view === "write" ? (
          <Textarea value={l.body} onChange={(e) => setL({ ...l, body: e.target.value })} className="mt-3 min-h-[28rem] font-mono text-sm" placeholder={"## Khi nào dùng\n- ...\n\n## Công thức\n| Khẳng định | Phủ định |\n|---|---|\n| I **have** done | I **haven't** done |"} />
        ) : (
          <div className="mt-4 max-w-2xl">{l.body.trim() ? <LessonMarkdown source={l.body} /> : <p className="font-semibold text-muted">Chưa có nội dung.</p>}</div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-line/10 pt-5">
        <Toggle checked={l.is_public} onChange={(v) => setL({ ...l, is_public: v })} label={l.is_public ? "Đang hiện cho học viên" : "Bản nháp"} />
        {l.id && (
          <ConfirmDelete
            size="md"
            what={l.title}
            onConfirm={async () => {
              const r = await deleteLesson(l.id!);
              if (!r.ok) return void toast(false, r.error);
              toast(true, "Đã xoá bài giảng");
              router.push("/admin/lessons");
            }}
          />
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-surface-solid/95 px-4 py-3 backdrop-blur lg:left-60">
        <div className="mx-auto flex max-w-6xl justify-end">
          <Btn
            tone="pink"
            busy={pending}
            onClick={async () => {
              const ok = await confirm({
                title: l.id ? "Lưu thay đổi bài giảng?" : "Tạo bài giảng mới?",
                description: `“${l.title || "Bài chưa đặt tên"}”${l.is_public ? " sẽ hiện ngay cho học viên." : " đang ở chế độ nháp, học viên chưa thấy."}`,
                confirmLabel: "Lưu",
              });
              if (!ok) return;
              exec(
                () => saveLesson({ ...l, level: l.level as Level }),
                "Đã lưu bài giảng",
                (id) => {
                  if (!l.id && id) router.replace(`/admin/lessons/${id}`);
                  else router.refresh();
                },
              );
            }}
          >
            <Save className="h-4 w-4" /> Lưu
          </Btn>
        </div>
      </div>
    </div>
  );
}
