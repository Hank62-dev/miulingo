"use client";

import { useState } from "react";
import { ChevronDown, Lightbulb, Volume2 } from "lucide-react";
import type { TurnFeedback } from "@/features/speak/lib/scenarios";
import { speak } from "@/shared/lib/speech";
import { cn } from "@/shared/lib/utils";

export const scoreTone = (s: number) => (s >= 85 ? "bg-success text-white" : s >= 65 ? "bg-gold text-obsidian" : "bg-danger text-white");

/** Score and remarks for one line, folded into one tap. */
export function Feedback({ f, startOpen = false }: { f: TurnFeedback; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const more = f.corrections.length > 0 || Boolean(f.better) || Boolean(f.tip_vi);
  return (
    <div className="text-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={!more}
        aria-expanded={open}
        className="relative ml-auto flex items-center gap-1.5 text-xs font-extrabold text-ink-soft after:absolute after:-inset-2 after:content-['']"
      >
        <span className={cn("tabular rounded-full px-2 py-0.5", scoreTone(f.score))}>{f.score}</span>
        {f.corrections.length ? `${f.corrections.length} chỗ cần sửa` : "Chuẩn rồi!"}
        {more && <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />}
      </button>
      {open && (
        <div className="mt-2 space-y-2 rounded-2xl bg-surface-2 px-3.5 py-3">
          {f.corrections.map((c, i) => (
            <p key={i}>
              <span className="text-danger line-through">{c.wrong}</span> → <span className="font-bold text-success">{c.right}</span>
              <span className="block text-ink-soft">{c.explain_vi}</span>
            </p>
          ))}
          {f.better && (
            <p className="flex items-start gap-2">
              <button type="button" onClick={() => void speak(f.better)} className="mt-0.5 shrink-0 text-pink" aria-label="Nghe câu tự nhiên hơn">
                <Volume2 className="h-4 w-4" />
              </button>
              <span>
                <span className="font-bold">Tự nhiên hơn: </span>
                {f.better}
              </span>
            </p>
          )}
          {f.tip_vi && (
            <p className="flex gap-1.5 text-ink-soft">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden /> {f.tip_vi}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
