import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { hasGemini } from "@/shared/ai/gemini";
import { ImportForm } from "@/features/watch/components/import-form";

export const metadata: Metadata = { title: "Thêm video YouTube" };

export default function ImportPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex items-center gap-3">
        <Link
          href="/watch"
          className="grid h-10 w-10 place-items-center rounded-xl border-2 border-line bg-surface shadow-brut-sm"
          aria-label="Về thư viện"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="font-display text-3xl font-extrabold">Thêm video YouTube</h1>
          <p className="text-ink-soft">Video chỉ hiện với bạn. Phụ đề sẽ được đồng bộ theo từng câu.</p>
        </div>
      </header>
      <ImportForm canTranslate={hasGemini()} />
    </div>
  );
}
