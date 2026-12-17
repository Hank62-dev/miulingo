"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, FileUp, Plus, Search, Sparkles } from "lucide-react";
import { saveDeck } from "@/features/admin/actions";
import { AdminHeader, Btn, EmptyState, ComboInput, Field, Input, LEVEL_VI, Select, StatusDot, Toggle, useAdminAction } from "./ui";
import { cn } from "@/shared/lib/utils";
import type { Level } from "@/features/admin/lib/admin";
import { useConfirm } from "@/shared/ui/confirm-dialog";

type Deck = { id: string; slug: string | null; title: string; topic: string; level: string; emoji: string | null; is_public: boolean; words: number };

export const TOPIC_SUGGESTIONS = ["Đời sống", "Du lịch", "Công việc", "Học thuật", "Thiên nhiên", "Sức khoẻ", "Công nghệ", "Giao tiếp", "Kinh doanh", "IELTS", "TOEIC"];

export function DeckLibrary({ decks }: { decks: Deck[] }) {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [level, setLevel] = useState<string>("all");
  const [creating, setCreating] = useState(false);

  const topics = useMemo(() => [...new Set(decks.map((d) => d.topic))].sort((a, b) => a.localeCompare(b, "vi")), [decks]);
  const shown = decks.filter(
    (d) =>
      (!topic || d.topic === topic) &&
      (level === "all" || d.level === level) &&
      (!q || d.title.toLowerCase().includes(q.toLowerCase()) || (d.slug ?? "").includes(q.toLowerCase())),
  );
  const groups = topics.map((t) => ({ topic: t, decks: shown.filter((d) => d.topic === t) })).filter((g) => g.decks.length);
  const totalWords = decks.reduce((n, d) => n + d.words, 0);

  return (
    <div className="space-y-6">
      <AdminHeader title="Kho từ vựng" description={`${decks.length} bộ từ, ${totalWords.toLocaleString("vi-VN")} từ, chia trong ${topics.length} thư viện chủ đề.`}>
        <Link href="/admin/import" className="key-3d inline-flex h-11 items-center gap-1.5 rounded-xl bg-surface px-4 font-display font-extrabold [--key-depth:3px]">
          <FileUp className="h-4 w-4" /> Nhập từ file
        </Link>
        <Link href="/admin/import?mode=topic" className="key-3d inline-flex h-11 items-center gap-1.5 rounded-xl bg-surface px-4 font-display font-extrabold [--key-depth:3px]">
          <Sparkles className="h-4 w-4 text-pink" /> AI tạo bộ từ
        </Link>
        <Btn tone="pink" onClick={() => setCreating((v) => !v)} aria-expanded={creating}>
          <Plus className="h-4 w-4" /> Bộ từ mới
        </Btn>
      </AdminHeader>

      <AnimatePresence initial={false}>{creating && <NewDeck topics={topics} onDone={() => setCreating(false)} />}</AnimatePresence>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm bộ từ..." className="pl-9" aria-label="Tìm bộ từ" />
        </div>
        <Select value={level} onChange={(e) => setLevel(e.target.value)} options={[{ value: "all", label: "Mọi trình độ" }, ...["Beginner", "Intermediate", "Advanced"].map((l) => ({ value: l, label: LEVEL_VI[l] }))]} className="sm:w-44" aria-label="Lọc trình độ" />
      </div>
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
        {[null, ...topics].map((t) => (
          <button
            key={t ?? "all"}
            type="button"
            onClick={() => setTopic(t)}
            aria-pressed={topic === t}
            className={cn("h-9 shrink-0 rounded-full border-2 px-3.5 text-sm font-extrabold", topic === t ? "border-line bg-ink text-surface-solid" : "border-line/20 text-ink-soft")}
          >
            {t ?? "Tất cả"} <span className="opacity-60">{t ? decks.filter((d) => d.topic === t).length : decks.length}</span>
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <EmptyState title={decks.length ? "Không có bộ từ nào khớp bộ lọc" : "Kho từ vựng đang trống"}>
          {decks.length ? "Thử bỏ bớt bộ lọc." : "Tạo bộ từ đầu tiên, hoặc nhập từ file để AI chia chủ đề giúp bạn."}
        </EmptyState>
      ) : (
        groups.map((g) => (
          <section key={g.topic}>
            <h2 className="font-display text-lg font-extrabold">
              {g.topic} <span className="text-sm font-bold text-muted">{g.decks.length} bộ</span>
            </h2>
            <ul className="mt-1 divide-y-2 divide-line/10">
              {g.decks.map((d) => (
                <li key={d.id}>
                  <Link href={`/admin/decks/${d.id}`} className="group flex items-center gap-3 py-3 active:opacity-70">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-line bg-pink-faint text-lg">{d.emoji || "📚"}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold group-hover:text-pink">{d.title}</p>
                      <p className="flex flex-wrap items-center gap-x-3 text-xs font-semibold text-muted">
                        <span>{LEVEL_VI[d.level] ?? d.level}</span>
                        <span>{d.words} từ</span>
                        <StatusDot on={d.is_public} />
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function NewDeck({ topics, onDone }: { topics: string[]; onDone: () => void }) {
  const router = useRouter();
  const { pending, exec } = useAdminAction();
  const confirm = useConfirm();
  const [f, setF] = useState({ title: "", topic: topics[0] ?? "Đời sống", level: "Beginner", emoji: "📚", is_public: false });
  return (
    <motion.form
      // Clipped only while it opens or closes: once open, the library list may hang out below the form.
      initial={{ opacity: 0, height: 0, overflow: "hidden" }}
      animate={{ opacity: 1, height: "auto", transitionEnd: { overflow: "visible" } }}
      exit={{ opacity: 0, height: 0, overflow: "hidden" }}
      className="relative z-20"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await confirm({ title: "Tạo bộ từ mới?", description: `“${f.title}” trong thư viện ${f.topic}.`, confirmLabel: "Tạo bộ từ" });
        if (!ok) return;
        exec(() => saveDeck({ ...f, level: f.level as Level, position: 0, description: "" }), "Đã tạo bộ từ", (id) => {
          onDone();
          if (id) router.push(`/admin/decks/${id}`);
        });
      }}
    >
      <div className="grid gap-3 rounded-2xl border-2 border-line bg-surface p-4 sm:grid-cols-[1fr_12rem_10rem_5rem]">
        <Field label="Tên bộ từ">
          <Input required autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ví dụ: Ở nhà hàng" />
        </Field>
        <Field label="Thư viện">
          <ComboInput required value={f.topic} onChange={(v) => setF({ ...f, topic: v })} options={[...topics, ...TOPIC_SUGGESTIONS]} newLabel="Tạo thư viện mới" />
        </Field>
        <Field label="Trình độ">
          <Select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} options={["Beginner", "Intermediate", "Advanced"]} />
        </Field>
        <Field label="Biểu tượng">
          <Input value={f.emoji} onChange={(e) => setF({ ...f, emoji: e.target.value })} maxLength={8} />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-4">
          <Toggle checked={f.is_public} onChange={(v) => setF({ ...f, is_public: v })} label={f.is_public ? "Hiện cho học viên" : "Lưu nháp (ẩn)"} />
          <div className="flex gap-2">
            <Btn type="button" tone="ghost" onClick={onDone}>
              Huỷ
            </Btn>
            <Btn tone="pink" busy={pending}>
              Tạo và thêm từ
            </Btn>
          </div>
        </div>
      </div>
    </motion.form>
  );
}
