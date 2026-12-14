"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { BookmarkCheck, BookmarkPlus, Loader2, X } from "lucide-react";
import type { DictionaryEntry } from "@/features/watch/dictionary-api";
import { saveToNotebook } from "@/features/vocab/actions";
import { SpeakButton } from "@/shared/components/speak-button";
import { tokenize } from "@/features/watch/lib/subtitles";
import { sfx } from "@/shared/lib/sfx";
import { cn } from "@/shared/lib/utils";

export type LookupTarget = { word: string; context: string; x: number; y: number; above: boolean };

const CARD_W = 320;

/** Turns a click on a word into a lookup position next to it, kept inside the viewport. */
export function lookupFromEvent(e: React.MouseEvent<HTMLElement>, word: string, context: string): LookupTarget {
  const r = e.currentTarget.getBoundingClientRect();
  const x = Math.min(Math.max(12, r.left + r.width / 2 - CARD_W / 2), window.innerWidth - CARD_W - 12);
  const above = r.bottom + 280 > window.innerHeight;
  return { word, context, x, y: above ? window.innerHeight - r.top + 8 : r.bottom + 8, above };
}

/** A sentence whose words can be clicked to look them up. */
export function ClickableSentence({
  text,
  onWord,
  active,
  className,
}: {
  text: string;
  onWord: (e: React.MouseEvent<HTMLElement>, word: string) => void;
  active?: string | null;
  className?: string;
}) {
  return (
    <span className={className}>
      {tokenize(text).map((t, i) =>
        t.word ? (
          <button
            key={i}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onWord(e, t.text);
            }}
            className={cn(
              "rounded-md px-[1px] decoration-pink decoration-2 underline-offset-4 transition-colors hover:bg-pink-soft hover:underline focus-visible:bg-pink-soft",
              active?.toLowerCase() === t.text.toLowerCase() && "bg-pink text-white hover:bg-pink",
            )}
          >
            {t.text}
          </button>
        ) : (
          <span key={i}>{t.text}</span>
        ),
      )}
    </span>
  );
}

async function fetchEntry(word: string, context: string): Promise<DictionaryEntry> {
  const q = new URLSearchParams({ word, context: context.slice(0, 300) });
  const r = await fetch(`/api/dictionary?${q}`);
  if (!r.ok) throw new Error("lookup failed");
  return r.json();
}

export function WordLookup({ target, source, onClose }: { target: LookupTarget | null; source: string; onClose: () => void }) {
  return (
    <AnimatePresence>
      {target && <LookupCard key={`${target.word}-${target.x}-${target.y}`} target={target} source={source} onClose={onClose} />}
    </AnimatePresence>
  );
}

function LookupCard({ target, source, onClose }: { target: LookupTarget; source: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const { data, isPending, isError } = useQuery({
    queryKey: ["dictionary", target.word.toLowerCase(), target.context],
    queryFn: () => fetchEntry(target.word, target.context),
    staleTime: Infinity,
    retry: 1,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener("keydown", onKey);
    // Defer so the click that opened the card doesn't close it.
    const t = setTimeout(() => window.addEventListener("pointerdown", onDown), 0);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [onClose]);

  async function save() {
    if (!data) return;
    setSaved("saving");
    const r = await saveToNotebook({
      word: data.word,
      phonetic: data.phonetic,
      meaning_vi: data.meaningVi,
      part_of_speech: data.partOfSpeech,
      context_sentence: target.context,
      source,
    });
    if (r.ok) sfx.coin();
    setSaved(r.ok ? "saved" : "error");
  }

  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-label={`Nghĩa của từ ${target.word}`}
      initial={{ opacity: 0, y: target.above ? 8 : -8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      style={{ left: target.x, width: CARD_W, ...(target.above ? { bottom: target.y } : { top: target.y }) }}
      className="card fixed z-50 p-4"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-display text-2xl font-extrabold leading-tight">{data?.word ?? target.word.toLowerCase()}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-muted">
            {data?.phonetic && <span className="font-mono">{data.phonetic}</span>}
            {data?.partOfSpeech && <span className="chip bg-pink-faint py-0 text-xs">{data.partOfSpeech}</span>}
          </p>
        </div>
        <SpeakButton text={data?.word ?? target.word} audioUrl={data?.audioUrl} size="sm" />
        <button
          type="button"
          onClick={onClose}
          className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"
          aria-label="Đóng"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 min-h-12 space-y-2 text-sm">
        {isPending ? (
          <p className="flex items-center gap-2 text-muted">
            <Loader2 className="h-4 w-4 animate-spin" /> Đang tra từ…
          </p>
        ) : isError ? (
          <p className="text-danger">Không tra được từ này, thử lại sau nhé.</p>
        ) : (
          <>
            <p className="text-base font-bold text-ink">{data.meaningVi ?? "Chưa có nghĩa tiếng Việt"}</p>
            {data.definitionEn && <p className="text-ink-soft">{data.definitionEn}</p>}
            {data.example && <p className="border-l-2 border-pink pl-2 italic text-ink-soft">“{data.example}”</p>}
          </>
        )}
      </div>

      <button
        type="button"
        onClick={save}
        disabled={!data || saved === "saving" || saved === "saved"}
        className={cn(
          "mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl border-2 border-line text-sm font-extrabold shadow-brut-sm transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-default",
          saved === "saved" ? "bg-success text-white" : "bg-pink text-white disabled:opacity-60",
        )}
      >
        {saved === "saved" ? <BookmarkCheck className="h-4 w-4" /> : <BookmarkPlus className="h-4 w-4" />}
        {saved === "saved" ? "Đã lưu vào sổ tay" : saved === "error" ? "Lỗi, bấm để thử lại" : "Lưu vào sổ tay"}
      </button>
    </motion.div>
  );
}
