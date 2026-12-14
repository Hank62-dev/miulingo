"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, Trash2 } from "lucide-react";
import { removeFromNotebook } from "@/features/vocab/actions";
import { SpeakButton } from "@/shared/components/speak-button";
import { Mascot } from "@/features/mascot/components/mascot";
import { buttonClass } from "@/shared/ui/button";
import { POS_VI } from "@/features/vocab/lib/vocab";
import { useConfirm } from "@/shared/ui/confirm-dialog";

type Word = {
  id: string;
  word: string;
  phonetic: string | null;
  meaning_vi: string | null;
  part_of_speech: string | null;
  context_sentence: string | null;
  source: string | null;
};

export function NotebookList({ initial }: { initial: Word[] }) {
  const [words, setWords] = useState(initial);
  const [q, setQ] = useState("");
  const [, startTransition] = useTransition();
  const confirm = useConfirm();
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? words.filter((w) => w.word.includes(s) || w.meaning_vi?.toLowerCase().includes(s)) : words;
  }, [words, q]);

  if (words.length === 0) {
    return (
      <div className="card flex flex-col items-center p-10 text-center">
        <Mascot mood="thinking" size={130} />
        <h2 className="mt-3 font-display text-2xl font-extrabold">Sổ tay còn trống</h2>
        <p className="mt-1 max-w-sm text-ink-soft">Khi xem video, chạm vào một từ trên phụ đề rồi bấm “Lưu vào sổ tay” để thêm vào đây.</p>
        <Link href="/watch" className={buttonClass("primary", "md", "mt-5")}>
          Đi xem video
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <label className="relative block max-w-sm">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm từ hoặc nghĩa…"
          className="h-12 w-full rounded-2xl border-2 border-line bg-surface pl-11 pr-4 outline-none focus:shadow-brut-pink"
          aria-label="Tìm trong sổ tay"
        />
      </label>
      <p className="text-sm font-semibold text-ink-soft">{filtered.length} từ</p>
      <ul className="grid gap-3 md:grid-cols-2">
        <AnimatePresence initial={false}>
          {filtered.map((w) => (
            <motion.li
              key={w.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="card-flat flex gap-3 p-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-display text-lg font-extrabold">{w.word}</span>
                  {w.phonetic && <span className="text-sm text-muted">{w.phonetic}</span>}
                  {w.part_of_speech && <span className="text-xs italic text-ink-soft">{POS_VI[w.part_of_speech] ?? w.part_of_speech}</span>}
                </div>
                {w.meaning_vi && <p className="font-semibold text-pink">{w.meaning_vi}</p>}
                {w.context_sentence && <p className="mt-1 text-sm text-ink-soft">“{w.context_sentence}”</p>}
                {w.source && <p className="mt-1 text-xs font-semibold text-muted">Nguồn: {w.source}</p>}
              </div>
              <div className="flex flex-col gap-2">
                <SpeakButton text={w.word} size="sm" />
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await confirm({ title: `Xoá “${w.word}” khỏi sổ tay?`, description: "Bạn có thể lưu lại từ này khi gặp nó trong video hoặc lúc nói chuyện với Miu.", confirmLabel: "Xoá", tone: "danger" });
                    if (!ok) return;
                    setWords((all) => all.filter((x) => x.id !== w.id));
                    startTransition(() => void removeFromNotebook(w.id));
                  }}
                  className="grid h-8 w-8 place-items-center rounded-xl border-2 border-line bg-surface text-ink-soft hover:bg-danger-soft hover:text-danger"
                  aria-label={`Xoá ${w.word} khỏi sổ tay`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
