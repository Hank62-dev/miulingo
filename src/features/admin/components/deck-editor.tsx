"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ClipboardPaste, Eye, Plus, Save, Sparkles, Wand2, X } from "lucide-react";
import { aiCompleteWords, aiMoreWords, deleteDeck, deleteWord, saveDeck, saveWords } from "@/features/admin/actions";
import { Btn, ConfirmDelete, ComboInput, Field, Input, Select, Textarea, Toggle, useAdminAction, useToast } from "./ui";
import { TOPIC_SUGGESTIONS } from "./deck-library";
import { cn } from "@/shared/lib/utils";
import type { Level } from "@/features/admin/lib/admin";
import { useConfirm } from "@/shared/ui/confirm-dialog";

type Meta = { id: string; slug: string | null; title: string; topic: string; level: string; emoji: string | null; description: string | null; is_public: boolean; position: number };
type Word = {
  id?: string;
  key: string;
  word: string;
  phonetic: string;
  part_of_speech: string;
  meaning_vi: string;
  example_en: string;
  example_vi: string;
  image_url: string;
  /** Added in this session (by AI or pasted) and not saved yet: shown highlighted for review. */
  fresh?: boolean;
};
type DbWord = { id: string; word: string; phonetic: string | null; part_of_speech: string | null; meaning_vi: string; example_en: string | null; example_vi: string | null; image_url: string | null };

const toRow = (w: DbWord): Word => ({
  id: w.id,
  key: w.id,
  word: w.word,
  phonetic: w.phonetic ?? "",
  part_of_speech: w.part_of_speech ?? "",
  meaning_vi: w.meaning_vi,
  example_en: w.example_en ?? "",
  example_vi: w.example_vi ?? "",
  image_url: w.image_url ?? "",
});
let seq = 0;
/** Most words one "AI thêm từ" call writes (the server checks the same limit). */
const MAX_MORE = 30;
const stripKey = (w: Word) => ({ id: w.id, word: w.word, phonetic: w.phonetic, part_of_speech: w.part_of_speech, meaning_vi: w.meaning_vi, example_en: w.example_en, example_vi: w.example_vi, image_url: w.image_url });
const blank = (word = "", meaning_vi = ""): Word => ({ key: `new-${++seq}`, word, meaning_vi, phonetic: "", part_of_speech: "", example_en: "", example_vi: "", image_url: "" });

/** "apple - quả táo", "apple\tquả táo", "apple, quả táo" or just "apple" per line. */
function parsePaste(text: string) {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = l.split(/\t| - | – |: |;|,(?=\s*\p{L})/u);
      return blank(m[0].trim(), (m[1] ?? "").trim());
    });
}

