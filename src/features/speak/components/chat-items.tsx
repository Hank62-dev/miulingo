"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ChevronRight, Languages, Loader2, Pause, Play, RotateCcw, Video, Volume2 } from "lucide-react";
import type { MascotConfig } from "@/features/mascot/lib/mascot-data";
import { clock, type CallItem, type MsgItem, type VoiceShape } from "@/features/speak/lib/thread";
import { cn } from "@/shared/lib/utils";
import { Feedback, scoreTone } from "./feedback";
import { MiuFace } from "./miu-face";

const IN = { initial: { opacity: 0, y: 10, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: { type: "spring", stiffness: 480, damping: 34 } } as const;

/** A voice message: play button, its wave, its length. */
function VoiceStrip({ shape, playing, onPlay, mine }: { shape?: VoiceShape; playing: boolean; onPlay?: () => void; mine: boolean }) {
  const bars = shape?.bars.length ? shape.bars : new Array<number>(24).fill(0.25);
  return (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        onClick={onPlay}
        disabled={!onPlay}
        className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full disabled:opacity-40", mine ? "bg-white text-pink" : "bg-pink text-white")}
        aria-label={playing ? "Dừng" : onPlay ? "Nghe tin thoại" : "Bản ghi âm không được lưu lại"}
        title={onPlay ? undefined : "Bản ghi âm không được lưu lại"}
      >
        {playing ? <Pause className="h-4 w-4" fill="currentColor" /> : <Play className="ml-0.5 h-4 w-4" fill="currentColor" />}
      </button>
      <span className="flex h-7 items-center gap-[2.5px]" aria-hidden>
        {bars.map((b, i) => (
          <motion.span
            key={i}
            className={cn("w-[3px] rounded-full", mine ? "bg-white/85" : "bg-pink/70")}
            style={{ height: Math.max(4, b * 26) }}
            animate={playing ? { opacity: [0.45, 1, 0.45] } : { opacity: 1 }}
            transition={playing ? { duration: 0.9, repeat: Infinity, delay: i * 0.035 } : { duration: 0.15 }}
          />
        ))}
      </span>
      {shape && <span className="tabular text-xs font-bold opacity-80">{clock(Math.max(1, shape.secs))}</span>}
    </div>
  );
}

export function AiMessage({
  item,
  last,
  mascot,
  playing,
  onPlay,
  onTranslate,
}: {
  item: MsgItem;
  /** The last of several in a row: Miu's picture stands beside it. */
  last: boolean;
  mascot?: MascotConfig;
  playing: boolean;
  onPlay: () => void;
  onTranslate: () => Promise<void>;
}) {
  const [showVi, setShowVi] = useState(false);
  const [busy, setBusy] = useState(false);
  async function translate() {
    setShowVi((v) => !v);
    if (showVi || item.vi) return;
    setBusy(true);
    await onTranslate();
    setBusy(false);
  }
  return (
    <motion.div {...IN} className="flex max-w-[88%] origin-bottom-left items-end gap-2 sm:max-w-[75%]">
      {last ? <MiuFace config={mascot} size={30} className="mb-7" /> : <span className="w-[30px] shrink-0" />}
      <div className="min-w-0">
        <div className="w-fit rounded-[1.35rem] rounded-bl-md bg-surface-2 px-4 py-2.5 font-semibold">
          {item.voice && <VoiceStrip shape={item.voice.bars.length ? item.voice : undefined} playing={playing} onPlay={onPlay} mine={false} />}
          {item.en && <p className={cn("whitespace-pre-wrap break-words", item.voice && "mt-1.5 text-[15px] text-ink-soft")}>{item.en}</p>}
          {showVi && item.vi && <p className="mt-1.5 border-t border-dashed border-ink/15 pt-1.5 text-sm text-ink-soft">{item.vi}</p>}
        </div>
        <div className="mt-0.5 flex h-7 items-center gap-1 pl-1">
          {!item.voice && (
            <button
              type="button"
              onClick={onPlay}
              className={cn("relative grid h-7 w-7 place-items-center rounded-full after:absolute after:-inset-1 hover:text-ink", playing ? "text-pink" : "text-muted")}
              aria-label="Nghe câu này"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => void translate()}
            disabled={busy || !item.en}
            aria-pressed={showVi}
            className={cn("relative grid h-7 w-7 place-items-center rounded-full after:absolute after:-inset-1 hover:text-ink", showVi ? "text-pink" : "text-muted")}
            aria-label="Dịch sang tiếng Việt"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export function MyMessage({ item, playing, onPlay, onRedo }: { item: MsgItem; playing: boolean; onPlay?: () => void; onRedo?: () => void }) {
  return (
    <motion.div {...IN} className="ml-auto flex max-w-[88%] origin-bottom-right flex-col items-end gap-1.5 sm:max-w-[75%]">
      <div className="w-fit rounded-[1.35rem] rounded-br-md bg-pink px-4 py-2.5 font-semibold text-white">
        {item.voice && <VoiceStrip shape={item.voice} playing={playing} onPlay={onPlay} mine />}
        {item.en ? (
          <p className={cn("whitespace-pre-wrap break-words", item.voice && "mt-1.5 text-[15px]")}>{item.en}</p>
        ) : (
          item.voice && !item.checking && <p className="mt-1.5 text-sm">Miu chưa nghe rõ tin này</p>
        )}
      </div>
      {item.checking && (
        <p className="flex items-center gap-1.5 text-xs font-bold text-muted">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang chấm điểm…
        </p>
      )}
      {item.feedback && <Feedback f={item.feedback} />}
      {onRedo && (
        <button type="button" onClick={onRedo} className="relative flex items-center gap-1 text-xs font-extrabold text-pink-text after:absolute after:-inset-2 after:content-['']">
          <RotateCcw className="h-3.5 w-3.5" /> Nói lại câu này
        </button>
      )}
    </motion.div>
  );
}

/** A finished call, as Messenger shows it: tap for what was said and the marks. */
export function CallCard({ item, onOpen }: { item: CallItem; onOpen: () => void }) {
  const spoke = item.turns.some((t) => t.role === "user");
  return (
    <motion.button
      {...IN}
      type="button"
      onClick={onOpen}
      className="ml-auto flex w-[min(290px,88%)] origin-bottom-right items-center gap-3 rounded-[1.35rem] rounded-br-md bg-surface-2 p-3 text-left hover:bg-pink-soft"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-pink text-white">
        <Video className="h-5 w-5" fill="currentColor" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display font-extrabold">Cuộc gọi video</span>
        <span className="tabular block text-sm font-semibold text-ink-soft">
          {clock(item.secs)}
          {item.checking ? ", đang chấm điểm…" : !spoke ? ", bạn chưa nói gì" : item.score === null ? ", chưa chấm điểm" : ""}
        </span>
      </span>
      {item.checking ? (
        <Loader2 className="h-5 w-5 shrink-0 animate-spin text-muted" />
      ) : item.score !== null ? (
        <span className={cn("tabular shrink-0 rounded-full px-2.5 py-1 text-sm font-extrabold", scoreTone(item.score))}>{item.score}</span>
      ) : (
        <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
      )}
    </motion.button>
  );
}

export function Typing({ mascot, voice }: { mascot?: MascotConfig; voice: boolean }) {
  return (
    <motion.div {...IN} className="flex origin-bottom-left items-end gap-2" role="status" aria-label={voice ? "Miu đang nghe tin thoại" : "Miu đang trả lời"}>
      <MiuFace config={mascot} size={30} />
      <div className="flex h-11 items-center gap-1.5 rounded-[1.35rem] rounded-bl-md bg-surface-2 px-4">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="h-2 w-2 rounded-full bg-muted"
            animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
      </div>
    </motion.div>
  );
}
