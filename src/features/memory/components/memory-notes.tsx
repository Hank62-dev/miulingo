"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { forgetAll, forgetNote, setMemoryEnabled, tellMiu } from "@/features/memory/actions";
import { MAX_NOTE_LENGTH, type Note } from "@/features/memory/lib/notes";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { useConfirm } from "@/shared/ui/confirm-dialog";

export function MemoryNotes({ initial }: { initial: { enabled: boolean; notes: Note[] } }) {
  const [memory, setMemory] = useState(initial);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const confirm = useConfirm();
  const { enabled, notes } = memory;

  const run = (act: () => ReturnType<typeof forgetAll>, then?: () => void) =>
    start(async () => {
      setError(null);
      try {
        const r = await act();
        if (!r.ok) return setError(r.error);
        setMemory({ enabled: r.enabled, notes: r.notes });
        then?.();
      } catch {
        setError("Chưa lưu được, bạn thử lại nhé.");
      }
    });

  async function clear() {
    const sure = await confirm({ title: "Xóa hết điều Miu nhớ?", description: "Miu sẽ quên mọi chuyện bạn kể. Điểm, từ vựng và lộ trình vẫn giữ.", confirmLabel: "Xóa hết", tone: "danger" });
    if (sure) run(forgetAll);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 rounded-3xl bg-surface-2 px-5 py-4">
        <div className="min-w-0 flex-1">
          <p id="memory-switch" className="font-extrabold">
            Cho Miu dùng những điều này khi nói chuyện
          </p>
          <p className="text-sm font-semibold text-ink-soft">
            {enabled ? "Đang bật. Miu nhớ chuyện bạn kể và biết bạn đang học gì." : "Đang tắt. Miu không dùng và không ghi nhớ thêm gì."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-labelledby="memory-switch"
          disabled={busy}
          onClick={() => run(() => setMemoryEnabled(!enabled))}
          className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors after:absolute after:-inset-2 after:content-['']", enabled ? "bg-pink" : "bg-muted/50")}
        >
          <span className={cn("absolute left-1 top-1 h-6 w-6 rounded-full bg-white transition-transform", enabled && "translate-x-6")} />
        </button>
      </div>

      <section>
        <div className="flex min-h-11 items-center justify-between gap-3">
          <h2 className="font-display text-xl font-extrabold">Chuyện bạn kể</h2>
          {notes.length > 0 && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void clear()}>
              Xóa hết
            </Button>
          )}
        </div>
        {notes.length === 0 ? (
          <p className="mt-1 font-semibold text-ink-soft">Chưa có gì. Bạn tám chuyện tự do với Miu, hoặc tự viết một điều ở dưới.</p>
        ) : (
          <ul className={cn("mt-1 divide-y-2 divide-line/10", !enabled && "opacity-60")}>
            {[...notes].reverse().map((n) => (
              <li key={n.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-bold">{n.text}</p>
                  <p className="text-xs font-semibold text-muted">
                    {n.by === "me" ? "Bạn viết" : "Miu ghi"} ngày {new Date(n.at).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => forgetNote(n.id))}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-ink/5 hover:text-danger disabled:opacity-50"
                  aria-label={`Xóa: ${n.text}`}
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) run(() => tellMiu(draft), () => setDraft(""));
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_NOTE_LENGTH}
            placeholder="Ví dụ: thích nấu ăn"
            aria-label="Điều bạn muốn Miu nhớ"
            className="h-12 min-w-0 flex-1 rounded-full bg-surface-2 px-5 font-semibold outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-pink"
          />
          <button type="submit" disabled={busy || !draft.trim()} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-pink text-white disabled:opacity-50" aria-label="Thêm">
            <Plus className="h-6 w-6" />
          </button>
        </form>
        {error && (
          <p role="alert" className="mt-2 text-sm font-bold text-danger">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
