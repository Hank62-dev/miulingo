import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MemoryNotes } from "@/features/memory/components/memory-notes";
import { StudyFacts } from "@/features/memory/components/study-facts";
import { getMemory, getStudyFacts } from "@/features/memory/lib/learner-db";

export const metadata: Metadata = { title: "Miu nhớ gì về bạn" };

export default async function MemoryPage() {
  const [memory, facts] = await Promise.all([getMemory(), getStudyFacts()]);
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <Link href="/profile" className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Hồ sơ
      </Link>
      <header>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Miu nhớ gì về bạn</h1>
        <p className="mt-1 text-ink-soft">Nhờ những điều này, Miu nói chuyện với bạn như một người bạn quen biết bạn thật.</p>
      </header>
      {memory ? <MemoryNotes initial={memory} /> : <p className="font-bold text-danger">Chưa tải được. Bạn mở lại trang này nhé.</p>}
      {facts && <StudyFacts facts={facts} />}
      <p className="text-sm font-semibold text-ink-soft">
        Miu chỉ ghi nhớ khi bạn tám chuyện tự do, không ghi khi nhập vai. Lúc trò chuyện, những điều ở trang này được gửi tới Gemini của Google để Miu trả lời; app không gửi kèm tên hay email của
        bạn. Google có thể dùng nội dung đó để cải thiện sản phẩm của họ, nên đừng kể chuyện riêng tư bạn không muốn chia sẻ.
      </p>
    </div>
  );
}