export function DeckEditor({ deck, words: initial, topics }: { deck: Meta; words: DbWord[]; topics: string[] }) {
  const router = useRouter();
  const toast = useToast();
  const { pending, exec } = useAdminAction();
  const confirm = useConfirm();
  const ai = useAdminAction();
  const [meta, setMeta] = useState({ ...deck, emoji: deck.emoji ?? "📚", description: deck.description ?? "" });
  const [rows, setRows] = useState<Word[]>(() => initial.map(toRow));
  const [dirty, setDirty] = useState(false);
  const [paste, setPaste] = useState<string | null>(null);
  const [more, setMore] = useState<{ count: number; hint: string } | null>(null);
  const jumpTo = useRef<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  // After new words land at the bottom, bring the first one into view.
  useEffect(() => {
    if (!jumpTo.current) return;
    document.getElementById(`word-${jumpTo.current}`)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    jumpTo.current = null;
  }, [rows]);

  const update = (key: string, patch: Partial<Word>) => {
    setRows((r) => r.map((w) => (w.key === key ? { ...w, ...patch } : w)));
    setDirty(true);
  };
  const incomplete = rows.filter((w) => w.word.trim() && (!w.meaning_vi.trim() || !w.phonetic.trim() || !w.example_en.trim()));
  const invalid = rows.filter((w) => !w.word.trim() || !w.meaning_vi.trim());

  async function saveAll() {
    if (invalid.length) return toast(false, `${invalid.length} dòng còn thiếu từ hoặc nghĩa tiếng Việt.`);
    const ok = await confirm({
      title: "Lưu bộ từ?",
      description: `${rows.length} từ trong “${meta.title}” sẽ được lưu${meta.is_public ? " và học viên thấy ngay" : ""}.`,
      confirmLabel: "Lưu",
    });
    if (!ok) return;
    exec(
      async () => {
        const m = await saveDeck({ ...meta, slug: meta.slug ?? undefined, level: meta.level as Level });
        if (!m.ok) return m;
        return saveWords(deck.id, rows.map(stripKey));
      },
      (d) => (d ? `Đã lưu: ${d.updated} từ cập nhật, ${d.added} từ mới` : "Đã lưu"),
      () => {
        setDirty(false);
        setRows((r) => r.map((w) => (w.fresh ? { ...w, fresh: false } : w)));
        router.refresh();
      },
    );
  }

  function aiAddWords() {
    if (!more) return;
    const have = rows.map((w) => w.word.trim()).filter(Boolean);
    ai.exec(
      () =>
        aiMoreWords({
          deckId: deck.id,
          title: meta.title,
          topic: meta.topic,
          level: meta.level,
          description: meta.description || undefined,
          have,
          count: more.count,
          hint: more.hint.trim() || undefined,
        }),
      (d) => `AI đã thêm ${d?.length ?? 0} từ mới vào cuối bảng. Kiểm tra lại rồi bấm Lưu.`,
      (d) => {
        if (!d?.length) return;
        const added = d.map((w) => ({ ...blank(w.word, w.meaning_vi), phonetic: w.phonetic, part_of_speech: w.part_of_speech, example_en: w.example_en, example_vi: w.example_vi, fresh: true }));
        setRows((r) => [...r, ...added]);
        jumpTo.current = added[0].key;
        setMore(null);
        setDirty(true);
      },
    );
  }

  function aiFill() {
    const target = incomplete.slice(0, 60);
    if (!target.length) return toast(true, "Các từ đều đã đủ thông tin.");
    ai.exec(
      () => aiCompleteWords(target.map((w) => ({ word: w.word, meaning_vi: w.meaning_vi || undefined }))),
      (d) => `AI đã điền ${d?.filter(Boolean).length ?? 0} từ. Kiểm tra lại rồi bấm Lưu.`,
      (d) => {
        if (!d) return;
        const byKey = new Map(target.map((w, i) => [w.key, d[i]]));
        setRows((r) =>
          r.map((w) => {
            const x = byKey.get(w.key);
            if (!x) return w;
            return {
              ...w,
              phonetic: w.phonetic || x.phonetic,
              part_of_speech: w.part_of_speech || x.part_of_speech,
              meaning_vi: w.meaning_vi || x.meaning_vi,
              example_en: w.example_en || x.example_en,
              example_vi: w.example_vi || x.example_vi,
            };
          }),
        );
        setDirty(true);
      },
    );
  }

  return (
    <div className="space-y-8 pb-24">
      <div>
        <Link href="/admin/decks" className="inline-flex items-center gap-1 text-sm font-bold text-ink-soft hover:text-pink">
          <ArrowLeft className="h-4 w-4" /> Kho từ vựng
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            {meta.emoji} {meta.title || "Bộ từ chưa đặt tên"}
          </h1>
          {meta.slug && meta.is_public && (
            <Link href={`/learn/${meta.slug}`} target="_blank" className="inline-flex items-center gap-1 text-sm font-bold text-pink">
              <Eye className="h-4 w-4" /> Xem như học viên
            </Link>
          )}
        </div>
      </div>

      {/* Deck settings */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Tên bộ từ" className="lg:col-span-2">
          <Input value={meta.title} onChange={(e) => (setMeta({ ...meta, title: e.target.value }), setDirty(true))} />
        </Field>
        <Field label="Thư viện / chủ đề">
          <ComboInput
            value={meta.topic}
            onChange={(v) => (setMeta({ ...meta, topic: v }), setDirty(true))}
            options={[...topics, ...TOPIC_SUGGESTIONS]}
            newLabel="Tạo thư viện mới"
          />
        </Field>
        <Field label="Trình độ">
          <Select value={meta.level} onChange={(e) => (setMeta({ ...meta, level: e.target.value }), setDirty(true))} options={["Beginner", "Intermediate", "Advanced"]} />
        </Field>
        <Field label="Mô tả ngắn" className="sm:col-span-2 lg:col-span-2">
          <Input value={meta.description} onChange={(e) => (setMeta({ ...meta, description: e.target.value }), setDirty(true))} placeholder="Học viên thấy dòng này dưới tên bộ từ" />
        </Field>
        <Field label="Biểu tượng">
          <Input value={meta.emoji} maxLength={8} onChange={(e) => (setMeta({ ...meta, emoji: e.target.value }), setDirty(true))} />
        </Field>
        <Field label="Thứ tự" hint="Số nhỏ hiện trước">
          <Input type="number" min={0} value={meta.position} onChange={(e) => (setMeta({ ...meta, position: Number(e.target.value) || 0 }), setDirty(true))} />
        </Field>
        <div className="flex items-center sm:col-span-2 lg:col-span-4">
          <Toggle checked={meta.is_public} onChange={(v) => (setMeta({ ...meta, is_public: v }), setDirty(true))} label={meta.is_public ? "Đang hiện cho học viên" : "Bản nháp: học viên chưa thấy"} />
        </div>
      </section>

      {/* Words */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-extrabold">
            Từ trong bộ <span className="text-sm font-bold text-muted">{rows.length}</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            <Btn size="sm" onClick={() => setPaste(paste === null ? "" : null)}>
              <ClipboardPaste className="h-4 w-4" /> Dán nhiều từ
            </Btn>
            <Btn size="sm" onClick={() => setMore(more ? null : { count: 10, hint: "" })} aria-expanded={more !== null}>
              <Wand2 className="h-4 w-4 text-pink" /> AI thêm từ
            </Btn>
            <Btn size="sm" onClick={aiFill} busy={ai.pending} disabled={!incomplete.length}>
              <Sparkles className="h-4 w-4 text-pink" /> AI điền thiếu ({incomplete.length})
            </Btn>
            <Btn
              size="sm"
              tone="pink"
              onClick={() => {
                const w = blank();
                setRows((r) => [...r, w]);
                setOpen(w.key);
                setDirty(true);
              }}
            >
              <Plus className="h-4 w-4" /> Thêm từ
            </Btn>
          </div>
        </div>

        {more && (
          <div className="mt-3 space-y-3 rounded-2xl border-2 border-line/15 p-4">
            <p className="text-sm font-semibold text-ink-soft">
              AI viết thêm từ mới cùng chủ đề và trình độ với bộ &quot;{meta.title}&quot;, không trùng {rows.length} từ đang có.
            </p>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Số từ muốn thêm">
              {[5, 10, 15, 20].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={more.count === n}
                  onClick={() => setMore({ ...more, count: n })}
                  className={cn(
                    "h-9 rounded-full border-2 px-4 text-sm font-extrabold",
                    more.count === n ? "border-line bg-obsidian text-white dark:bg-white dark:text-obsidian" : "border-line/15 text-ink-soft hover:border-pink hover:text-pink",
                  )}
                >
                  {n} từ
                </button>
              ))}
              <label className="flex items-center gap-2 text-sm font-bold text-ink-soft">
                hoặc
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_MORE}
                  value={more.count || ""}
                  onChange={(e) => setMore({ ...more, count: Math.min(MAX_MORE, Math.max(0, Math.floor(Number(e.target.value) || 0))) })}
                  aria-label={`Số từ muốn thêm, từ 1 đến ${MAX_MORE}`}
                  className="h-9 w-20 py-1 text-center font-extrabold"
                />
                từ <span className="font-semibold text-muted">(tối đa {MAX_MORE})</span>
              </label>
            </div>
            <Input
              value={more.hint}
              maxLength={200}
              onChange={(e) => setMore({ ...more, hint: e.target.value })}
              placeholder="Muốn kiểu từ gì? (không bắt buộc), ví dụ: từ về bảo mật tài khoản, cụm từ hay dùng khi bình luận"
            />
            <div className="flex justify-end gap-2">
              <Btn size="sm" tone="ghost" onClick={() => setMore(null)}>
                Huỷ
              </Btn>
              <Btn size="sm" tone="pink" onClick={aiAddWords} busy={ai.pending} disabled={more.count < 1}>
                <Sparkles className="h-4 w-4" /> Tạo {more.count || ""} từ
              </Btn>
            </div>
          </div>
        )}

        {paste !== null && (
          <div className="mt-3 space-y-2">
            <Textarea
              autoFocus
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              placeholder={"Mỗi dòng một từ, ví dụ:\nairport - sân bay\nboarding pass\tthẻ lên máy bay\ndelay"}
              className="min-h-36 font-mono text-sm"
            />
            <div className="flex justify-end gap-2">
              <Btn size="sm" tone="ghost" onClick={() => setPaste(null)}>
                Huỷ
              </Btn>
              <Btn
                size="sm"
                tone="pink"
                onClick={() => {
                  const have = new Set(rows.map((w) => w.word.toLowerCase()));
                  const add = parsePaste(paste)
                    .filter((w) => !have.has(w.word.toLowerCase()))
                    .map((w) => ({ ...w, fresh: true }));
                  setRows((r) => [...r, ...add]);
                  if (add.length) jumpTo.current = add[0].key;
                  setPaste(null);
                  setDirty(true);
                  toast(true, `Đã thêm ${add.length} dòng. Bấm "AI điền thiếu" để có phiên âm và ví dụ.`);
                }}
              >
                Thêm vào bảng
              </Btn>
            </div>
          </div>
        )}

        {rows.length === 0 ? (
          <p className="mt-6 text-center font-semibold text-ink-soft">Chưa có từ nào. Thêm từng từ, dán cả danh sách, hoặc nhập từ file ở mục Nhập bằng AI.</p>
        ) : (
          <ol className="mt-3 divide-y-2 divide-line/10 border-y-2 border-line/10">
            {rows.map((w, i) => {
              const expanded = open === w.key;
              const missing = !w.word.trim() || !w.meaning_vi.trim();
              const firstFresh = w.fresh && !rows[i - 1]?.fresh;
              const freshCount = firstFresh ? rows.slice(i).filter((x) => x.fresh).length : 0;
              return (
                <li
                  key={w.key}
                  id={`word-${w.key}`}
                  className={cn(
                    "scroll-mt-24 py-2",
                    w.fresh && "relative bg-pink-faint/70 before:absolute before:inset-y-0 before:-left-3 before:w-1 before:rounded-full before:bg-pink dark:bg-pink/[0.07]",
                    expanded && !w.fresh && "bg-pink-faint/60 dark:bg-white/[0.03]",
                  )}
                >
                  {firstFresh && (
                    <p className="mb-2 flex items-center gap-2 text-xs font-extrabold text-pink">
                      <Sparkles className="h-3.5 w-3.5" /> {freshCount} từ mới bên dưới, chưa lưu: xem lại rồi bấm Lưu
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <span className={cn("w-6 shrink-0 text-right text-xs font-bold tabular", w.fresh ? "text-pink" : "text-muted")}>{w.fresh ? "Mới" : i + 1}</span>
                    <Input
                      value={w.word}
                      onChange={(e) => update(w.key, { word: e.target.value })}
                      placeholder="word"
                      aria-label={`Từ thứ ${i + 1}`}
                      className={cn("h-10 flex-1 py-1 font-extrabold", missing && !w.word.trim() && "border-[#e5484d]")}
                    />
                    <Input
                      value={w.meaning_vi}
                      onChange={(e) => update(w.key, { meaning_vi: e.target.value })}
                      placeholder="nghĩa"
                      aria-label={`Nghĩa của từ thứ ${i + 1}`}
                      className={cn("h-10 flex-1 py-1", missing && !w.meaning_vi.trim() && "border-[#e5484d]")}
                    />
                    <button
                      type="button"
                      onClick={() => setOpen(expanded ? null : w.key)}
                      aria-expanded={expanded}
                      className="hidden h-10 shrink-0 rounded-xl px-2 text-xs font-extrabold text-ink-soft hover:bg-ink/5 sm:block"
                    >
                      {expanded ? "Thu gọn" : "Chi tiết"}
                    </button>
                    <button type="button" onClick={() => setOpen(expanded ? null : w.key)} aria-label="Chi tiết" className="h-10 shrink-0 px-1 text-xs font-extrabold text-ink-soft sm:hidden">
                      ⋯
                    </button>
                  </div>
                  {w.fresh && !expanded && (w.phonetic || w.example_en) && (
                    <p className="ml-8 mt-1 text-sm font-semibold text-ink-soft">
                      {w.phonetic && <span className="mr-2 text-muted">{w.phonetic}</span>}
                      {w.part_of_speech && <span className="mr-2 text-xs font-bold text-muted">{w.part_of_speech}</span>}
                      {w.example_en}
                      {w.example_vi && <span className="block text-muted">{w.example_vi}</span>}
                    </p>
                  )}
                  {expanded && (
                    <div className="ml-8 mt-2 grid gap-2 pb-2 sm:grid-cols-2">
                      <Field label="Phiên âm">
                        <Input value={w.phonetic} onChange={(e) => update(w.key, { phonetic: e.target.value })} placeholder="/ˈeə.pɔːt/" />
                      </Field>
                      <Field label="Từ loại">
                        <Input value={w.part_of_speech} onChange={(e) => update(w.key, { part_of_speech: e.target.value })} placeholder="noun" />
                      </Field>
                      <Field label="Ví dụ tiếng Anh">
                        <Input value={w.example_en} onChange={(e) => update(w.key, { example_en: e.target.value })} />
                      </Field>
                      <Field label="Dịch ví dụ">
                        <Input value={w.example_vi} onChange={(e) => update(w.key, { example_vi: e.target.value })} />
                      </Field>
                      <Field label="Ảnh minh hoạ (URL, không bắt buộc)" className="sm:col-span-2">
                        <Input value={w.image_url} onChange={(e) => update(w.key, { image_url: e.target.value })} placeholder="https://..." />
                      </Field>
                      <div className="flex justify-end sm:col-span-2">
                        <ConfirmDelete
                          what={w.word || "dòng này"}
                          onConfirm={async () => {
                            if (w.id) {
                              const r = await deleteWord(w.id);
                              if (!r.ok) return void toast(false, r.error);
                            }
                            setRows((r) => r.filter((x) => x.key !== w.key));
                            setOpen(null);
                            toast(true, `Đã xoá "${w.word}"`);
                          }}
                        />
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="border-t-2 border-line/10 pt-6">
        <h2 className="font-display text-lg font-extrabold">Xoá bộ từ</h2>
        <p className="mt-1 text-sm font-semibold text-ink-soft">Xoá cả bộ và toàn bộ {rows.length} từ bên trong, kể cả tiến độ ôn tập của học viên với các từ này. Không hoàn tác được.</p>
        <div className="mt-3">
          <ConfirmDelete
            size="md"
            label="Xoá bộ từ này"
            what={meta.title}
            detail="Bộ từ, mọi từ bên trong và tiến độ học của học viên với bộ này sẽ bị xoá vĩnh viễn."
            onConfirm={async () => {
              const r = await deleteDeck(deck.id);
              if (!r.ok) return void toast(false, r.error);
              setDirty(false);
              toast(true, "Đã xoá bộ từ");
              router.push("/admin/decks");
            }}
          />
        </div>
      </section>

      {/* Sticky save bar: always reachable on a phone */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-surface-solid/95 px-4 py-3 backdrop-blur lg:left-60">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <p className="text-sm font-bold text-ink-soft">{dirty ? "Có thay đổi chưa lưu" : "Đã lưu hết"}</p>
          <div className="flex gap-2">
            {dirty && (
              <Btn
                tone="ghost"
                onClick={() => {
                  setRows(initial.map(toRow));
                  setMeta({ ...deck, emoji: deck.emoji ?? "📚", description: deck.description ?? "" });
                  setDirty(false);
                }}
              >
                <X className="h-4 w-4" /> Bỏ thay đổi
              </Btn>
            )}
            <Btn tone="pink" onClick={saveAll} busy={pending} disabled={!dirty}>
              <Save className="h-4 w-4" /> Lưu
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
