"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Snail, Volume2 } from "lucide-react";
import { lineWords, type PracticeLine } from "@/features/review/lib/items";
import { Button } from "@/shared/ui/button";
import { sfx } from "@/shared/lib/sfx";
import { speak } from "@/shared/lib/speech";
import { cn, shuffle } from "@/shared/lib/utils";

const TILE =
  "min-h-11 rounded-xl border-2 border-line bg-surface px-3.5 font-display text-lg font-bold shadow-brut-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:pointer-events-none";

/** Hear a line and rebuild it from word tiles. Remount it (with a key) for each line. */
export function ListenCard({ line, extra, last, onDone }: { line: PracticeLine; extra: string[]; last: boolean; onDone: (ok: boolean) => void }) {
  const words = useMemo(() => lineWords(line.en), [line]);
  const [tiles] = useState(() => shuffle([...words, ...extra]).map((text, id) => ({ id, text })));
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);

  useEffect(() => void speak(line.en), [line]);

  function check() {
    // The same word can be on two tiles, so the words are compared, not the tiles.
    const ok = picked.map((id) => tiles[id].text.toLowerCase()).join(" ") === words.join(" ").toLowerCase();
    setChecked(ok);
    if (ok) sfx.correct();
    else sfx.wrong();
  }

  return (
    <div className="mx-auto max-w-xl">
      <p className="text-center font-display text-xl font-extrabold">Nghe rồi xếp lại câu</p>
      <div className="mt-5 flex items-end justify-center gap-3">
        <button
          type="button"
          onClick={() => void speak(line.en)}
          className="grid h-24 w-24 place-items-center rounded-full border-2 border-line bg-pink text-white shadow-brut active:scale-95"
          aria-label="Nghe lại"
        >
          <Volume2 className="h-10 w-10" />
        </button>
        <button
          type="button"
          onClick={() => void speak(line.en, { rate: 0.6 })}
          className="grid h-12 w-12 place-items-center rounded-full border-2 border-line bg-surface shadow-brut-sm active:scale-95"
          aria-label="Nghe chậm"
        >
          <Snail className="h-6 w-6" />
        </button>
      </div>

      <div className="mt-6 flex min-h-[6.5rem] flex-wrap content-start gap-2 border-b-2 border-line/15 pb-3" role="group" aria-label="Câu của bạn" lang="en">
        {picked.map((id) => (
          <motion.button layout key={id} type="button" className={TILE} disabled={checked !== null} onClick={() => setPicked((p) => p.filter((x) => x !== id))}>
            {tiles[id].text}
          </motion.button>
        ))}
      </div>
      {checked === null ? (
        <>
          <div className="mt-4 flex min-h-[6.5rem] flex-wrap content-start justify-center gap-2" role="group" aria-label="Các từ để chọn" lang="en">
            {tiles.map((t) => {
              const used = picked.includes(t.id);
              // A used tile keeps its place, so the others don't jump under the finger.
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={used}
                  className={cn(TILE, used && "opacity-20 shadow-none")}
                  onClick={() => {
                    sfx.pop();
                    setPicked((p) => [...p, t.id]);
                  }}
                >
                  {t.text}
                </button>
              );
            })}
          </div>
          <Button size="lg" className="mt-4 w-full" disabled={!picked.length} onClick={check}>
            Kiểm tra
          </Button>
        </>
      ) : (
        <div className="mt-4" aria-live="polite">
          <div className={cn("rounded-2xl p-4", checked ? "bg-success-soft" : "bg-danger-soft")}>
            <p className="font-display text-lg font-extrabold">{checked ? "Tai thính ghê!" : "Câu đúng là"}</p>
            <p className="mt-1 text-lg font-bold" lang="en">
              {line.en}
            </p>
            {line.vi && <p className="text-ink-soft">{line.vi}</p>}
            <p className="mt-1 text-xs font-semibold text-muted">Trong bài: {line.from}</p>
          </div>
          <Button size="lg" className="mt-4 w-full" autoFocus onClick={() => onDone(checked)}>
            {last ? "Xem kết quả" : "Tiếp theo"}
          </Button>
        </div>
      )}
    </div>
  );
}
