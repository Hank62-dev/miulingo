"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, ClipboardPaste, Eye, Plus, Search, Sparkles, Wand2, X } from "lucide-react";
import { aiCompleteWords, aiMoreWords, deleteDeck, deleteWord, saveDeck, saveWords } from "@/features/admin/actions";
import { Advanced, AiPanel, AiWorking, Btn, ConfirmDelete, ComboInput, EditorBar, Field, Input, Select, Textarea, useAdminAction, useToast } from "./ui";
import { EmojiField, EmojiImg } from "./emoji-picker";
import { SortableList } from "./sortable";
import { TOPIC_SUGGESTIONS } from "./deck-library";
import { cn } from "@/shared/lib/utils";
import type { Level } from "@/features/admin/lib/admin";
import { useConfirm } from "@/shared/ui/confirm-dialog";

type Meta = { id: string; slug: string | null; title: string; topic: string; level: string; emoji: string | null; description: string | null; is_public: boolean };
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
const fold = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
const isIncomplete = (w: Word) => Boolean(w.word.trim()) && (!w.meaning_vi.trim() || !w.phonetic.trim() || !w.example_en.trim());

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
  const fill = useAdminAction();
  const start = { ...deck, emoji: deck.emoji ?? "📚", description: deck.description ?? "" };
  const [meta, setMetaRaw] = useState(start);
  const [rows, setRowsRaw] = useState<Word[]>(() => initial.map(toRow));
  // What "Bỏ thay đổi" goes back to: the last saved version.
  const [base, setBase] = useState(() => ({ meta: start, rows: initial.map(toRow) }));
  const [dirty, setDirty] = useState(false);
  const [panel, setPanel] = useState<"paste" | "more" | null>(null);
  const [paste, setPaste] = useState("");
  const [more, setMore] = useState({ count: 10, hint: "" });
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const jumpTo = useRef<string | null>(null);

  const setMeta = (p: Partial<typeof meta>) => (setMetaRaw((m) => ({ ...m, ...p })), setDirty(true));
  const setRows = (f: (r: Word[]) => Word[]) => (setRowsRaw(f), setDirty(true));
  const update = (key: string, patch: Partial<Word>) => setRows((r) => r.map((w) => (w.key === key ? { ...w, ...patch } : w)));

  // After new words land at the bottom, bring the first one into view.
  useEffect(() => {
    if (!jumpTo.current) return;
    const el = document.getElementById(`word-${jumpTo.current}`);
    el?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    el?.querySelector("input")?.focus({ preventScroll: true });
    jumpTo.current = null;
  }, [rows]);

  const incomplete = rows.filter(isIncomplete);
  // Lines left completely empty are simply dropped on save; half-filled ones must be finished.
  const filled = rows.filter((w) => w.word.trim() || w.meaning_vi.trim());
  const invalid = filled.filter((w) => !w.word.trim() || !w.meaning_vi.trim());
  const searching = q.trim().length > 0;
  const shown = searching ? rows.filter((w) => fold(`${w.word} ${w.meaning_vi}`).includes(fold(q.trim()))) : rows;
  const freshCount = rows.filter((w) => w.fresh).length;

  function addBlank() {
    const w = blank();
    setQ("");
    setRows((r) => [...r, w]);
    jumpTo.current = w.key;
  }

  function saveAll() {
    if (invalid.length) {
      toast(false, `${invalid.length} dòng còn thiếu từ hoặc nghĩa tiếng Việt (viền đỏ).`);
      setQ("");
      jumpTo.current = invalid[0].key;
      setRowsRaw((r) => [...r]);
      return;
    }
    exec(
      async () => {
        const m = await saveDeck({ ...meta, slug: meta.slug ?? undefined, level: meta.level as Level });
        if (!m.ok) return m;
        return saveWords(deck.id, filled.map(stripKey));
      },
      (d) => (d ? `Đã lưu: ${d.updated} từ cập nhật, ${d.added} từ mới` : "Đã lưu"),
      () => {
        setDirty(false);
        const kept = rows.filter((w) => w.word.trim() || w.meaning_vi.trim()).map((w) => (w.fresh ? { ...w, fresh: false } : w));
        setRowsRaw(kept);
        setBase({ meta, rows: kept });
        router.refresh();
      },
    );
  }

  function aiAddWords() {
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
      (d) => `AI đã thêm ${d?.length ?? 0} từ vào cuối bảng. Xem lại rồi bấm Lưu.`,
      (d) => {
        if (!d?.length) return;
        const added = d.map((w) => ({ ...blank(w.word, w.meaning_vi), phonetic: w.phonetic, part_of_speech: w.part_of_speech, example_en: w.example_en, example_vi: w.example_vi, fresh: true }));
        setQ("");
        setRows((r) => [...r, ...added]);
        jumpTo.current = added[0].key;
        setPanel(null);
      },
    );
  }

  function aiFill() {
    const target = incomplete.slice(0, 60);
    if (!target.length) return toast(true, "Các từ đều đã đủ thông tin.");
    fill.exec(
      () => aiCompleteWords(target.map((w) => ({ word: w.word, meaning_vi: w.meaning_vi || undefined }))),
      (d) => `AI đã điền ${d?.filter(Boolean).length ?? 0} từ. Xem lại rồi bấm Lưu.`,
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
              fresh: true,
            };
          }),
        );
      },
    );
  }

  async function removeWord(w: Word) {
    if (w.id) {
      const ok = await confirm({ title: `Xoá “${w.word}”?`, description: "Từ này bị xoá khỏi bộ ngay, kể cả tiến độ ôn của học viên với từ này.", confirmLabel: "Xoá", tone: "danger" });
      if (!ok) return;
      const r = await deleteWord(w.id);
      if (!r.ok) return void toast(false, r.error);
      toast(true, `Đã xoá “${w.word}”`);
    }
    // Not saved yet: nothing on the server, just drop the line.
    setRowsRaw((r) => r.filter((x) => x.key !== w.key));
    if (open === w.key) setOpen(null);
  }

  const togglePanel = (p: "paste" | "more") => setPanel((x) => (x === p ? null : p));

  return (
    <div className="space-y-8 pb-28">
      <div>
        <Link href="/admin/decks" className="inline-flex items-center gap-1 text-sm font-bold text-ink-soft hover:text-pink">
          <ArrowLeft className="h-4 w-4" /> Kho từ vựng
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            <EmojiImg emoji={meta.emoji} className="mr-2 h-9 w-9 align-[-0.3em] text-3xl" />
            {meta.title || "Bộ từ chưa đặt tên"}
          </h1>
          {meta.slug && base.meta.is_public && (
            <Link href={`/learn/${meta.slug}`} target="_blank" className="inline-flex items-center gap-1 text-sm font-bold text-pink">
              <Eye className="h-4 w-4" /> Xem như học viên
            </Link>
          )}
        </div>
      </div>

      {/* Deck settings */}
      <section className="grid gap-3 sm:grid-cols-[5rem_1fr] lg:grid-cols-[5rem_1fr_14rem_11rem]">
        <EmojiField value={meta.emoji} onChange={(v) => setMeta({ emoji: v })} />
        <Field label="Tên bộ từ">
          <Input value={meta.title} onChange={(e) => setMeta({ title: e.target.value })} />
        </Field>
        <Field label="Thư viện" className="sm:col-span-2 lg:col-span-1">
          <ComboInput value={meta.topic} onChange={(v) => setMeta({ topic: v })} options={[...topics, ...TOPIC_SUGGESTIONS]} newLabel="Tạo thư viện mới" />
        </Field>
        <Field label="Trình độ" className="sm:col-span-2 lg:col-span-1">
          <Select value={meta.level} onChange={(e) => setMeta({ level: e.target.value })} options={["Beginner", "Intermediate", "Advanced"]} />
        </Field>
        <Field label="Mô tả ngắn" hint="Học viên thấy dòng này dưới tên bộ từ" className="sm:col-span-2 lg:col-span-4">
          <Input value={meta.description} onChange={(e) => setMeta({ description: e.target.value })} />
        </Field>
      </section>

      {/* Words */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-extrabold">
            Từ trong bộ <span className="tabular text-sm font-bold text-muted">{rows.length}</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            <Btn size="sm" onClick={() => togglePanel("paste")} aria-expanded={panel === "paste"}>
              <ClipboardPaste className="h-4 w-4" /> Dán danh sách
            </Btn>
            <Btn size="sm" onClick={() => togglePanel("more")} aria-expanded={panel === "more"}>
              <Wand2 className="h-4 w-4 text-pink" /> AI thêm từ
            </Btn>
            <Btn size="sm" tone="pink" onClick={addBlank}>
              <Plus className="h-4 w-4" /> Thêm từ
            </Btn>
          </div>
        </div>

        {panel === "more" && (
          <AiPanel title={`AI viết thêm từ cho “${meta.title}”`} pending={ai.pending}>
            <p className="text-sm font-semibold text-ink-soft">Cùng thư viện và trình độ, không trùng {rows.length} từ đang có.</p>
            <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Số từ muốn thêm">
              {[5, 10, 15, 20, 30].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={more.count === n}
                  onClick={() => setMore({ ...more, count: n })}
                  className={cn(
                    "h-9 rounded-full border-2 px-4 text-sm font-extrabold",
                    more.count === n ? "border-line bg-ink text-surface-solid" : "border-line/15 bg-surface text-ink-soft hover:border-pink hover:text-pink",
                  )}
                >
                  {n} từ
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Input
                value={more.hint}
                maxLength={200}
                onChange={(e) => setMore({ ...more, hint: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && !ai.pending && aiAddWords()}
                placeholder="Muốn kiểu từ gì? (không bắt buộc) Ví dụ: cụm động từ hay dùng khi đi làm"
                className="flex-1"
              />
              <Btn tone="pink" onClick={aiAddWords} busy={ai.pending} className="shrink-0">
                <Sparkles className="h-4 w-4" /> Tạo {Math.min(MAX_MORE, more.count)} từ
              </Btn>
            </div>
          </AiPanel>
        )}

        {panel === "paste" && (
          <div className="space-y-2 rounded-2xl border-2 border-line/15 p-4">
            <Textarea
              autoFocus
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              placeholder={"Mỗi dòng một từ, nghĩa có thể có hoặc không:\nairport - sân bay\nboarding pass\tthẻ lên máy bay\ndelay"}
              className="min-h-36 font-mono text-sm"
            />
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-muted">Từ đã có trong bộ sẽ tự bỏ qua.</p>
              <div className="flex gap-2">
                <Btn size="sm" tone="ghost" onClick={() => setPanel(null)}>
                  Đóng
                </Btn>
                <Btn
                  size="sm"
                  tone="pink"
                  disabled={!paste.trim()}
                  onClick={() => {
                    const have = new Set(rows.map((w) => w.word.toLowerCase()));
                    const add = parsePaste(paste)
                      .filter((w) => !have.has(w.word.toLowerCase()))
                      .map((w) => ({ ...w, fresh: true }));
                    setQ("");
                    setRows((r) => [...r, ...add]);
                    if (add.length) jumpTo.current = add[0].key;
                    setPaste("");
                    setPanel(null);
                    toast(true, `Đã thêm ${add.length} từ. Bấm “AI điền thiếu” để có phiên âm và ví dụ.`);
                  }}
                >
                  Thêm vào bộ
                </Btn>
              </div>
            </div>
          </div>
        )}

        {rows.length > 0 && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm từ hoặc nghĩa trong bộ..." className="h-10 py-1 pl-9" aria-label="Tìm trong bộ" />
            </div>
            {incomplete.length > 0 && (
              <Btn size="sm" onClick={aiFill} busy={fill.pending} className="shrink-0">
                <Sparkles className="h-4 w-4 text-pink" /> AI điền phiên âm, ví dụ ({incomplete.length} từ thiếu)
              </Btn>
            )}
          </div>
        )}
        <AiWorking on={fill.pending} text="AI đang điền phiên âm và ví dụ" />
        {freshCount > 0 && (
          <p className="flex items-center gap-2 text-sm font-extrabold text-pink-text">
            <Sparkles className="h-4 w-4" /> {freshCount} từ mới hoặc vừa được AI điền (tô hồng), chưa lưu: xem lại rồi bấm Lưu.
          </p>
        )}

        {rows.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-line/30 px-6 py-10 text-center">
            <p className="font-display text-lg font-extrabold">Bộ này chưa có từ nào</p>
            <p className="mt-1 text-sm font-semibold text-ink-soft">Thêm từng từ, dán cả danh sách, hoặc để AI viết thêm cho đúng chủ đề.</p>
          </div>
        ) : shown.length === 0 ? (
          <p className="py-6 text-center font-semibold text-ink-soft">Không có từ nào khớp “{q}”.</p>
        ) : (
          <>
            <div className="hidden grid-cols-[1.75rem_1fr_1fr_1fr_5rem] gap-2 px-0 text-xs font-extrabold text-muted lg:grid" aria-hidden>
              <span />
              <span>Từ</span>
              <span>Nghĩa tiếng Việt</span>
              <span>Phiên âm</span>
              <span />
            </div>
            <SortableList
              as="ol"
              items={shown}
              getKey={(w) => w.key}
              label="từ"
              disabled={searching}
              onChange={(next) => !searching && setRows(() => next)}
              className="divide-y-2 divide-line/10 border-y-2 border-line/10"
              itemClassName={(w) => cn("scroll-mt-28", w.fresh && "bg-pink-faint/70 dark:bg-pink/[0.07]", open === w.key && !w.fresh && "bg-pink-faint/50 dark:bg-white/[0.03]")}
            >
              {(w, grip) => (
                <WordRow
                  w={w}
                  grip={grip}
                  expanded={open === w.key}
                  onToggle={() => setOpen(open === w.key ? null : w.key)}
                  onChange={(p) => update(w.key, p)}
                  onRemove={() => void removeWord(w)}
                />
              )}
            </SortableList>
            {searching && <p className="text-xs font-semibold text-muted">Đang tìm nên tạm tắt kéo-thả.</p>}
            <button
              type="button"
              onClick={addBlank}
              className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line/30 text-sm font-extrabold text-ink-soft hover:border-pink hover:text-pink"
            >
              <Plus className="h-4 w-4" /> Thêm từ
            </button>
          </>
        )}
      </section>

      <Advanced label="Xoá bộ từ">
        <p className="text-sm font-semibold text-ink-soft">Xoá cả bộ và {rows.length} từ bên trong, kể cả tiến độ ôn tập của học viên với các từ này. Không hoàn tác được.</p>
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
      </Advanced>

      <EditorBar
        dirty={dirty}
        saving={pending}
        onSave={saveAll}
        isPublic={meta.is_public}
        onPublicChange={(v) => setMeta({ is_public: v })}
        onDiscard={() => {
          setRowsRaw(base.rows);
          setMetaRaw(base.meta);
          setDirty(false);
        }}
      />
    </div>
  );
}

function WordRow({
  w,
  grip,
  expanded,
  onToggle,
  onChange,
  onRemove,
}: {
  w: Word;
  grip: React.ReactNode;
  expanded: boolean;
  onToggle: () => void;
  onChange: (p: Partial<Word>) => void;
  onRemove: () => void;
}) {
  const noWord = !w.word.trim();
  const noMeaning = !w.meaning_vi.trim();
  const missing = isIncomplete(w);
  return (
    <div id={`word-${w.key}`} className="py-1.5">
      <div className="grid grid-cols-[1.75rem_1fr_1fr_auto] items-center gap-2 lg:grid-cols-[1.75rem_1fr_1fr_1fr_5rem]">
        {grip ?? <span />}
        <Input
          value={w.word}
          onChange={(e) => onChange({ word: e.target.value })}
          placeholder="word"
          aria-label="Từ tiếng Anh"
          className={cn("h-10 py-1 font-extrabold", noWord && "border-[#e5484d]")}
        />
        <Input
          value={w.meaning_vi}
          onChange={(e) => onChange({ meaning_vi: e.target.value })}
          placeholder="nghĩa"
          aria-label={`Nghĩa của ${w.word || "từ"}`}
          className={cn("h-10 py-1", noMeaning && !noWord && "border-[#e5484d]")}
        />
        <Input
          value={w.phonetic}
          onChange={(e) => onChange({ phonetic: e.target.value })}
          placeholder="/ˈfəʊ.nə.tɪk/"
          aria-label={`Phiên âm của ${w.word || "từ"}`}
          className="hidden h-10 py-1 text-ink-soft lg:block"
        />
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-label={expanded ? `Thu gọn ${w.word}` : `Chi tiết ${w.word}: ví dụ, từ loại, ảnh`}
            className="relative grid h-10 w-9 place-items-center rounded-xl text-ink-soft hover:bg-ink/5 hover:text-ink"
          >
            <ChevronDown className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")} />
            {missing && !expanded && <span className="absolute right-1.5 top-2 h-2 w-2 rounded-full bg-pink" title="Còn thiếu phiên âm hoặc ví dụ" />}
          </button>
          <button type="button" onClick={onRemove} aria-label={`Xoá ${w.word || "dòng này"}`} className="hidden h-10 w-9 place-items-center rounded-xl text-muted hover:bg-[#ffe4e4] hover:text-[#c62828] lg:grid dark:hover:bg-[#3a1c1c]">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      {!expanded && w.example_en && (
        <p className="ml-9 mt-1 truncate text-sm font-semibold text-ink-soft">
          {w.part_of_speech && <span className="mr-2 text-xs font-bold text-muted">{w.part_of_speech}</span>}
          {w.example_en}
        </p>
      )}
      {expanded && (
        <div className="ml-9 mt-2 grid gap-2 pb-2 sm:grid-cols-2">
          <Field label="Phiên âm" className="lg:hidden">
            <Input value={w.phonetic} onChange={(e) => onChange({ phonetic: e.target.value })} placeholder="/ˈeə.pɔːt/" />
          </Field>
          <Field label="Từ loại">
            <Input value={w.part_of_speech} onChange={(e) => onChange({ part_of_speech: e.target.value })} placeholder="noun" />
          </Field>
          <Field label="Ví dụ tiếng Anh" className="sm:col-span-2">
            <Input value={w.example_en} onChange={(e) => onChange({ example_en: e.target.value })} />
          </Field>
          <Field label="Dịch ví dụ" className="sm:col-span-2">
            <Input value={w.example_vi} onChange={(e) => onChange({ example_vi: e.target.value })} />
          </Field>
          <Field label="Ảnh minh hoạ (link, không bắt buộc)" className="sm:col-span-2">
            <Input value={w.image_url} onChange={(e) => onChange({ image_url: e.target.value })} placeholder="https://..." />
          </Field>
          <div className="flex justify-end sm:col-span-2 lg:hidden">
            <Btn tone="ghost" size="sm" onClick={onRemove}>
              <X className="h-4 w-4" /> Xoá từ này
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
}
