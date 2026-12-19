"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Mic, Play, RotateCcw, Square, Volume2 } from "lucide-react";
import { useRecorder } from "@/features/speak/components/use-recorder";
import { compareHeard, type HeardResult } from "@/features/watch/lib/heard";
import { canHear, useHeard } from "@/features/watch/lib/use-heard";
import { useUser } from "@/features/shell/components/store-hydrator";
import { Button } from "@/shared/ui/button";
import { personalize } from "@/shared/lib/call-name";
import { sfx } from "@/shared/lib/sfx";
import { speak, stopSpeaking } from "@/shared/lib/speech";
import { cn } from "@/shared/lib/utils";

const ERRORS = {
  denied: "Trình duyệt đang chặn micro. Bạn mở quyền micro cho trang này rồi thử lại nhé.",
  silent: "Miu chưa nghe thấy gì. Bạn nói to hơn một chút nhé!",
  failed: "Không mở được micro. Kiểm tra xem app khác có đang dùng không nhé.",
};

/**
 * Say one line aloud and see which words came through. Where the browser can't turn speech into
 * text, the learner records, listens to their own voice next to the original and judges it.
 * Remount it (with a key) for each new line.
 */
export function SayLine({
  text,
  vi,
  onBeforeListen,
  onResult,
}: {
  text: string;
  vi?: string;
  /** Stops whatever is playing, so the microphone only hears the learner. */
  onBeforeListen?: () => void;
  /** Called after every try; the page keeps the best one. */
  onResult: (r: HeardResult) => void;
}) {
  const user = useUser();
  const heard = useHeard();
  const recorder = useRecorder();
  const [byEar, setByEar] = useState(() => !canHear());
  const [error, setError] = useState<keyof typeof ERRORS | null>(null);
  const [result, setResult] = useState<HeardResult | null>(null);
  const [clip, setClip] = useState<string | null>(null);
  const [judged, setJudged] = useState<boolean | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const clipRef = useRef<string | null>(null);

  // The recording only lives in this page's memory.
  const keepClip = (url: string | null) => {
    if (clipRef.current) URL.revokeObjectURL(clipRef.current);
    clipRef.current = url;
    setClip(url);
  };
  useEffect(
    () => () => {
      audio.current?.pause();
      if (clipRef.current) URL.revokeObjectURL(clipRef.current);
    },
    [],
  );

  async function say() {
    onBeforeListen?.();
    stopSpeaking();
    audio.current?.pause();
    setError(null);
    setResult(null);
    const out = await heard.listen((t) => {
      const r = compareHeard(text, t);
      return r.correct === r.total;
    });
    if ("error" in out) {
      if (out.error === "unusable") setByEar(true);
      else if (out.error !== "cancelled") setError(out.error);
      return;
    }
    const r = compareHeard(text, out.transcripts);
    setResult(r);
    if (r.correct === r.total) sfx.correct();
    else sfx.pop();
    onResult(r);
  }

  async function record() {
    onBeforeListen?.();
    stopSpeaking();
    audio.current?.pause();
    setError(null);
    setJudged(null);
    keepClip(null);
    const blob = await recorder.start();
    if (blob) keepClip(URL.createObjectURL(blob));
  }

  function playClip() {
    if (!clip) return;
    onBeforeListen?.();
    stopSpeaking();
    audio.current?.pause();
    audio.current = new Audio(clip);
    void audio.current.play().catch(() => {});
  }

  function judge(ok: boolean) {
    setJudged(ok);
    if (ok) sfx.correct();
    else sfx.pop();
    const all = compareHeard(text, [text]);
    onResult(ok ? all : { ...all, correct: Math.floor(all.total / 2) });
  }

  const on = byEar ? recorder.recording : heard.listening;
  const problem = error ?? (byEar && recorder.error ? (recorder.error === "denied" ? "denied" : "failed") : null);
  const perfect = result !== null && result.correct === result.total;
  const misses = result?.words.filter((w) => w.state === "miss") ?? [];

  return (
    <div className="flex flex-col items-center text-center">
      <p className="flex flex-wrap justify-center gap-x-1.5 gap-y-1 font-display text-2xl font-extrabold leading-snug" lang="en">
        {result
          ? result.words.map((w, i) => (
              <button
                key={i}
                type="button"
                onClick={() => void speak(w.word, { rate: 0.8 })}
                aria-label={`${w.word}: ${w.state === "ok" ? "đã nghe rõ" : w.state === "name" ? "tên riêng, không tính" : "chưa nghe ra"}. Bấm để nghe`}
                className={cn(
                  "rounded-lg px-1",
                  w.state === "ok" && "text-success",
                  w.state === "miss" && "bg-gold-soft underline decoration-gold decoration-wavy decoration-2 underline-offset-4",
                  w.state === "name" && "text-ink-soft",
                )}
              >
                {w.word}
              </button>
            ))
          : text}
      </p>
      {vi && <p className="mt-1.5 font-semibold text-ink-soft">{vi}</p>}

      <button
        type="button"
        onClick={() => (on ? (byEar ? recorder.stop() : heard.stop()) : void (byEar ? record() : say()))}
        className={cn(
          "relative mt-5 grid h-20 w-20 place-items-center rounded-full border-2 border-line text-white shadow-brut transition-transform active:scale-95",
          on ? "bg-danger" : "bg-pink",
        )}
        aria-label={on ? "Nói xong rồi" : "Bấm rồi nói theo"}
      >
        {on && <motion.span className="absolute inset-0 rounded-full border-4 border-pink" animate={{ scale: [1, 1.5], opacity: [0.7, 0] }} transition={{ repeat: Infinity, duration: 1.2 }} aria-hidden />}
        {on ? <Square className="h-7 w-7 fill-current" /> : result || clip ? <RotateCcw className="h-8 w-8" strokeWidth={2.5} /> : <Mic className="h-9 w-9" strokeWidth={2.5} />}
      </button>

      <div className="mt-3 min-h-[3.25rem] w-full" aria-live="polite">
        {on ? (
          <p className="font-bold text-pink">{!byEar && heard.interim ? `“${heard.interim}”` : "Miu đang nghe, bạn nói đi!"}</p>
        ) : problem ? (
          <p className="text-sm font-bold text-danger">{ERRORS[problem]}</p>
        ) : result ? (
          perfect ? (
            <p className="font-display text-lg font-extrabold text-success">{personalize("Rõ từng chữ luôn, {ten} ơi!", user?.displayName)}</p>
          ) : (
            <>
              <p className="font-bold">
                Nghe rõ {result.correct}/{result.total} từ
              </p>
              <p className="text-sm text-ink-soft">{misses.length ? "Chạm vào từ tô vàng để nghe lại, rồi nói thử lần nữa." : "Nói thử lần nữa nhé."}</p>
            </>
          )
        ) : clip ? null : (
          <p className="text-sm font-semibold text-ink-soft">
            {byEar ? "Bấm micro, nói theo rồi nghe lại giọng mình. Bản ghi chỉ nằm trên máy bạn." : "Bấm micro rồi nói theo. Trình duyệt chuyển giọng nói thành chữ, Miu không lưu ghi âm."}
          </p>
        )}
        {byEar && clip && !on && (
          <div className="space-y-3">
            <div className="flex justify-center gap-2">
              <Button variant="secondary" size="sm" onClick={playClip}>
                <Play className="h-4 w-4 fill-current" /> Giọng mình
              </Button>
              <Button variant="secondary" size="sm" onClick={() => void speak(text)}>
                <Volume2 className="h-4 w-4" /> Giọng mẫu
              </Button>
            </div>
            {judged === null ? (
              <div className="flex items-center justify-center gap-2 text-sm font-bold">
                Nghe giống chưa?
                <Button size="sm" variant="ghost" onClick={() => judge(false)}>
                  Chưa lắm
                </Button>
                <Button size="sm" variant="success" onClick={() => judge(true)}>
                  Giống rồi
                </Button>
              </div>
            ) : (
              <p className="font-bold">{judged ? "Tuyệt! Sang câu tiếp nhé." : "Nghe giọng mẫu thêm lần nữa rồi thử lại nhé."}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
