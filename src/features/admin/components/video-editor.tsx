"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, Languages, MessageSquareText, Plus, Wand2, X, MonitorPlay } from "lucide-react";
import { aiGenerateDialogue, aiTranslateLines, deleteVideo, saveStory, saveYoutube } from "@/features/admin/actions";
import { Advanced, AiPanel, AiWorking, Btn, ConfirmDelete, ComboInput, EditorBar, Field, Input, Select, Textarea, Toggle, useAdminAction, useToast } from "./ui";
import { EmojiField } from "./emoji-picker";
import { SortableList } from "./sortable";
import { cn } from "@/shared/lib/utils";
import type { Level } from "@/features/admin/lib/admin";
import { useConfirm } from "@/shared/ui/confirm-dialog";

type Line = { speaker: string; en: string; vi: string };
type Story = {
  id?: string;
  slug: string;
  title: string;
  description: string;
  level: string;
  category: string;
  cover_emoji: string;
  is_public: boolean;
  lines: Line[];
  youtubeId?: string | null;
};

const CATEGORIES = ["Đời sống", "Du lịch", "Công việc", "Học đường", "Sức khoẻ", "Mua sắm", "Ẩm thực", "Tin tức", "Văn hoá"];

function Back() {
  return (
    <Link href="/admin/videos" className="inline-flex items-center gap-1 text-sm font-bold text-ink-soft hover:text-pink">
      <ArrowLeft className="h-4 w-4" /> Nghe & Hội thoại
    </Link>
  );
}

export function NewVideo({ aiReady }: { aiReady: boolean }) {
  const [tab, setTab] = useState<"story" | "youtube">("story");
  return (
    <div className="space-y-6">
      <Back />
      <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Thêm bài nghe</h1>
      <div className="flex gap-1.5" role="tablist">
        {[
          { id: "story" as const, label: "Hội thoại", icon: MessageSquareText },
          { id: "youtube" as const, label: "Video YouTube", icon: MonitorPlay },
        ].map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn("inline-flex h-10 items-center gap-1.5 rounded-full border-2 px-4 text-sm font-extrabold", tab === t.id ? "border-line bg-ink text-surface-solid" : "border-line/20 text-ink-soft")}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>
      {tab === "story" ? (
        <StoryEditor aiReady={aiReady} embedded initial={{ slug: "", title: "", description: "", level: "Beginner", category: "Đời sống", cover_emoji: "💬", is_public: false, lines: [] }} />
      ) : (
        <YoutubeForm />
      )}
    </div>
  );
}

function YoutubeForm() {
  const router = useRouter();
  const { pending, exec } = useAdminAction();
  const [f, setF] = useState({ url: "", title: "", transcript: "", level: "Intermediate", category: "Tin tức", is_public: false });
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        exec(
          () => saveYoutube({ ...f, level: f.level as Level }),
          (d) => (d?.translated ? "Đã thêm video, phụ đề tiếng Việt do AI dịch" : 'Đã thêm video, nhưng AI chưa dịch được phụ đề. Bấm "AI dịch" trong trang video để thử lại.'),
          (d) => d && router.push(`/admin/videos/${d.id}`),
        );
      }}
    >
      <Field label="Link YouTube" className="sm:col-span-2">
        <Input required value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="https://www.youtube.com/watch?v=..." />
      </Field>
      <Field label="Tiêu đề" hint="Để trống sẽ lấy tên video trên YouTube">
        <Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Trình độ">
          <Select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} options={["Beginner", "Intermediate", "Advanced"]} />
        </Field>
        <Field label="Chủ đề">
          <ComboInput value={f.category} onChange={(v) => setF({ ...f, category: v })} options={CATEGORIES} newLabel="Tạo chủ đề mới" />
        </Field>
      </div>
      <Field
        label="Phụ đề tiếng Anh có mốc thời gian"
        hint="Trên YouTube: ⋯ > Hiện bản chép lời, rồi copy dán vào đây. Nhận cả nội dung file .srt hoặc .vtt."
        className="sm:col-span-2"
      >
        <Textarea required value={f.transcript} onChange={(e) => setF({ ...f, transcript: e.target.value })} className="min-h-56 font-mono text-sm" placeholder={"0:00\nHello and welcome to the show.\n0:04\nToday we are talking about..."} />
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
        <Toggle checked={f.is_public} onChange={(v) => setF({ ...f, is_public: v })} label={f.is_public ? "Hiện ngay cho học viên" : "Lưu nháp"} />
        <Btn tone="pink" busy={pending}>
          <MonitorPlay className="h-4 w-4" /> Thêm video
        </Btn>
      </div>
      <div className="sm:col-span-2">
        <AiWorking on={pending} text="Đang thêm video và nhờ AI dịch phụ đề" />
      </div>
      <p className="text-xs font-semibold text-muted sm:col-span-2">
        Chỉ thêm video được phép nhúng. Nguồn hợp pháp và miễn phí: kênh VOA Learning English (nội dung thuộc phạm vi công cộng của chính phủ Mỹ). Video của kênh khác vẫn phát qua trình nhúng của YouTube, nhưng phụ đề là của họ: chỉ dùng cho học tập nội bộ.
      </p>
    </form>
  );
}

