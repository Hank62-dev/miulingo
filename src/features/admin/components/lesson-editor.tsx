"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, PenLine, Wand2 } from "lucide-react";
import { aiGenerateLesson, deleteLesson, saveLesson } from "@/features/admin/actions";
import { Advanced, AiPanel, Btn, ConfirmDelete, ComboInput, EditorBar, Field, Input, Select, Textarea, useAdminAction, useToast } from "./ui";
import { LessonMarkdown } from "@/features/lessons/components/markdown";
import { cn } from "@/shared/lib/utils";
import type { Level } from "@/features/admin/lib/admin";
import { useConfirm } from "@/shared/ui/confirm-dialog";

type L = { id?: string; title: string; slug: string; topic: string; level: string; summary: string; body: string; is_public: boolean };
const TOPICS = ["Ngữ pháp", "Phát âm", "Giao tiếp", "Từ vựng", "Viết", "IELTS", "TOEIC"];

export function LessonEditor({ initial, aiReady, topics }: { initial: L; aiReady: boolean; topics: string[] }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const { pending, exec } = useAdminAction();
  const gen = useAdminAction();
  const [l, setRaw] = useState(initial);
  // What "Bỏ thay đổi" goes back to: the last saved version.
  const [base, setBase] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [view, setView] = useState<"write" | "preview">("write");
  const [brief, setBrief] = useState("");
  const set = (p: Partial<L>) => (setRaw((x) => ({ ...x, ...p })), setDirty(true));

  async function draft() {
    if (brief.trim().length < 3) return toast(false, "Mô tả bài muốn soạn dài hơn một chút nhé.");
    if (l.body.trim()) {
      const ok = await confirm({ title: "Thay nội dung bằng bản AI viết?", description: "Phần nội dung đang có sẽ bị thay. Chưa có gì được lưu cho tới khi bạn bấm Lưu.", confirmLabel: "Viết lại" });
      if (!ok) return;
    }
    gen.exec(
      () => aiGenerateLesson({ topic: brief, level: l.level as Level }),
      "AI đã soạn xong. Đọc lại, chỉnh rồi bấm Lưu.",
      (d) => d && set({ title: l.title || d.title, summary: l.summary || d.summary, body: d.body }),
    );
  }

  function save() {
    if (l.title.trim().length < 2) return toast(false, "Bài giảng cần có tiêu đề.");
    exec(
      () => saveLesson({ ...l, level: l.level as Level }),
      l.id ? "Đã lưu bài giảng" : "Đã tạo bài giảng",
      (id) => {
        setDirty(false);
        setBase(l);
        if (!l.id && id) router.replace(`/admin/lessons/${id}`);
        else router.refresh();
      },
    );
  }

  const preview = l.body.trim() ? <LessonMarkdown source={l.body} /> : <p className="font-semibold text-muted">Nội dung xem trước hiện ở đây.</p>;

  return (
    <div className="space-y-6 pb-28">
      <div>
        <Link href="/admin/lessons" className="inline-flex items-center gap-1 text-sm font-bold text-ink-soft hover:text-pink">
          <ArrowLeft className="h-4 w-4" /> Bài giảng
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{l.title || "Bài giảng mới"}</h1>
          {l.id && base.is_public && (
            <Link href={`/learn/lessons/${l.slug}`} target="_blank" className="inline-flex items-center gap-1 text-sm font-bold text-pink">
              <Eye className="h-4 w-4" /> Xem như học viên
            </Link>
          )}
        </div>
      </div>

      {aiReady && (
        <AiPanel title="Nhờ AI soạn bài" pending={gen.pending}>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !gen.pending && void draft()}
              placeholder="Ví dụ: thì hiện tại hoàn thành, so sánh với quá khứ đơn"
              aria-label="Bài muốn AI soạn"
              className="flex-1"
            />
            <Btn tone="pink" busy={gen.pending} onClick={() => void draft()} className="shrink-0">
              <Wand2 className="h-4 w-4" /> {l.body.trim() ? "Viết lại" : "Soạn"}
            </Btn>
          </div>
          <p className="mt-2 text-xs font-semibold text-muted">Trình độ lấy theo ô Trình độ bên dưới.</p>
        </AiPanel>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_14rem_11rem]">
        <Field label="Tiêu đề" className="sm:col-span-2 lg:col-span-1">
          <Input value={l.title} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Chủ đề">
          <ComboInput value={l.topic} onChange={(v) => set({ topic: v })} options={[...topics, ...TOPICS]} newLabel="Tạo chủ đề mới" />
        </Field>
        <Field label="Trình độ">
          <Select value={l.level} onChange={(e) => set({ level: e.target.value })} options={["Beginner", "Intermediate", "Advanced"]} />
        </Field>
        <Field label="Tóm tắt" hint="Một câu, hiện trong danh sách bài" className="sm:col-span-2 lg:col-span-3">
          <Input value={l.summary} onChange={(e) => set({ summary: e.target.value })} />
        </Field>
      </div>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Phones switch between writing and the preview; wide screens show both side by side. */}
          <div className="flex gap-1.5 lg:hidden" role="tablist">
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
          <h2 className="hidden font-display text-lg font-extrabold lg:block">Nội dung</h2>
          <p className="text-xs font-semibold text-muted">## Tiêu đề · - gạch đầu dòng · 1. bước · **đậm** · &gt; mẹo · | bảng |</p>
        </div>
        <div className="mt-3 grid gap-6 lg:grid-cols-2">
          <Textarea
            value={l.body}
            onChange={(e) => set({ body: e.target.value })}
            aria-label="Nội dung bài giảng"
            className={cn("min-h-[32rem] font-mono text-sm", view === "preview" && "hidden lg:block")}
            placeholder={"## Khi nào dùng\n- ...\n\n## Công thức\n| Khẳng định | Phủ định |\n|---|---|\n| I **have** done | I **haven't** done |"}
          />
          <div className={cn("lg:max-h-[32rem] lg:overflow-y-auto lg:rounded-xl lg:border-2 lg:border-line/15 lg:p-5", view === "write" && "hidden lg:block")}>{preview}</div>
        </div>
      </section>

      {l.id && (
        <Advanced label="Xoá bài giảng">
          <ConfirmDelete
            size="md"
            label="Xoá bài giảng này"
            what={l.title}
            onConfirm={async () => {
              const r = await deleteLesson(l.id!);
              if (!r.ok) return void toast(false, r.error);
              setDirty(false);
              toast(true, "Đã xoá bài giảng");
              router.push("/admin/lessons");
            }}
          />
        </Advanced>
      )}

      <EditorBar
        dirty={dirty}
        isNew={!l.id}
        saving={pending}
        onSave={save}
        isPublic={l.is_public}
        onPublicChange={(v) => set({ is_public: v })}
        onDiscard={() => (setRaw(base), setDirty(false))}
      />
    </div>
  );
}
