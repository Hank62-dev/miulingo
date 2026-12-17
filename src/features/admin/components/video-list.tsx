"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, MonitorPlay, Plus, Search } from "lucide-react";
import { setVideoPublic } from "@/features/admin/actions";
import { AdminHeader, EmptyState, Input, LEVEL_VI, Select, Toggle, useToast } from "./ui";
import { EmojiImg } from "./emoji-picker";
import { cn } from "@/shared/lib/utils";

type V = { id: string; slug: string | null; title: string; level: string | null; category: string | null; source: string; cover_emoji: string | null; youtube_id: string | null; is_public: boolean; lines: number };

const fold = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
const KINDS = [
  { id: "all", label: "Tất cả" },
  { id: "story", label: "Hội thoại" },
  { id: "youtube", label: "YouTube" },
] as const;

export function VideoList({ videos: initial }: { videos: V[] }) {
  const toast = useToast();
  const [videos, setVideos] = useState(initial);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("all");
  const [status, setStatus] = useState<"all" | "public" | "draft">("all");
  const isYt = (v: V) => v.source === "youtube";
  const shown = videos.filter(
    (v) =>
      (kind === "all" || (kind === "youtube") === isYt(v)) &&
      (status === "all" || v.is_public === (status === "public")) &&
      (!q.trim() || fold(`${v.title} ${v.category ?? ""}`).includes(fold(q.trim()))),
  );

  const toggle = async (v: V, on: boolean) => {
    setVideos((all) => all.map((x) => (x.id === v.id ? { ...x, is_public: on } : x)));
    const r = await setVideoPublic(v.id, on);
    if (!r.ok) {
      setVideos((all) => all.map((x) => (x.id === v.id ? { ...x, is_public: !on } : x)));
      return toast(false, r.error);
    }
    toast(true, on ? `Học viên đã thấy “${v.title}”` : `Đã ẩn “${v.title}”`);
  };

  return (
    <div className="space-y-6">
      <AdminHeader title="Nghe & Hội thoại" description="Hội thoại đọc bằng giọng máy và video YouTube có phụ đề song ngữ, hiện ở tab Xem & Nghe. Mới nhất ở trên.">
        <Link href="/admin/videos/new" className="key-3d inline-flex h-11 items-center gap-1.5 rounded-xl bg-pink px-4 font-display font-extrabold text-white [--key-depth:3px]">
          <Plus className="h-4 w-4" /> Thêm bài nghe
        </Link>
      </AdminHeader>

      {videos.length === 0 ? (
        <EmptyState title="Chưa có bài nghe nào">Thêm hội thoại (AI viết giúp được) hoặc video YouTube đầu tiên.</EmptyState>
      ) : (
        <>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên hoặc chủ đề..." className="pl-9" aria-label="Tìm bài nghe" />
            </div>
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value as typeof status)}
              options={[
                { value: "all", label: "Hiện và nháp" },
                { value: "public", label: "Học viên thấy" },
                { value: "draft", label: `Bản nháp (${videos.filter((v) => !v.is_public).length})` },
              ]}
              className="sm:w-44"
              aria-label="Lọc trạng thái"
            />
          </div>
          <div className="flex gap-1.5" role="group" aria-label="Lọc theo loại">
            {KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setKind(k.id)}
                aria-pressed={kind === k.id}
                className={cn("h-9 rounded-full border-2 px-3.5 text-sm font-extrabold", kind === k.id ? "border-line bg-ink text-surface-solid" : "border-line/20 text-ink-soft hover:text-ink")}
              >
                {k.label}{" "}
                <span className="tabular opacity-60">{k.id === "all" ? videos.length : videos.filter((v) => (k.id === "youtube") === isYt(v)).length}</span>
              </button>
            ))}
          </div>

          {shown.length === 0 ? (
            <EmptyState title="Không có bài nào khớp">Thử bỏ bớt bộ lọc.</EmptyState>
          ) : (
            <ul className="divide-y-2 divide-line/10 border-y-2 border-line/10">
              {shown.map((v) => (
                <li key={v.id} className="flex items-center gap-3 py-2">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-line bg-pink-faint text-lg" aria-hidden>
                    {isYt(v) ? <MonitorPlay className="h-5 w-5 text-[#e5484d]" /> : <EmojiImg emoji={v.cover_emoji || "💬"} className="h-6 w-6 text-lg" />}
                  </span>
                  <Link href={`/admin/videos/${v.id}`} className="group min-w-0 flex-1 py-1">
                    <p className="truncate font-bold group-hover:text-pink">{v.title}</p>
                    <p className="flex flex-wrap gap-x-3 text-xs font-semibold text-muted">
                      <span>{isYt(v) ? "YouTube" : "Hội thoại"}</span>
                      {v.category && <span>{v.category}</span>}
                      <span>{LEVEL_VI[v.level ?? ""] ?? v.level}</span>
                      <span>{v.lines} câu</span>
                      {!v.is_public && <span className="font-extrabold text-ink-soft">Bản nháp</span>}
                    </p>
                  </Link>
                  <Toggle checked={v.is_public} onChange={(on) => void toggle(v, on)} label="" ariaLabel={`Hiện “${v.title}” cho học viên`} />
                  <Link href={`/admin/videos/${v.id}`} aria-label={`Sửa “${v.title}”`} className="grid h-10 w-8 shrink-0 place-items-center text-muted hover:text-pink">
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
