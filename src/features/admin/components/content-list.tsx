"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { reorder, setPublic } from "@/features/admin/actions";
import { EmptyState, Input, LEVEL_VI, Select, Toggle, useToast } from "./ui";
import { EmojiImg } from "./emoji-picker";
import { SortableList } from "./sortable";
import { cn } from "@/shared/lib/utils";

export type ListItem = {
  id: string;
  title: string;
  href: string;
  level: string;
  is_public: boolean;
  /** Library or topic the item sits in; lists without groups leave it empty. */
  group?: string;
  emoji?: string | null;
  /** Short facts after the level: "24 từ", "4 nhiệm vụ". */
  meta?: string[];
  /** Extra text the search box also looks in (slug, summary). */
  search?: string;
};

const fold = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();

/**
 * A content list for decks, lessons or scenarios: search, level and status filters, groups,
 * drag to set the order learners see, and a switch to show or hide each item straight away.
 */
export function ContentList({
  table,
  items: initial,
  noun,
  groupNoun,
  empty,
}: {
  table: "decks" | "lessons" | "scenarios";
  items: ListItem[];
  /** "bộ từ", "bài", "tình huống". */
  noun: string;
  /** "thư viện", "chủ đề": set when the items are grouped. */
  groupNoun?: string;
  empty: React.ReactNode;
}) {
  const toast = useToast();
  const [items, setItems] = useState(initial);
  // The server's list wins when it changes (after a save elsewhere, a refresh).
  // Compared by content, so a parent re-render that rebuilds the same list changes nothing.
  const sig = JSON.stringify(initial);
  const [from, setFrom] = useState(sig);
  if (from !== sig) {
    setFrom(sig);
    setItems(initial);
  }
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const [level, setLevel] = useState("all");
  const [status, setStatus] = useState<"all" | "public" | "draft">("all");

  const groups = useMemo(() => (groupNoun ? [...new Set(items.map((i) => i.group ?? ""))] : [""]), [items, groupNoun]);
  const filtering = Boolean(q.trim()) || level !== "all" || status !== "all";
  const match = (i: ListItem) =>
    (!group || i.group === group) &&
    (level === "all" || i.level === level) &&
    (status === "all" || i.is_public === (status === "public")) &&
    (!q.trim() || fold(`${i.title} ${i.search ?? ""}`).includes(fold(q.trim())));
  const shown = groups.filter((g) => !group || g === group).map((g) => ({ name: g, items: items.filter((i) => (i.group ?? "") === g && match(i)) }));
  const total = shown.reduce((n, g) => n + g.items.length, 0);
  const drafts = items.filter((i) => !i.is_public).length;

  const saveOrder = async (ids: string[]) => {
    const r = await reorder(table, ids);
    toast(r.ok, r.ok ? "Đã lưu thứ tự mới" : r.error);
  };
  const togglePublic = async (it: ListItem, on: boolean) => {
    setItems((all) => all.map((x) => (x.id === it.id ? { ...x, is_public: on } : x)));
    const r = await setPublic(table, it.id, on);
    if (!r.ok) {
      setItems((all) => all.map((x) => (x.id === it.id ? { ...x, is_public: !on } : x)));
      return toast(false, r.error);
    }
    toast(true, on ? `Học viên đã thấy “${it.title}”` : `Đã ẩn “${it.title}”`);
  };

  if (!items.length) return <EmptyState title={`Chưa có ${noun} nào`}>{empty}</EmptyState>;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Tìm ${noun}...`} className="pl-9" aria-label={`Tìm ${noun}`} />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            options={[{ value: "all", label: "Mọi trình độ" }, ...["Beginner", "Intermediate", "Advanced"].map((l) => ({ value: l, label: LEVEL_VI[l] }))]}
            className="sm:w-40"
            aria-label="Lọc trình độ"
          />
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            options={[
              { value: "all", label: "Hiện và nháp" },
              { value: "public", label: "Học viên thấy" },
              { value: "draft", label: `Bản nháp (${drafts})` },
            ]}
            className="sm:w-44"
            aria-label="Lọc trạng thái"
          />
        </div>
      </div>

      {groupNoun && groups.length > 1 && (
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden" role="group" aria-label={`Lọc theo ${groupNoun}`}>
          {[null, ...groups].map((g) => (
            <button
              key={g ?? "all"}
              type="button"
              onClick={() => setGroup(g)}
              aria-pressed={group === g}
              className={cn("h-9 shrink-0 rounded-full border-2 px-3.5 text-sm font-extrabold", group === g ? "border-line bg-ink text-surface-solid" : "border-line/20 text-ink-soft hover:text-ink")}
            >
              {g ?? "Tất cả"} <span className="tabular opacity-60">{g === null ? items.length : items.filter((i) => i.group === g).length}</span>
            </button>
          ))}
        </div>
      )}

      <p className="text-xs font-semibold text-muted">
        {filtering ? "Đang lọc nên tạm tắt kéo-thả. Xoá bộ lọc để sắp xếp." : "Kéo ⠿ để đổi thứ tự học viên thấy, lưu ngay khi thả."}
      </p>

      {total === 0 ? (
        <EmptyState title={`Không có ${noun} nào khớp`}>Thử bỏ bớt bộ lọc.</EmptyState>
      ) : (
        shown
          .filter((g) => g.items.length)
          .map((g) => (
            <section key={g.name} aria-label={g.name || undefined}>
              {groupNoun && (
                <h2 className="mb-1 font-display text-lg font-extrabold">
                  {g.name} <span className="text-sm font-bold text-muted">{g.items.length}</span>
                </h2>
              )}
              <SortableList
                items={g.items}
                getKey={(i) => i.id}
                label={noun}
                disabled={filtering}
                onChange={(next) => setItems((all) => [...all.filter((i) => (i.group ?? "") !== g.name), ...next].sort(byGroup(groups)))}
                onDone={(next) => void saveOrder(next.map((i) => i.id))}
                className="divide-y-2 divide-line/10 border-y-2 border-line/10"
              >
                {(it, grip) => (
                  <div className={cn("flex items-center gap-2 py-2", !grip && "pl-2")}>
                    {grip}
                    {it.emoji !== undefined && (
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-line bg-pink-faint text-lg" aria-hidden>
                        <EmojiImg emoji={it.emoji || "📚"} className="h-6 w-6 text-lg" />
                      </span>
                    )}
                    <Link href={it.href} className="group min-w-0 flex-1 py-1">
                      <p className="truncate font-bold group-hover:text-pink">{it.title}</p>
                      <p className="flex flex-wrap items-center gap-x-3 text-xs font-semibold text-muted">
                        <span>{LEVEL_VI[it.level] ?? it.level}</span>
                        {it.meta?.map((m) => (
                          <span key={m}>{m}</span>
                        ))}
                        {!it.is_public && <span className="font-extrabold text-ink-soft">Bản nháp</span>}
                      </p>
                    </Link>
                    <Toggle checked={it.is_public} onChange={(on) => void togglePublic(it, on)} label="" ariaLabel={`Hiện “${it.title}” cho học viên`} />
                    <Link href={it.href} aria-label={`Sửa “${it.title}”`} className="grid h-10 w-8 shrink-0 place-items-center text-muted hover:text-pink">
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                )}
              </SortableList>
            </section>
          ))
      )}
    </div>
  );
}

/** Keeps groups in the order they first appeared while one group's items are being dragged. */
const byGroup = (groups: string[]) => (a: ListItem, b: ListItem) => groups.indexOf(a.group ?? "") - groups.indexOf(b.group ?? "");
