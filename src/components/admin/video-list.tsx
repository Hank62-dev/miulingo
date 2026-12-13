"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Plus, MonitorPlay } from "lucide-react";
import { setVideoPublic } from "@/app/actions/admin";
import { AdminHeader, EmptyState, Input, LEVEL_VI, Toggle, useAdminAction } from "@/components/admin/ui";

type V = { id: string; slug: string | null; title: string; level: string | null; category: string | null; source: string; cover_emoji: string | null; youtube_id: string | null; is_public: boolean; lines: number };

export function VideoList({ videos }: { videos: V[] }) {
  const [q, setQ] = useState("");
  const { exec } = useAdminAction();
  const shown = videos.filter((v) => !q || v.title.toLowerCase().includes(q.toLowerCase()) || (v.category ?? "").toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-6">
      <AdminHeader title="Nghe & Hội thoại" description="Hội thoại đọc bằng giọng máy và video YouTube có phụ đề song ngữ, hiện ở tab Xem & Nghe.">
        <Link href="/admin/videos/new" className="key-3d inline-flex h-11 items-center gap-1.5 rounded-xl bg-pink px-4 font-display font-extrabold text-white [--key-depth:3px]">
          <Plus className="h-4 w-4" /> Thêm bài nghe
        </Link>
      </AdminHeader>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên hoặc chủ đề..." aria-label="Tìm bài nghe" />
      {shown.length === 0 ? (
        <EmptyState title={videos.length ? "Không có bài nào khớp" : "Chưa có bài nghe nào"}>Thêm hội thoại hoặc video YouTube đầu tiên.</EmptyState>
      ) : (
        <ul className="divide-y-2 divide-line/10 border-y-2 border-line/10">
          {shown.map((v) => (
            <li key={v.id} className="flex items-center gap-3 py-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-line bg-pink-faint text-lg">
                {v.source === "youtube" ? <MonitorPlay className="h-5 w-5 text-[#e5484d]" /> : v.cover_emoji || "💬"}
              </span>
              <Link href={`/admin/videos/${v.id}`} className="group min-w-0 flex-1">
                <p className="truncate font-bold group-hover:text-pink">{v.title}</p>
                <p className="flex flex-wrap gap-x-3 text-xs font-semibold text-muted">
                  <span>{v.source === "youtube" ? "YouTube" : "Hội thoại"}</span>
                  <span>{v.category}</span>
                  <span>{LEVEL_VI[v.level ?? ""] ?? v.level}</span>
                  <span>{v.lines} câu</span>
                </p>
              </Link>
              <Toggle checked={v.is_public} onChange={(on) => exec(() => setVideoPublic(v.id, on), on ? "Đã hiện cho học viên" : "Đã ẩn")} label="" ariaLabel={`Hiện "${v.title}" cho học viên`} />
              <ChevronRight className="h-4 w-4 text-muted" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
