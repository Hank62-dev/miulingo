"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Sparkles } from "lucide-react";
import { saveDeck } from "@/features/admin/actions";
import { AdminHeader, Btn, ComboInput, Field, Input, Select, Toggle, useAdminAction } from "./ui";
import { EmojiField } from "./emoji-picker";
import { ContentList, type ListItem } from "./content-list";
import type { Level } from "@/features/admin/lib/admin";

type Deck = { id: string; slug: string | null; title: string; topic: string; level: string; emoji: string | null; is_public: boolean; words: number };

export const TOPIC_SUGGESTIONS = ["Đời sống", "Du lịch", "Công việc", "Học thuật", "Thiên nhiên", "Sức khoẻ", "Công nghệ", "Giao tiếp", "Kinh doanh", "IELTS", "TOEIC"];

export function DeckLibrary({ decks }: { decks: Deck[] }) {
  const [creating, setCreating] = useState(false);
  // The React Compiler memoises these, so the list keeps its own state between renders.
  const topics = [...new Set(decks.map((d) => d.topic))];
  const totalWords = decks.reduce((n, d) => n + d.words, 0);
  const items: ListItem[] = decks.map((d) => ({
    id: d.id,
    title: d.title,
    href: `/admin/decks/${d.id}`,
    level: d.level,
    is_public: d.is_public,
    group: d.topic,
    emoji: d.emoji,
    meta: [`${d.words} từ`],
    search: d.slug ?? "",
  }));

  return (
    <div className="space-y-6">
      <AdminHeader title="Kho từ vựng" description={`${decks.length} bộ từ, ${totalWords.toLocaleString("vi-VN")} từ, trong ${topics.length} thư viện.`}>
        <Link href="/admin/import" className="key-3d inline-flex h-11 items-center gap-1.5 rounded-xl bg-surface px-4 font-display font-extrabold [--key-depth:3px]">
          <Sparkles className="h-4 w-4 text-pink" /> Nhập bằng AI
        </Link>
        <Btn tone="pink" onClick={() => setCreating((v) => !v)} aria-expanded={creating}>
          <Plus className="h-4 w-4" /> Bộ từ mới
        </Btn>
      </AdminHeader>

      <AnimatePresence initial={false}>{creating && <NewDeck topics={topics} onDone={() => setCreating(false)} />}</AnimatePresence>

      <ContentList
        table="decks"
        items={items}
        noun="bộ từ"
        groupNoun="thư viện"
        empty="Tạo bộ từ đầu tiên, hoặc vào Nhập bằng AI để AI tách từ trong tài liệu và chia thư viện giúp bạn."
      />
    </div>
  );
}

function NewDeck({ topics, onDone }: { topics: string[]; onDone: () => void }) {
  const router = useRouter();
  const { pending, exec } = useAdminAction();
  const [f, setF] = useState({ title: "", topic: topics[0] ?? "Đời sống", level: "Beginner", emoji: "📚", is_public: false });
  return (
    <motion.form
      // Fades in rather than growing in height: a height animation needs clipping, and clipping cut
      // the library dropdown off. Sits above the list below so the dropdown can hang over it.
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.18 }}
      className="relative z-30"
      onSubmit={(e) => {
        e.preventDefault();
        exec(() => saveDeck({ ...f, level: f.level as Level, description: "" }), "Đã tạo bộ từ", (id) => {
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
        <EmojiField value={f.emoji} onChange={(v) => setF({ ...f, emoji: v })} />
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
