"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Loader2, Mic, Phone, PhoneOff, RotateCcw, Square, X } from "lucide-react";
import { useUser } from "@/features/shell/components/store-hydrator";
import type { MascotMood } from "@/features/mascot/lib/mascot-data";
import { LIVE_VOICES } from "@/features/speak/lib/live";
import type { Scenario } from "@/features/speak/lib/scenarios";
import { Button, buttonClass } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { CallStage } from "./call-stage";
import { useLiveCall, type LivePhase } from "./use-live-call";

const MOODS: Record<LivePhase, MascotMood> = {
  intro: "wave",
  connecting: "thinking",
  idle: "idle",
  recording: "listening",
  thinking: "thinking",
  talking: "talking",
  ended: "happy",
};

const sec = (ms: number) => (ms / 1000).toFixed(1).replace(".", ",");
const sideButton =
  "inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-surface px-3.5 text-sm font-extrabold ring-1 ring-line";

/** Trial: the same role-play, but Miu hears and speaks through Gemini Live. */
export function LiveCall({ scenario, aiReady }: { scenario: Scenario; aiReady: boolean }) {
  const mascot = useUser()?.mascot;
  const [voice, setVoice] = useState<string>(LIVE_VOICES[0].id);
  const call = useLiveCall();
  const { phase } = call;
  const out = phase === "intro" || phase === "ended";
  const average = call.waits.length ? call.waits.reduce((a, b) => a + b, 0) / call.waits.length : null;

  const status =
    phase === "connecting"
      ? "Đang nối máy…"
      : phase === "thinking"
        ? "Miu đang nghe…"
        : phase === "talking"
          ? "Miu đang nói…"
          : call.waits.length > 0
            ? `Bấm micro để nói. Miu vừa đáp sau ${sec(call.waits[call.waits.length - 1])} giây`
            : "Bấm micro để nói";

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-154px)] max-w-3xl min-w-0 flex-col max-lg:-mb-12 lg:-mb-12 lg:min-h-[calc(100dvh-138px)]">
      <header className="flex items-center gap-2 pt-1">
        <Link href="/speak" className="-ml-2 grid h-10 w-9 shrink-0 place-items-center rounded-xl text-ink-soft hover:bg-ink/5" aria-label="Về danh sách tình huống">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="line-clamp-2 font-display text-base font-extrabold leading-tight sm:text-lg">{scenario.title}</h1>
          <p className="text-sm font-semibold text-ink-soft">Gọi trực tiếp, bản thử</p>
        </div>
      </header>

      <div className="flex-1 pb-5">
        <CallStage
          mascot={mascot}
          mood={MOODS[phase]}
          thinking={phase === "thinking" || phase === "connecting"}
          recording={phase === "recording"}
          level={call.level}
          lastAi={!out && call.aiText ? { role: "ai", en: call.aiText.trim() } : null}
          lastUser={!out && call.userText ? { role: "user", en: call.userText.trim() } : null}
          speaking={null}
          onReplay={call.replay}
        />
        {phase === "ended" && average !== null && (
          <p className="text-center font-bold" role="status">
            Miu trả lời {call.waits.length} lần, trung bình đáp sau {sec(average)} giây.
          </p>
        )}
      </div>

      <div className="sticky bottom-[calc(78px+env(safe-area-inset-bottom))] z-20 -mx-4 px-4 pb-3 pt-2 lg:bottom-0 lg:-mx-8 lg:px-8 lg:pb-5">
        {call.error && (
          <p role="alert" className="mb-2 rounded-xl bg-danger-soft px-3 py-2 text-sm font-bold text-danger">
            {call.error}
          </p>
        )}
        {out ? (
          <div className="space-y-3">
            <fieldset>
              <legend className="mb-1.5 text-sm font-extrabold">Giọng của Miu</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {LIVE_VOICES.map((v) => (
                  <label key={v.id} className="cursor-pointer rounded-xl border-2 border-line bg-surface px-3 py-2 text-center has-[:checked]:bg-pink has-[:checked]:text-white has-[:focus-visible]:outline-2">
                    <input type="radio" name="voice" value={v.id} checked={voice === v.id} onChange={() => setVoice(v.id)} className="sr-only" />
                    <span className="block font-extrabold">{v.id}</span>
                    <span className="block text-xs font-semibold opacity-80">{v.note}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="text-sm font-semibold text-ink-soft">
              Bản thử chưa chấm điểm và chưa lưu kết quả. Giọng nói của bạn được gửi tới Google, nên đừng nói thông tin riêng tư.
            </p>
            <Button size="lg" className="w-full" disabled={!aiReady} onClick={() => void call.begin(voice)}>
              <Phone className="h-5 w-5" /> {phase === "ended" ? "Gọi lại" : "Gọi cho Miu"}
            </Button>
            {phase === "ended" && (
              <Link href={`/speak/${scenario.id}`} className={buttonClass("secondary", "md", "w-full")}>
                Luyện kiểu có chấm điểm
              </Link>
            )}
          </div>
        ) : (
          <>
            <p className="mb-1 flex min-h-6 items-center justify-center text-center text-sm font-semibold text-muted" aria-live="polite">
              {phase === "recording" ? <span className="tabular font-extrabold text-danger">{call.seconds}s/30</span> : status}
            </p>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div>
                {phase === "recording" && (
                  <button type="button" onClick={call.retake} className={cn(sideButton, "text-ink")} aria-label="Bỏ đoạn này và nói lại từ đầu">
                    <RotateCcw className="h-4 w-4" /> Nói lại
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => void (phase === "recording" ? call.send() : call.record())}
                disabled={phase === "connecting" || phase === "thinking"}
                className={cn(
                  "relative grid h-16 w-16 place-items-center rounded-full text-white shadow-brut-pink transition-transform active:scale-95 disabled:opacity-50",
                  phase === "recording" ? "bg-danger" : "bg-pink",
                )}
                aria-label={phase === "recording" ? "Dừng và gửi" : "Bắt đầu nói"}
              >
                {phase === "recording" ? (
                  <Square className="h-6 w-6" fill="currentColor" />
                ) : phase === "connecting" ? (
                  <Loader2 className="h-7 w-7 animate-spin" />
                ) : (
                  <Mic className="h-7 w-7" />
                )}
              </button>
              <div className="flex justify-end">
                {phase === "recording" ? (
                  <button type="button" onClick={call.cancel} className={cn(sideButton, "text-ink-soft")} aria-label="Hủy, không gửi">
                    <X className="h-4 w-4" /> Hủy
                  </button>
                ) : (
                  <button type="button" onClick={call.end} className="grid h-12 w-12 place-items-center rounded-full bg-danger text-white" aria-label="Kết thúc cuộc gọi" title="Kết thúc">
                    <PhoneOff className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
