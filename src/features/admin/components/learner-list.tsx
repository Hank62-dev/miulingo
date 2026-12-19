"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { daysAgo } from "@/features/admin/lib/learners";
import type { Database } from "@/shared/supabase/database.types";
import { EmptyState, Input, Select } from "./ui";

export type LearnerRow = Database["public"]["Functions"]["admin_learners"]["Returns"][number];

const SORTS = {
  recent: { label: "Mới học gần đây", by: (a: LearnerRow, b: LearnerRow) => (b.last_active ?? "").localeCompare(a.last_active ?? "") },
  week: { label: "XP tuần này", by: (a: LearnerRow, b: LearnerRow) => b.week_xp - a.week_xp },
  words: { label: "Nhiều từ nhất", by: (a: LearnerRow, b: LearnerRow) => b.words - a.words },
  joined: { label: "Mới tham gia", by: (a: LearnerRow, b: LearnerRow) => b.created_at.localeCompare(a.created_at) },
};
type Sort = keyof typeof SORTS;

export function Initial({ name, className = "h-11 w-11 text-lg" }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full bg-pink-faint font-display font-extrabold text-pink-text dark:bg-pink/15 ${className}`}>
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

export function LearnerList({ rows, now }: { rows: LearnerRow[]; now: number }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const find = q.trim().toLowerCase();
  const shown = rows.filter((r) => !find || `${r.display_name ?? ""} ${r.email ?? ""}`.toLowerCase().includes(find)).sort(SORTS[sort].by);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên hoặc email" aria-label="Tìm học viên" className="pl-9" />
        </div>
        <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} options={Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label }))} className="sm:w-52" aria-label="Sắp xếp" />
      </div>
      {shown.length === 0 ? (
        <EmptyState title="Không tìm thấy ai">Thử tìm bằng tên hoặc email khác.</EmptyState>
      ) : (
        <ul className="divide-y-2 divide-line/10 border-y-2 border-line/10">
          {shown.map((r) => (
            <li key={r.user_id}>
              <Link href={`/admin/learners/${r.user_id}`} className="group flex items-center gap-3 py-3 sm:gap-4">
                <Initial name={r.display_name ?? r.email ?? ""} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display font-extrabold group-hover:text-pink">
                    {r.display_name ?? "Chưa đặt tên"}
                    {r.is_staff && <span className="ml-2 text-xs font-bold text-muted">Quản trị</span>}
                  </span>
                  <span className="block truncate text-sm font-semibold text-ink-soft">{r.email}</span>
                  <span className="block text-xs font-semibold text-muted sm:hidden">
                    {daysAgo(r.last_active, now)}, {r.words} từ
                  </span>
                </span>
                <Fact label="Học lần cuối" value={daysAgo(r.last_active, now)} wide />
                <Fact label="XP tuần này" value={r.week_xp.toLocaleString("vi-VN")} />
                <Fact label="Từ đã học" value={`${r.words}`} />
                <Fact label="Lộ trình" value={r.has_plan ? "Có" : "Chưa"} />
                <ChevronRight className="h-4 w-4 shrink-0 text-muted group-hover:text-pink" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Fact({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <span className={`hidden shrink-0 sm:block ${wide ? "w-32" : "w-20 max-lg:nth-[n+6]:hidden"}`}>
      <span className="block text-xs font-semibold text-muted">{label}</span>
      <span className="tabular block text-sm font-extrabold">{value}</span>
    </span>
  );
}
