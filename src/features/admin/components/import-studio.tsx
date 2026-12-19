"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { FileText, ImageIcon, Sparkles, Trash2, Upload, Wand2 } from "lucide-react";
import { aiGenerateDeck, importGroups } from "@/features/admin/actions";
import { SourcePicker, type Pulled } from "./source-picker";
import { AdminHeader, AiWorking, Btn, ComboInput, Field, Input, LEVEL_VI, Select, Textarea, Toggle, useAdminAction, useToast } from "./ui";
import { cn } from "@/shared/lib/utils";
import type { Level } from "@/features/admin/lib/admin";
import { useConfirm } from "@/shared/ui/confirm-dialog";

type Word = { word: string; phonetic: string; part_of_speech: string; meaning_vi: string; example_en: string; example_vi: string };
type Group = { topic: string; title: string; level: string; words: Word[] };
type Draft = Group & { key: number; targetDeckId: string | null; is_public: boolean; keep: boolean[] };

const MODES = [
  { id: "file", label: "Tải file", icon: Upload },
  { id: "paste", label: "Dán văn bản", icon: FileText },
  { id: "topic", label: "AI soạn theo chủ đề", icon: Wand2 },
] as const;

export function ImportStudio({ decks, initialMode, aiReady }: { decks: { id: string; title: string; topic: string }[]; initialMode: "file" | "topic"; aiReady: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>(initialMode);
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [hint, setHint] = useState("");
  /** Where the pasted text was pulled from, if it was. */
  const [origin, setOrigin] = useState("");
  const [topic, setTopic] = useState({ topic: "", level: "Beginner", count: 20 });
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [source, setSource] = useState("");
  const save = useAdminAction();
  const gen = useAdminAction();
  const input = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLDivElement>(null);

  const load = (groups: Group[], src: string) => {
    setDrafts(groups.map((g, i) => ({ ...g, key: Date.now() + i, targetDeckId: null, is_public: false, keep: g.words.map(() => true) })));
    setSource(src);
  };

  async function analyze() {
    const fd = new FormData();
    if (mode === "file") {
      if (!file) return toast(false, "Hãy chọn một file.");
      fd.set("file", file);
    } else {
      fd.set("text", text);
      fd.set("source", origin);
    }
    fd.set("hint", hint);
    setBusy(true);
    try {
      const r = await fetch("/api/admin/analyze", { method: "POST", body: fd });
      const j = (await r.json().catch(() => ({}))) as { groups?: Group[]; source?: string; error?: string };
      if (!r.ok || !j.groups) return toast(false, j.error ?? "Phân tích thất bại, thử lại nhé.");
      load(j.groups, j.source ?? "");
      toast(true, `AI tìm thấy ${j.groups.reduce((n, g) => n + g.words.length, 0)} từ trong ${j.groups.length} chủ đề.`);
    } catch {
      toast(false, "Mất kết nối khi gửi file. Thử lại nhé.");
    } finally {
      setBusy(false);
    }
  }

  async function takePulled(p: Pulled) {
    // Never throw away something the admin typed themselves.
    if (text.trim() && !origin && !(await confirm({ title: "Thay nội dung đang có?", description: "Ô dán văn bản đang có chữ bạn nhập. Nội dung mới sẽ thay chỗ đó.", confirmLabel: "Thay", cancelLabel: "Giữ lại" }))) return;
    setText(p.text);
    setHint(p.hint);
    setOrigin(p.source);
    setMode("paste");
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const patch = (key: number, p: Partial<Draft>) => setDrafts((d) => d.map((x) => (x.key === key ? { ...x, ...p } : x)));
  const chosen = drafts.reduce((n, d) => n + d.keep.filter(Boolean).length, 0);

  return (
    <div className="space-y-8">
      <AdminHeader title="Nhập từ vựng bằng AI" description="AI đọc tài liệu, tách từ vựng, thêm phiên âm, nghĩa, ví dụ và chia theo chủ đề. Bạn duyệt lại trước khi lưu vào kho." />

      {!aiReady && <p className="rounded-xl border-2 border-line bg-[#fff0d6] px-4 py-3 text-sm font-bold dark:bg-[#3a2e16]">Chưa có GEMINI_API_KEY trên máy chủ nên tính năng AI đang tắt.</p>}

      <div ref={top} className="flex scroll-mt-32 gap-1.5 overflow-x-auto [scrollbar-width:none] lg:scroll-mt-6 [&::-webkit-scrollbar]:hidden" role="tablist">
        {MODES.map((m) => (
          <button
            key={m.id}
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => setMode(m.id)}
            className={cn("inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border-2 px-4 text-sm font-extrabold", mode === m.id ? "border-line bg-ink text-surface-solid" : "border-line/20 text-ink-soft")}
          >
            <m.icon className="h-4 w-4" /> {m.label}
          </button>
        ))}
      </div>

      {mode === "file" && (
        <section className="space-y-3">
          <button
            type="button"
            onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f) setFile(f);
            }}
            className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line/40 px-6 py-10 text-center transition-colors hover:border-pink hover:bg-pink-faint/50"
          >
            {file ? (
              <>
                {/\.(png|jpe?g|webp)$/i.test(file.name) ? <ImageIcon className="h-8 w-8 text-pink" /> : <FileText className="h-8 w-8 text-pink" />}
                <span className="font-display text-lg font-extrabold">{file.name}</span>
                <span className="text-sm font-semibold text-muted">{(file.size / 1024).toFixed(0)} KB · bấm để đổi file</span>
              </>
            ) : (
              <>
                <Upload className="h-8 w-8 text-pink" />
                <span className="font-display text-lg font-extrabold">Kéo thả hoặc bấm để chọn file</span>
                <span className="max-w-md text-sm font-semibold text-muted">PDF giáo trình, ảnh chụp danh sách từ, file .txt/.csv/.md, phụ đề .srt/.vtt. Tối đa 4MB.</span>
              </>
            )}
          </button>
          <input ref={input} type="file" hidden accept=".txt,.csv,.tsv,.md,.srt,.vtt,.json,.pdf,.png,.jpg,.jpeg,.webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <Field label="Ghi chú cho AI (không bắt buộc)" hint="Ví dụ: chỉ lấy từ chuyên ngành, trình độ B1, chia thành bộ 15 từ">
            <Input value={hint} onChange={(e) => setHint(e.target.value)} />
          </Field>
          <Btn tone="pink" onClick={analyze} busy={busy} disabled={!aiReady || !file}>
            <Sparkles className="h-4 w-4" /> Phân tích bằng AI
          </Btn>
        </section>
      )}

      {mode === "paste" && (
        <section className="space-y-3">
          <Field label="Nội dung" hint="Dán danh sách từ, một bài đọc, lời bài hát, kịch bản... AI sẽ chọn từ đáng học">
            <Textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (!e.target.value.trim()) setOrigin("");
              }}
              className="max-h-[60dvh] min-h-48"
            />
          </Field>
          {origin && <p className="text-sm font-bold text-ink-soft">Lấy từ {origin}. Xem lại rồi bấm phân tích.</p>}
          <Field label="Ghi chú cho AI (không bắt buộc)">
            <Input value={hint} onChange={(e) => setHint(e.target.value)} />
          </Field>
          <Btn tone="pink" onClick={analyze} busy={busy} disabled={!aiReady || text.trim().length < 3}>
            <Sparkles className="h-4 w-4" /> Phân tích bằng AI
          </Btn>
        </section>
      )}

      {mode === "topic" && (
        <form
          className="grid gap-3 sm:grid-cols-[1fr_11rem_8rem]"
          onSubmit={(e) => {
            e.preventDefault();
            gen.exec(
              () => aiGenerateDeck({ ...topic, level: topic.level as Level }),
              (g) => `AI đã soạn ${g?.[0]?.words.length ?? 0} từ`,
              (g) => g && load(g, `AI: ${topic.topic}`),
            );
          }}
        >
          <Field label="Chủ đề" hint="Càng cụ thể càng tốt: “đặt món ở nhà hàng”, “phỏng vấn IT”, “IELTS Writing Task 2: môi trường”">
            <Input required minLength={2} value={topic.topic} onChange={(e) => setTopic({ ...topic, topic: e.target.value })} />
          </Field>
          <Field label="Trình độ">
            <Select value={topic.level} onChange={(e) => setTopic({ ...topic, level: e.target.value })} options={["Beginner", "Intermediate", "Advanced"]} />
          </Field>
          <Field label="Số từ">
            <Select value={String(topic.count)} onChange={(e) => setTopic({ ...topic, count: Number(e.target.value) })} options={[10, 15, 20, 25, 30, 40].map((n) => ({ value: String(n), label: `${n} từ` }))} />
          </Field>
          <div className="sm:col-span-3">
            <Btn tone="pink" busy={gen.pending} disabled={!aiReady}>
              <Wand2 className="h-4 w-4" /> Soạn bộ từ
            </Btn>
          </div>
        </form>
      )}

      <AiWorking on={busy || gen.pending} text={gen.pending ? "AI đang soạn bộ từ" : "AI đang đọc và chia chủ đề"} />

      {/* Review */}
      <AnimatePresence>
        {drafts.length > 0 && (
          <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 border-t-2 border-line/10 pt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-extrabold">Duyệt trước khi lưu</h2>
                <p className="text-sm font-semibold text-ink-soft">
                  {chosen} từ được chọn trong {drafts.length} nhóm. Bỏ chọn từ không cần, đổi tên hoặc gộp vào bộ có sẵn. Từ trùng với bộ có sẵn sẽ tự bỏ qua.
                </p>
              </div>
              <div className="flex gap-2">
                <Btn
                  tone="ghost"
                  onClick={async () => {
                    const ok = await confirm({ title: "Huỷ kết quả AI?", description: "Các nhóm từ AI vừa phân tích sẽ mất, muốn có lại phải phân tích lại.", confirmLabel: "Huỷ kết quả", cancelLabel: "Giữ lại", tone: "danger" });
                    if (ok) setDrafts([]);
                  }}
                >
                  Huỷ kết quả
                </Btn>
                <Btn
                  tone="pink"
                  busy={save.pending}
                  disabled={!chosen}
                  onClick={() => {
                    save.exec(
                      () =>
                        importGroups(
                          drafts
                            .map((d) => ({ topic: d.topic, title: d.title, level: d.level as Level, targetDeckId: d.targetDeckId, is_public: d.is_public, words: d.words.filter((_, i) => d.keep[i]) }))
                            .filter((d) => d.words.length),
                          source,
                        ),
                      (r) => `Đã lưu ${r?.words ?? 0} từ${r?.decks ? `, tạo ${r.decks} bộ mới` : ""}${r?.skipped ? `, bỏ qua ${r.skipped} từ trùng` : ""}`,
                      () => {
                        setDrafts([]);
                        router.push("/admin/decks");
                      },
                    );
                  }}
                >
                  Lưu {chosen} từ vào kho
                </Btn>
              </div>
            </div>

            {drafts.map((d) => (
              <article key={d.key} className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-[1fr_10rem_10rem_auto] sm:items-end">
                  <Field label="Lưu vào">
                    <Select
                      value={d.targetDeckId ?? ""}
                      onChange={(e) => patch(d.key, { targetDeckId: e.target.value || null })}
                      options={[{ value: "", label: "Tạo bộ từ mới" }, ...decks.map((x) => ({ value: x.id, label: `${x.topic} / ${x.title}` }))]}
                    />
                  </Field>
                  {d.targetDeckId === null ? (
                    <>
                      <Field label="Thư viện">
                        <ComboInput value={d.topic} onChange={(v) => patch(d.key, { topic: v })} options={decks.map((x) => x.topic)} newLabel="Tạo thư viện mới" />
                      </Field>
                      <Field label="Trình độ">
                        <Select value={d.level} onChange={(e) => patch(d.key, { level: e.target.value })} options={["Beginner", "Intermediate", "Advanced"]} />
                      </Field>
                    </>
                  ) : (
                    <p className="text-sm font-semibold text-muted sm:col-span-2">Thêm vào cuối bộ đã chọn.</p>
                  )}
                  <Btn tone="ghost" size="sm" onClick={() => setDrafts((x) => x.filter((y) => y.key !== d.key))} aria-label="Bỏ nhóm này">
                    <Trash2 className="h-4 w-4" /> Bỏ nhóm
                  </Btn>
                </div>
                {d.targetDeckId === null && (
                  <div className="flex flex-wrap items-end gap-3">
                    <Field label="Tên bộ từ mới" className="min-w-60 flex-1">
                      <Input value={d.title} onChange={(e) => patch(d.key, { title: e.target.value })} />
                    </Field>
                    <Toggle checked={d.is_public} onChange={(v) => patch(d.key, { is_public: v })} label={d.is_public ? "Hiện ngay cho học viên" : "Lưu nháp"} />
                  </div>
                )}
                <ul className="divide-y-2 divide-line/10 border-y-2 border-line/10">
                  {d.words.map((w, i) => (
                    <li key={w.word + i}>
                      <label className={cn("flex cursor-pointer items-start gap-3 py-2.5", !d.keep[i] && "opacity-45")}>
                        <input
                          type="checkbox"
                          checked={d.keep[i]}
                          onChange={(e) => patch(d.key, { keep: d.keep.map((k, j) => (j === i ? e.target.checked : k)) })}
                          className="mt-1 h-4 w-4 accent-[var(--pink)]"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="font-extrabold">{w.word}</span> <span className="text-sm font-semibold text-muted">{w.phonetic}</span>{" "}
                          <span className="text-xs font-bold text-muted">{w.part_of_speech}</span>
                          <span className="block font-semibold">{w.meaning_vi}</span>
                          {w.example_en && <span className="block text-sm text-ink-soft">{w.example_en}</span>}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
                <p className="text-xs font-semibold text-muted">
                  {LEVEL_VI[d.level] ?? d.level} · {d.keep.filter(Boolean).length}/{d.words.length} từ được chọn
                </p>
              </article>
            ))}
          </motion.section>
        )}
      </AnimatePresence>

      {!drafts.length && !busy && !gen.pending && mode !== "topic" && <SourcePicker onPulled={(p) => void takePulled(p)} />}
    </div>
  );
}
