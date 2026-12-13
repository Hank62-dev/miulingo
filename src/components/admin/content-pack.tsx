"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Package } from "lucide-react";
import { importContentPack } from "@/app/actions/admin";
import { Btn, Toggle, useAdminAction, useToast } from "@/components/admin/ui";
import { useConfirm } from "@/components/ui/confirm-dialog";

/** Uploads a JSON content pack (decks, lessons, dialogues, scenarios); existing slugs are skipped. */
export function ContentPackImport() {
  const input = useRef<HTMLInputElement>(null);
  const [publish, setPublish] = useState(true);
  const { pending, exec } = useAdminAction();
  const toast = useToast();
  const confirm = useConfirm();
  const router = useRouter();

  async function onFile(file: File | undefined) {
    if (!file) return;
    let data: unknown;
    try {
      data = JSON.parse(await file.text());
    } catch {
      return toast(false, "File không phải JSON hợp lệ.");
    } finally {
      if (input.current) input.current.value = "";
    }
    const pack = data as Partial<Record<"decks" | "lessons" | "stories" | "scenarios", unknown[]>>;
    const n = (k: keyof typeof pack) => (Array.isArray(pack?.[k]) ? pack[k]!.length : 0);
    const ok = await confirm({
      title: "Nhập gói nội dung?",
      description: `${n("decks")} bộ từ, ${n("lessons")} bài giảng, ${n("stories")} hội thoại, ${n("scenarios")} tình huống${publish ? ", hiện ngay cho học viên" : ", ở chế độ ẩn"}. Mục đã có sẽ được giữ nguyên.`,
      confirmLabel: "Nhập",
    });
    if (!ok) return;
    exec(
      () => importContentPack(data, publish),
      (r) => (r ? `Đã thêm ${r.decks} bộ từ (${r.words} từ), ${r.lessons} bài giảng, ${r.stories} hội thoại, ${r.scenarios} tình huống. Bỏ qua ${r.skipped} mục đã có.` : "Đã nhập"),
      () => router.refresh(),
    );
  }

  return (
    <section className="mt-10 border-t-2 border-dashed border-line/20 pt-6">
      <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
        <Package className="h-5 w-5 text-pink" aria-hidden /> Nhập gói nội dung (JSON)
      </h2>
      <p className="mt-1 max-w-2xl text-sm font-semibold text-ink-soft">
        Nhập cùng lúc nhiều bộ từ, bài giảng, hội thoại và tình huống nói từ một file JSON, ví dụ <code>supabase/seed/content_pack.json</code>. Mục nào trùng mã đã có sẽ được giữ nguyên.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <input ref={input} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} aria-label="Chọn file gói nội dung" />
        <Btn tone="pink" busy={pending} onClick={() => input.current?.click()}>
          Chọn file JSON
        </Btn>
        <Toggle checked={publish} onChange={setPublish} label="Công khai ngay cho học viên" />
      </div>
    </section>
  );
}
