"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Languages, Lightbulb, Loader2, Mic, Volume2 } from "lucide-react";
import { Mascot } from "@/features/mascot/components/mascot";
import type { MascotConfig, MascotMood } from "@/features/mascot/lib/mascot-data";
import type { ChatTurn, TurnFeedback } from "@/features/speak/lib/scenarios";
import { speak } from "@/shared/lib/speech";
import { cn } from "@/shared/lib/utils";

/** What Miu is saying right now: the text and, when the voice reports it, the word it has reached. */
export type Speaking = { text: string; char: number; start: number; boundary: boolean };

/**
 * The video-call view of a speaking session: Miu faces you in a scene, reacts to whose turn it is,
 * and Miu's line runs as a subtitle under it, lighting up word by word as it is spoken.
 */
export function CallStage({
  mascot,
  mood,
  thinking,
  recording,
  level,
  lastAi,
  lineKey,
  waiting,
  onTranslate,
  lastUser,
  speaking,
  onReplay,
}: {
  mascot?: MascotConfig;
  mood: MascotMood;
  thinking: boolean;
  recording: boolean;
  /** Mic loudness 0..1 while recording. */
  level: number;
  lastAi: ChatTurn | null;
  /** Identifies Miu's line while its text is still growing. */
  lineKey: number;
  /** The call has not started: a shorter stage. */
  waiting?: boolean;
  /** Fetches the Vietnamese for Miu's line when it came without. */
  onTranslate: () => Promise<void>;
  lastUser: ChatTurn | null;
  speaking: Speaking | null;
  onReplay: (text: string) => void;
}) {
  return (
    // Open layout: no frame, Miu stands right on the page with a soft glow behind it.
    <section aria-label="Cuộc gọi với Miu" className={cn("relative mt-2 flex flex-col", !waiting && "min-h-[max(380px,calc(100dvh-380px))]")}>
      <span
        className="pointer-events-none absolute left-1/2 top-[38%] h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,var(--pink-soft)_0%,transparent_68%)] opacity-90"
        aria-hidden
      />

      {/* Miu, with rings that ripple out while it talks and a glow that follows your voice */}
      <div className="relative flex flex-1 items-end justify-center pt-12">
        <div className="relative grid place-items-center">
          <AnimatePresence>
            {mood === "talking" &&
              [0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  aria-hidden
                  className="absolute h-52 w-52 rounded-full border-2 border-pink/40"
                  initial={{ scale: 0.7, opacity: 0.7 }}
                  animate={{ scale: 1.5, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.6, ease: "easeOut" }}
                />
              ))}
          </AnimatePresence>
          {recording && (
            <motion.span
              aria-hidden
              className="absolute h-56 w-56 rounded-full bg-pink/20 blur-md"
              animate={{ scale: 0.9 + level * 0.5, opacity: 0.5 + level * 0.5 }}
              transition={{ duration: 0.08 }}
            />
          )}
          <Mascot
            mood={mood}
            config={mascot}
            size={240}
            message={thinking ? "…" : null}
            bubbleSide="top"
            className="relative max-sm:!h-[209px] max-sm:!w-[190px]"
          />
        </div>
      </div>

      {/* Subtitles, like a film: Miu's line, and yours just above it */}
      <div className="relative space-y-2 px-4 pb-5 pt-2 text-center sm:px-8">
        {lastUser && <YourLine turn={lastUser} thinking={thinking} />}
        {lastAi && <Subtitle key={lineKey} turn={lastAi} onTranslate={onTranslate} speaking={speaking?.text === lastAi.en ? speaking : null} onReplay={onReplay} />}
      </div>
    </section>
  );
}

/** The "Dịch" toggle: shows the Vietnamese, fetching it first if the line came without. */
export function useTranslation(vi: string | undefined, fetchVi: () => Promise<void>) {
  const [showVi, setShowVi] = useState(false);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setShowVi((v) => !v);
    if (showVi || vi) return;
    setBusy(true);
    await fetchVi();
    setBusy(false);
  }
  return { showVi: showVi && Boolean(vi), busy, toggle: () => void toggle() };
}

