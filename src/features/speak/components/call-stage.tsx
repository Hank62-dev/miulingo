"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Languages, Lightbulb, Loader2, Mic, Volume2 } from "lucide-react";
import { Mascot } from "@/features/mascot/components/mascot";
import type { MascotConfig, MascotMood } from "@/features/mascot/lib/mascot-data";
import type { ChatTurn, TurnFeedback } from "@/features/speak/lib/scenarios";
import { ScenarioIcon } from "@/shared/ui/icons";
import { speak } from "@/shared/lib/speech";
import { cn } from "@/shared/lib/utils";

/** What Miu is saying right now: the text and, when the voice reports it, the word it has reached. */
export type Speaking = { text: string; char: number; start: number; boundary: boolean };

// A scene per scenario, picked from its id: a soft backdrop that says "somewhere else" without a photo.
const SCENES = [
  "from-[#ffe3ee] via-[#fff4e6] to-[#e8f0ff] dark:from-[#3a1a2c] dark:via-[#2a2018] dark:to-[#18223a]",
  "from-[#e2f5ec] via-[#f4fbe8] to-[#fff1e0] dark:from-[#13302a] dark:via-[#1d2a16] dark:to-[#33240f]",
  "from-[#e8e6ff] via-[#f6ecff] to-[#ffe6f1] dark:from-[#221f44] dark:via-[#2c1d3c] dark:to-[#3b1a2c]",
  "from-[#fff3d6] via-[#ffe9e4] to-[#ffe0ec] dark:from-[#3a2c10] dark:via-[#3a1f1a] dark:to-[#3a1628]",
  "from-[#dff1ff] via-[#eaf6ff] to-[#f1e8ff] dark:from-[#142a3e] dark:via-[#16263a] dark:to-[#271d3e]",
];
const sceneFor = (id: string) => SCENES[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % SCENES.length];

/**
 * The video-call view of a speaking session: Miu faces you in a scene, reacts to whose turn it is,
 * and Miu's line runs as a subtitle under it, lighting up word by word as it is spoken.
 */
export function CallStage({
  scenarioId,
  mascot,
  mood,
  thinking,
  recording,
  level,
  lastAi,
  lastUser,
  speaking,
  onReplay,
}: {
  scenarioId: string;
  mascot?: MascotConfig;
  mood: MascotMood;
  thinking: boolean;
  recording: boolean;
  /** Mic loudness 0..1 while recording. */
  level: number;
  lastAi: ChatTurn | null;
  lastUser: ChatTurn | null;
  speaking: Speaking | null;
  onReplay: (text: string) => void;
}) {
  return (
    <section
      aria-label="Cuộc gọi với Miu"
      className={cn("relative mt-3 flex min-h-[max(380px,calc(100dvh-380px))] flex-col overflow-hidden rounded-[2rem] border-2 border-line bg-gradient-to-br", sceneFor(scenarioId))}
    >
      {/* Scenery: the scenario's icon, large and faint, plus a floor line for Miu to stand on */}
      <ScenarioIcon id={scenarioId} className="pointer-events-none absolute -right-6 -top-6 h-44 w-44 rotate-12 text-ink/[0.06]" aria-hidden />
      <ScenarioIcon id={scenarioId} className="pointer-events-none absolute -left-8 bottom-24 h-32 w-32 -rotate-12 text-ink/[0.05]" aria-hidden />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-white/55 to-transparent dark:from-black/25" aria-hidden />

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
        {lastAi && <Subtitle key={lastAi.en} turn={lastAi} speaking={speaking?.text === lastAi.en ? speaking : null} onReplay={onReplay} />}
      </div>
    </section>
  );
}

function Subtitle({ turn, speaking, onReplay }: { turn: ChatTurn; speaking: Speaking | null; onReplay: (text: string) => void }) {
  const [showVi, setShowVi] = useState(false);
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
        {turn.vi && (
          <button
            type="button"
            onClick={() => setShowVi((v) => !v)}
            aria-pressed={showVi}
            className={cn("inline-flex h-9 items-center gap-1.5 rounded-full bg-surface/80 px-3 text-sm font-bold ring-1 ring-line", showVi ? "text-pink" : "text-ink-soft hover:text-ink")}
          >
            <Languages className="h-4 w-4" /> Dịch
          </button>
        )}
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
