"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowUp, Eye, Languages, MessageSquareText, Plus, Save, Wand2, X, MonitorPlay } from "lucide-react";
import { aiGenerateDialogue, aiTranslateLines, deleteVideo, saveStory, saveYoutube } from "@/features/admin/actions";
import { Btn, ConfirmDelete, ComboInput, Field, Input, Select, Textarea, Toggle, useAdminAction, useToast } from "./ui";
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
  const confirm = useConfirm();
  const [f, setF] = useState({ url: "", title: "", transcript: "", level: "Intermediate", category: "Tin tức", is_public: false });
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await confirm({
          title: "Thêm video này?",
          description: "AI sẽ dịch phụ đề sang tiếng Việt, mất khoảng nửa phút.",
          confirmLabel: "Thêm video",
        });
        if (!ok) return;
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
      <p className="text-xs font-semibold text-muted sm:col-span-2">
        Chỉ thêm video được phép nhúng. Nguồn hợp pháp và miễn phí: kênh VOA Learning English (nội dung thuộc phạm vi công cộng của chính phủ Mỹ). Video của kênh khác vẫn phát qua trình nhúng của YouTube, nhưng phụ đề là của họ: chỉ dùng cho học tập nội bộ.
      </p>
    </form>
  );
}

export function StoryEditor({ initial, aiReady, embedded }: { initial: Story; aiReady: boolean; embedded?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const { pending, exec } = useAdminAction();
  const confirm = useConfirm();
  const gen = useAdminAction();
  const tr = useAdminAction();
  const [s, setS] = useState(initial);
  const [brief, setBrief] = useState({ topic: "", lines: 12 });
  const isYoutube = Boolean(initial.youtubeId);

  const untranslated = s.lines.filter((l) => l.en.trim() && !l.vi.trim()).length;

  /** Fills Vietnamese for the lines that have none, or for every line. Nothing is saved until "Lưu". */
  const translate = async (all: boolean) => {
    if (all) {
      const ok = await confirm({
        title: "Dịch lại tất cả?",
        description: `AI sẽ viết lại tiếng Việt của cả ${s.lines.length} câu, thay bản dịch đang có. Bạn vẫn xem lại được trước khi bấm Lưu.`,
        confirmLabel: "Dịch lại",
      });
      if (!ok) return;
    }
    const picks = s.lines.map((l, i) => ({ i, en: l.en.trim() })).filter((x) => x.en && (all || !s.lines[x.i].vi.trim()));
    if (!picks.length) return;
    tr.exec(
      () => aiTranslateLines(picks.map((x) => x.en)),
      (d) => `AI đã dịch ${d?.filter(Boolean).length ?? 0} câu. Xem lại rồi bấm Lưu.`,
      (d) =>
        d &&
        setS((x) => {
          const lines = [...x.lines];
          picks.forEach((p, k) => {
            if (d[k]) lines[p.i] = { ...lines[p.i], vi: d[k] };
          });
          return { ...x, lines };
        }),
    );
  };

  const setLine = (i: number, p: Partial<Line>) => setS((x) => ({ ...x, lines: x.lines.map((l, j) => (j === i ? { ...l, ...p } : l)) }));
  const move = (i: number, d: -1 | 1) =>
    setS((x) => {
      const lines = [...x.lines];
      const j = i + d;
      if (j < 0 || j >= lines.length) return x;
      [lines[i], lines[j]] = [lines[j], lines[i]];
      return { ...x, lines };
    });

  async function save() {
    if (s.lines.length < 2) return toast(false, "Cần ít nhất 2 câu.");
    const ok = await confirm({
      title: s.id ? "Lưu thay đổi hội thoại?" : "Tạo hội thoại mới?",
      description: `“${s.title || "Chưa đặt tên"}”, ${s.lines.length} câu${s.is_public ? ", học viên thấy ngay." : ", đang ẩn với học viên."}`,
      confirmLabel: "Lưu",
    });
    if (!ok) return;
    exec(
      () => saveStory({ ...s, level: s.level as Level }),
      "Đã lưu",
      (id) => {
        if (!s.id && id) router.push(`/admin/videos/${id}`);
        else router.refresh();
      },
    );
  }

  return (
    <div className="space-y-8 pb-24">
      {!embedded && (
        <div>
          <Back />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{s.title || "Hội thoại mới"}</h1>
            {s.slug && s.is_public && (
              <Link href={`/watch/${s.slug}`} target="_blank" className="inline-flex items-center gap-1 text-sm font-bold text-pink">
                <Eye className="h-4 w-4" /> Xem như học viên
              </Link>
            )}
          </div>
          {isYoutube && <p className="mt-1 text-sm font-semibold text-ink-soft">Video YouTube: có thể sửa tiêu đề, chủ đề và bản dịch từng câu. Mốc thời gian giữ nguyên.</p>}
        </div>
      )}

      {aiReady && !isYoutube && (
        <form
          className="grid gap-3 rounded-2xl bg-pink-faint p-4 dark:bg-white/[0.04] sm:grid-cols-[1fr_7rem_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            gen.exec(
              () => aiGenerateDialogue({ topic: brief.topic, level: s.level as Level, lines: brief.lines }),
              (d) => `AI đã viết ${d?.lines.length ?? 0} câu. Sửa lại nếu cần rồi bấm Lưu.`,
              (d) => d && setS((x) => ({ ...x, title: x.title || d.title, description: x.description || d.description, lines: d.lines })),
            );
          }}
        >
          <Field label="Nhờ AI viết hội thoại" hint="Mô tả tình huống, ví dụ: “hai đồng nghiệp bàn kế hoạch dự án bị trễ hạn”. Trình độ lấy theo ô bên dưới.">
            <Input required minLength={3} value={brief.topic} onChange={(e) => setBrief({ ...brief, topic: e.target.value })} />
          </Field>
          <Field label="Số câu">
            <Input type="number" min={4} max={30} value={brief.lines} onChange={(e) => setBrief({ ...brief, lines: Number(e.target.value) || 12 })} />
          </Field>
          <Btn tone="pink" busy={gen.pending}>
            <Wand2 className="h-4 w-4" /> {s.lines.length ? "Viết lại" : "Viết"}
          </Btn>
        </form>
      )}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Tiêu đề" className="lg:col-span-2">
          <Input value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
        </Field>
        <Field label="Chủ đề">
          <ComboInput value={s.category} onChange={(v) => setS({ ...s, category: v })} options={CATEGORIES} newLabel="Tạo chủ đề mới" />
        </Field>
        <Field label="Trình độ">
          <Select value={s.level} onChange={(e) => setS({ ...s, level: e.target.value })} options={["Beginner", "Intermediate", "Advanced"]} />
        </Field>
        <Field label="Mô tả" className="sm:col-span-2 lg:col-span-3">
          <Input value={s.description} onChange={(e) => setS({ ...s, description: e.target.value })} />
        </Field>
        <Field label="Biểu tượng">
          <Input value={s.cover_emoji} maxLength={8} onChange={(e) => setS({ ...s, cover_emoji: e.target.value })} />
        </Field>
        <div className="sm:col-span-2 lg:col-span-4">
          <Toggle checked={s.is_public} onChange={(v) => setS({ ...s, is_public: v })} label={s.is_public ? "Đang hiện cho học viên" : "Bản nháp"} />
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold">
            Các câu <span className="text-sm font-bold text-muted">{s.lines.length}</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {aiReady && s.lines.length > 0 && (
              <Btn size="sm" busy={tr.pending} onClick={() => translate(untranslated === 0)}>
                <Languages className="h-4 w-4 text-pink" /> {untranslated ? `AI dịch ${untranslated} câu còn trống` : "AI dịch lại tất cả"}
              </Btn>
            )}
            {!isYoutube && (
              <Btn size="sm" onClick={() => setS((x) => ({ ...x, lines: [...x.lines, { speaker: x.lines.at(-2)?.speaker ?? "A", en: "", vi: "" }] }))}>
                <Plus className="h-4 w-4" /> Thêm câu
              </Btn>
            )}
          </div>
        </div>
        <ol className="mt-2 divide-y-2 divide-line/10 border-y-2 border-line/10">
          {s.lines.map((l, i) => (
            <li key={i} className="grid gap-2 py-3 sm:grid-cols-[7rem_1fr_1fr_auto] sm:items-start">
              {isYoutube ? (
                <span className="text-xs font-bold text-muted">Câu {i + 1}</span>
              ) : (
                <Input value={l.speaker} onChange={(e) => setLine(i, { speaker: e.target.value })} placeholder="Người nói" aria-label={`Người nói câu ${i + 1}`} className="font-extrabold" />
              )}
              <Textarea value={l.en} onChange={(e) => setLine(i, { en: e.target.value })} readOnly={isYoutube} placeholder="English" aria-label={`Câu ${i + 1} tiếng Anh`} className="min-h-0" rows={2} />
              <Textarea value={l.vi} onChange={(e) => setLine(i, { vi: e.target.value })} placeholder="Tiếng Việt" aria-label={`Câu ${i + 1} tiếng Việt`} className="min-h-0" rows={2} />
              {!isYoutube && (
                <div className="flex gap-1 sm:flex-col">
                  <Btn type="button" tone="ghost" size="sm" onClick={() => move(i, -1)} aria-label="Lên">
                    <ArrowUp className="h-4 w-4" />
                  </Btn>
                  <Btn type="button" tone="ghost" size="sm" onClick={() => move(i, 1)} aria-label="Xuống">
                    <ArrowDown className="h-4 w-4" />
                  </Btn>
                  <Btn type="button" tone="ghost" size="sm" onClick={() => setS((x) => ({ ...x, lines: x.lines.filter((_, j) => j !== i) }))} aria-label={`Bỏ câu ${i + 1}`}>
                    <X className="h-4 w-4" />
                  </Btn>
                </div>
              )}
            </li>
          ))}
        </ol>
        {!s.lines.length && <p className="mt-4 text-center font-semibold text-ink-soft">Chưa có câu nào. Thêm từng câu hoặc nhờ AI viết.</p>}
      </section>

      {s.id && (
        <section className="border-t-2 border-line/10 pt-6">
          <ConfirmDelete
            size="md"
            label="Xoá bài nghe này"
            what={s.title}
            onConfirm={async () => {
              const r = await deleteVideo(s.id!);
              if (!r.ok) return void toast(false, r.error);
              toast(true, "Đã xoá");
              router.push("/admin/videos");
            }}
          />
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-surface-solid/95 px-4 py-3 backdrop-blur lg:left-60">
        <div className="mx-auto flex max-w-6xl justify-end">
          <Btn tone="pink" onClick={save} busy={pending}>
            <Save className="h-4 w-4" /> Lưu
          </Btn>
        </div>
      </div>
    </div>
  );
}