function Subtitle({
  turn,
  speaking,
  onReplay,
  onTranslate,
}: {
  turn: ChatTurn;
  speaking: Speaking | null;
  onReplay: (text: string) => void;
  onTranslate: () => Promise<void>;
}) {
  const { showVi, busy, toggle } = useTranslation(turn.vi, onTranslate);
  const reached = useReachedChar(speaking);
  // Split into words and the spaces between them, remembering where each word starts.
  const parts: { text: string; at: number }[] = [];
  let at = 0;
  for (const p of turn.en.split(/(\s+)/)) {
    parts.push({ text: p, at });
    at += p.length;
  }
  return (
    <div>
      <p className="mx-auto max-w-xl font-display text-xl font-extrabold leading-snug sm:text-2xl" aria-live="polite">
        {parts.map((p, i) =>
          /^\s+$/.test(p.text) ? (
            p.text
          ) : (
            <span key={i} className={cn("transition-colors duration-150", speaking && p.at > reached ? "text-ink/35" : "text-ink")}>
              {p.text}
            </span>
          ),
        )}
      </p>
      {showVi && turn.vi && <p className="mx-auto mt-1 max-w-xl text-sm font-semibold text-ink-soft">{turn.vi}</p>}
      <div className="mt-2 flex justify-center gap-2">
        <button
          type="button"
          onClick={() => onReplay(turn.en)}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface/80 px-3 text-sm font-bold text-ink-soft ring-1 ring-line hover:text-ink"
        >
          <Volume2 className="h-4 w-4" /> Nghe lại
        </button>
          <button
            type="button"
            onClick={toggle}
            disabled={busy}
            aria-pressed={showVi}
            className={cn("inline-flex h-9 items-center gap-1.5 rounded-full bg-surface/80 px-3 text-sm font-bold ring-1 ring-line", showVi ? "text-pink" : "text-ink-soft hover:text-ink")}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />} Dịch
          </button>
      </div>
    </div>
  );
}

/**
 * The character Miu's voice has reached. Voices that report word boundaries are followed exactly;
 * for the others it is estimated from the time since the line started.
 */
function useReachedChar(speaking: Speaking | null) {
  // The estimate is advanced by a timer (reading the clock during render would be impure).
  const [estimate, setEstimate] = useState(0);
  useEffect(() => {
    if (!speaking || speaking.boundary) return;
    const id = setInterval(() => setEstimate(((performance.now() - speaking.start) / 1000) * 13), 120);
    return () => clearInterval(id);
  }, [speaking]);
  if (!speaking) return Infinity;
  if (speaking.boundary) return speaking.char;
  return estimate;
}

/** Your last line, small above Miu's, with its marks folded into one tap. */
function YourLine({ turn, thinking }: { turn: ChatTurn; thinking: boolean }) {
  const [open, setOpen] = useState(false);
  const f = turn.feedback;
  return (
    <div className="mx-auto max-w-xl">
      <p className="inline-flex max-w-full items-center gap-2 rounded-2xl bg-pink/90 px-3 py-1.5 text-sm font-semibold text-white">
        {thinking && !turn.en ? (
          <>
            <Mic className="h-4 w-4 shrink-0" /> Miu đang nghe bạn…
          </>
        ) : (
          <span className="line-clamp-2 text-left">Bạn: {turn.en}</span>
        )}
      </p>
      {turn.checking && (
        <p className="mt-1 flex items-center justify-center gap-1.5 text-xs font-bold text-muted">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang chấm điểm…
        </p>
      )}
      {f && (
        <div className="mt-1">
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink-soft">
            <span className={cn("tabular rounded-full px-2 py-0.5 text-white", f.score >= 85 ? "bg-success" : f.score >= 65 ? "bg-gold text-obsidian" : "bg-danger")}>{f.score}</span>
            {f.corrections.length === 0 ? "Chuẩn rồi!" : `Miu có ${f.corrections.length} góp ý`}
            {(f.corrections.length > 0 || f.better || f.tip_vi) && <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />}
          </button>
          {open && (
            <div className="mx-auto mt-2 max-w-md rounded-2xl bg-surface/90 p-3 text-left text-sm ring-1 ring-line">
              <FeedbackBody f={f} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** The marks for one of your lines: corrections, a more natural way to say it, and a tip. */
export function FeedbackBody({ f, align = "left" }: { f: TurnFeedback; align?: "left" | "right" }) {
  const right = align === "right";
  return (
    <div className={cn("space-y-2", right && "text-right")}>
      {f.corrections.map((c, i) => (
        <p key={i}>
          <span className="text-danger line-through">{c.wrong}</span> → <span className="font-bold text-success">{c.right}</span>
          <span className="block text-ink-soft">{c.explain_vi}</span>
        </p>
      ))}
      {f.better && (
        <p className={cn("flex items-start gap-2", right && "justify-end")}>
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
        <p className={cn("flex gap-1.5 text-ink-soft", right && "justify-end")}>
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden /> {f.tip_vi}
        </p>
      )}
    </div>
  );
}

/** Call time, counting up from when the call began. */
export function CallTimer({ start }: { start: number | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (start === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [start]);
  if (start === null) return null;
  const s = Math.max(0, Math.floor((now - start) / 1000));
  return (
    <span className="tabular inline-flex h-7 items-center gap-1.5 rounded-full bg-danger-soft px-2.5 text-xs font-extrabold text-danger">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-danger" aria-hidden />
      {String(Math.floor(s / 60)).padStart(2, "0")}:{String(s % 60).padStart(2, "0")}
    </span>
  );
}