type Row = Line & { key: number };
let seq = 0;
const keyed = (lines: Line[]): Row[] => lines.map((l) => ({ ...l, key: ++seq }));
const plain = (rows: Row[]): Line[] => rows.map(({ speaker, en, vi }) => ({ speaker, en, vi }));

export function StoryEditor({ initial, aiReady, embedded }: { initial: Story; aiReady: boolean; embedded?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const { pending, exec } = useAdminAction();
  const gen = useAdminAction();
  const tr = useAdminAction();
  const [s, setRaw] = useState(initial);
  const [rows, setRowsRaw] = useState(() => keyed(initial.lines));
  const [base, setBase] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [brief, setBrief] = useState({ topic: "", lines: 12 });
  const isYoutube = Boolean(initial.youtubeId);
  const set = (p: Partial<Story>) => (setRaw((x) => ({ ...x, ...p })), setDirty(true));
  const setRows = (f: (r: Row[]) => Row[]) => (setRowsRaw(f), setDirty(true));
  const setLine = (key: number, p: Partial<Line>) => setRows((r) => r.map((l) => (l.key === key ? { ...l, ...p } : l)));

  const untranslated = rows.filter((l) => l.en.trim() && !l.vi.trim()).length;

  /** Fills Vietnamese for the lines that have none, or for every line. Nothing is saved until "Lưu". */
  const translate = async (all: boolean) => {
    if (all) {
      const ok = await confirm({
        title: "Dịch lại tất cả?",
        description: `AI sẽ viết lại tiếng Việt của cả ${rows.length} câu, thay bản dịch đang có. Bạn vẫn xem lại được trước khi bấm Lưu.`,
        confirmLabel: "Dịch lại",
      });
      if (!ok) return;
    }
    const picks = rows.filter((l) => l.en.trim() && (all || !l.vi.trim()));
    if (!picks.length) return;
    tr.exec(
      () => aiTranslateLines(picks.map((x) => x.en.trim())),
      (d) => `AI đã dịch ${d?.filter(Boolean).length ?? 0} câu. Xem lại rồi bấm Lưu.`,
      (d) => {
        if (!d) return;
        const byKey = new Map(picks.map((p, k) => [p.key, d[k]]));
        setRows((r) => r.map((l) => (byKey.get(l.key) ? { ...l, vi: byKey.get(l.key)! } : l)));
      },
    );
  };

  async function draft() {
    if (brief.topic.trim().length < 3) return toast(false, "Mô tả tình huống dài hơn một chút nhé.");
    if (rows.length) {
      const ok = await confirm({ title: "Thay các câu bằng bản AI viết?", description: `${rows.length} câu đang có sẽ bị thay. Chưa có gì được lưu cho tới khi bạn bấm Lưu.`, confirmLabel: "Viết lại" });
      if (!ok) return;
    }
    gen.exec(
      () => aiGenerateDialogue({ topic: brief.topic, level: s.level as Level, lines: brief.lines }),
      (d) => `AI đã viết ${d?.lines.length ?? 0} câu. Sửa lại nếu cần rồi bấm Lưu.`,
      (d) => {
        if (!d) return;
        set({ title: s.title || d.title, description: s.description || d.description });
        setRows(() => keyed(d.lines));
      },
    );
  }

  function save() {
    const lines = plain(rows).filter((l) => l.en.trim());
    if (!s.title.trim()) return toast(false, "Bài nghe cần có tiêu đề.");
    if (lines.length < 2) return toast(false, "Cần ít nhất 2 câu có tiếng Anh.");
    exec(
      () => saveStory({ ...s, lines, level: s.level as Level }),
      s.id ? "Đã lưu" : "Đã tạo bài nghe",
      (id) => {
        setDirty(false);
        setBase({ ...s, lines });
        if (!s.id && id) router.push(`/admin/videos/${id}`);
        else router.refresh();
      },
    );
  }

  return (
    <div className="space-y-8 pb-28">
      {!embedded && (
        <div>
          <Back />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{s.title || "Hội thoại mới"}</h1>
            {s.slug && base.is_public && (
              <Link href={`/watch/${s.slug}`} target="_blank" className="inline-flex items-center gap-1 text-sm font-bold text-pink">
                <Eye className="h-4 w-4" /> Xem như học viên
              </Link>
            )}
          </div>
          {isYoutube && <p className="mt-1 text-sm font-semibold text-ink-soft">Video YouTube: sửa được tiêu đề, chủ đề và bản dịch từng câu. Mốc thời gian giữ nguyên.</p>}
        </div>
      )}

      {aiReady && !isYoutube && (
        <AiPanel title={rows.length ? "Nhờ AI viết lại hội thoại" : "Nhờ AI viết hội thoại"} pending={gen.pending}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              value={brief.topic}
              onChange={(e) => setBrief({ ...brief, topic: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && !gen.pending && void draft()}
              placeholder="Ví dụ: hai đồng nghiệp bàn kế hoạch dự án bị trễ hạn"
              aria-label="Mô tả hội thoại"
              className="flex-1"
            />
            <Select
              value={String(brief.lines)}
              onChange={(e) => setBrief({ ...brief, lines: Number(e.target.value) })}
              options={[6, 8, 10, 12, 16, 20, 30].map((n) => ({ value: String(n), label: `${n} câu` }))}
              aria-label="Số câu"
              className="h-11 sm:w-28"
            />
            <Btn tone="pink" busy={gen.pending} onClick={() => void draft()} className="shrink-0">
              <Wand2 className="h-4 w-4" /> {rows.length ? "Viết lại" : "Viết"}
            </Btn>
          </div>
          <p className="mt-2 text-xs font-semibold text-muted">Trình độ lấy theo ô Trình độ bên dưới.</p>
        </AiPanel>
      )}

      <section className="grid gap-3 sm:grid-cols-[5rem_1fr] lg:grid-cols-[5rem_1fr_14rem_11rem]">
        <EmojiField value={s.cover_emoji} onChange={(v) => set({ cover_emoji: v })} />
        <Field label="Tiêu đề">
          <Input value={s.title} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label="Chủ đề" className="sm:col-span-2 lg:col-span-1">
          <ComboInput value={s.category} onChange={(v) => set({ category: v })} options={CATEGORIES} newLabel="Tạo chủ đề mới" />
        </Field>
        <Field label="Trình độ" className="sm:col-span-2 lg:col-span-1">
          <Select value={s.level} onChange={(e) => set({ level: e.target.value })} options={["Beginner", "Intermediate", "Advanced"]} />
        </Field>
        <Field label="Mô tả" className="sm:col-span-2 lg:col-span-4">
          <Input value={s.description} onChange={(e) => set({ description: e.target.value })} />
        </Field>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-extrabold">
            Các câu <span className="tabular text-sm font-bold text-muted">{rows.length}</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {aiReady && rows.length > 0 && (
              <Btn size="sm" busy={tr.pending} onClick={() => void translate(untranslated === 0)}>
                <Languages className="h-4 w-4 text-pink" /> {untranslated ? `AI dịch ${untranslated} câu còn trống` : "AI dịch lại tất cả"}
              </Btn>
            )}
          </div>
        </div>
        <AiWorking on={tr.pending} text="AI đang dịch" />
        {rows.length > 0 && (
          <SortableList
            as="ol"
            items={rows}
            getKey={(l) => String(l.key)}
            label="câu"
            disabled={isYoutube}
            onChange={(next) => setRows(() => next)}
            className="divide-y-2 divide-line/10 border-y-2 border-line/10"
          >
            {(l, grip, i) => (
              <div className={cn("grid gap-2 py-2.5", isYoutube ? "sm:grid-cols-[3rem_1fr_1fr]" : "grid-cols-[1.75rem_1fr_auto] sm:grid-cols-[1.75rem_7rem_1fr_1fr_auto]")}>
                {isYoutube ? (
                  <span className="pt-2 text-xs font-bold tabular text-muted">Câu {i + 1}</span>
                ) : (
                  <>
                    <div className="pt-0.5">{grip}</div>
                    <Input value={l.speaker} onChange={(e) => setLine(l.key, { speaker: e.target.value })} placeholder="Người nói" aria-label={`Người nói câu ${i + 1}`} className="h-10 py-1 font-extrabold" />
                  </>
                )}
                <Textarea
                  value={l.en}
                  onChange={(e) => setLine(l.key, { en: e.target.value })}
                  readOnly={isYoutube}
                  placeholder="English"
                  aria-label={`Câu ${i + 1} tiếng Anh`}
                  className={cn("min-h-0", !isYoutube && "col-start-2 sm:col-start-auto")}
                  rows={2}
                />
                <Textarea
                  value={l.vi}
                  onChange={(e) => setLine(l.key, { vi: e.target.value })}
                  placeholder="Tiếng Việt"
                  aria-label={`Câu ${i + 1} tiếng Việt`}
                  className={cn("min-h-0", !isYoutube && "col-start-2 sm:col-start-auto")}
                  rows={2}
                />
                {!isYoutube && (
                  <button
                    type="button"
                    onClick={() => setRows((r) => r.filter((x) => x.key !== l.key))}
                    aria-label={`Bỏ câu ${i + 1}`}
                    className="col-start-3 row-start-1 grid h-10 w-9 place-items-center rounded-xl text-muted hover:bg-[#ffe4e4] hover:text-[#c62828] sm:col-start-auto dark:hover:bg-[#3a1c1c]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </SortableList>
        )}
        {!isYoutube && (
          <button
            type="button"
            onClick={() => setRows((r) => [...r, { speaker: r.at(-2)?.speaker ?? "A", en: "", vi: "", key: ++seq }])}
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line/30 text-sm font-extrabold text-ink-soft hover:border-pink hover:text-pink"
          >
            <Plus className="h-4 w-4" /> Thêm câu
          </button>
        )}
      </section>

      {s.id && (
        <Advanced label="Xoá bài nghe">
          <ConfirmDelete
            size="md"
            label="Xoá bài nghe này"
            what={s.title}
            onConfirm={async () => {
              const r = await deleteVideo(s.id!);
              if (!r.ok) return void toast(false, r.error);
              setDirty(false);
              toast(true, "Đã xoá");
              router.push("/admin/videos");
            }}
          />
        </Advanced>
      )}

      <EditorBar
        dirty={dirty}
        isNew={!s.id}
        saving={pending}
        onSave={save}
        isPublic={s.is_public}
        onPublicChange={(v) => set({ is_public: v })}
        onDiscard={() => {
          setRaw(base);
          setRowsRaw(keyed(base.lines));
          setDirty(false);
        }}
      />
    </div>
  );
}
