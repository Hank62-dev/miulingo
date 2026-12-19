"use client";

import { useState } from "react";
import { practiseMistake } from "@/features/speak/actions";
import { fixedSentence, isFixed, splitSaid, type Mistake } from "@/features/speak/lib/mistakes";
import { useUser } from "@/features/shell/components/store-hydrator";
import { SpeakButton } from "@/shared/components/speak-button";
import { Button } from "@/shared/ui/button";
import { personalize } from "@/shared/lib/call-name";
import { sfx } from "@/shared/lib/sfx";
import { cn } from "@/shared/lib/utils";

/** What the server made of a try. */
export type MistakeUpdate = Pick<Mistake, "practised" | "mastered" | "next_review_at">;

/** One sentence the learner once said wrong, to be put right. Remount it (with a key) for each mistake. */
export function MistakeCard({
  mistake: m,
  last,
  onSaved,
  onDone,
}: {
  mistake: Mistake;
  last: boolean;
  onSaved?: (update: MistakeUpdate) => void;
  onDone: (ok: boolean) => void;
}) {
  const user = useUser();
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState<boolean | null>(null);
  const parts = splitSaid(m);

  async function check() {
    if (checked !== null || !typed.trim()) return;
    const ok = isFixed(m, typed);
    setChecked(ok);
    if (ok) sfx.correct();
    else sfx.wrong();
    const r = await practiseMistake(m.id, ok);
    if (r.ok) onSaved?.({ practised: r.practised, mastered: r.mastered, next_review_at: r.next_review_at });
  }

  return (
    <div className="mx-auto max-w-xl">
      <p className="text-sm font-bold text-pink">Sửa phần gạch dưới cho đúng</p>
      <p className="mt-2 font-display text-2xl font-bold leading-snug">
        {parts ? (
          <>
            {parts.before}
            <span className="rounded bg-danger-soft px-1 underline decoration-danger decoration-wavy decoration-2 underline-offset-4">{parts.part}</span>
            {parts.after}
          </>
        ) : (
          <span className="rounded bg-danger-soft px-1 underline decoration-danger decoration-wavy decoration-2 underline-offset-4">{m.wrong}</span>
        )}
      </p>
      {m.scenario_title && <p className="mt-1 text-xs font-semibold text-muted">Trong tình huống: {m.scenario_title}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (checked === null) void check();
          else onDone(checked);
        }}
        className="mt-6"
      >
        {checked === null ? (
          <input
            autoFocus
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className="h-14 w-full rounded-2xl border-2 border-line bg-surface px-4 font-display text-xl font-bold outline-none focus:shadow-brut-pink"
            placeholder="Gõ cách nói đúng…"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            aria-label="Cách nói đúng"
          />
        ) : (
          <div className={cn("rounded-2xl p-4", checked ? "bg-success-soft" : "bg-danger-soft")} aria-live="polite">
            <p className="font-display text-lg font-extrabold">{checked ? personalize("Chuẩn rồi, {ten} ơi!", user?.displayName) : "Chưa đúng"}</p>
            {!checked && (
              <p className="mt-1">
                Bạn gõ: <span className="line-through">{typed}</span>
              </p>
            )}
            <div className="mt-2 flex items-center gap-2">
              <p className="flex-1 text-lg">
                Đúng là: <b>{m.right_text}</b>
              </p>
              <SpeakButton text={fixedSentence(m)} size="sm" />
            </div>
            {m.explain_vi && <p className="mt-1 text-sm text-ink-soft">{m.explain_vi}</p>}
          </div>
        )}
        <Button type="submit" size="lg" className="mt-4 w-full" disabled={checked === null && !typed.trim()}>
          {checked === null ? "Kiểm tra" : last ? "Xem kết quả" : "Câu tiếp theo"}
        </Button>
      </form>
    </div>
  );
}
