"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveServerMessage, Session } from "@google/genai";
import { floatToPcmBase64, LIVE_IN_RATE, LIVE_MODEL, pcmBase64ToFloat } from "@/features/speak/lib/live";
import { MAX_RECORD_SECONDS } from "./use-recorder";

export type LivePhase = "off" | "connecting" | "idle" | "recording" | "thinking" | "talking";

/** What happens to one line and its answer. Texts are the whole line so far, not just the new part. */
export type TurnEvents = {
  /** Miu's voice has started. */
  start?: () => void;
  /** Miu's words, as they come in. */
  said?: (text: string) => void;
  /** What Miu heard the learner say. */
  heard?: (text: string) => void;
  /** No answer came. */
  failed?: () => void;
};

type Turn = {
  done: boolean;
  /** The learner talked over this answer. */
  cut: boolean;
  /** The rest of a cut answer is still arriving and must be ignored, also after the next line has been sent. */
  stale: boolean;
  started: boolean;
  said: string;
  heard: string;
  on: TurnEvents;
};
const noTurn = (): Turn => ({ done: true, cut: false, stale: false, started: false, said: "", heard: "", on: {} });

const OUT_RATE = 24_000;
const BARS = 28;
const CONNECT_TIMEOUT_MS = 10_000;
const ANSWER_TIMEOUT_MS = 15_000;

// Hands microphone samples to the page in blocks of about 40ms.
const WORKLET = `registerProcessor("mic-tap", class extends AudioWorkletProcessor {
  constructor() { super(); this.block = new Float32Array(2048); this.n = 0; }
  process(inputs) {
    const ch = inputs[0][0];
    if (ch) for (const s of ch) {
      this.block[this.n++] = s;
      if (this.n === this.block.length) { this.port.postMessage(this.block.slice()); this.n = 0; }
    }
    return true;
  }
});`;

type Mic = { stream: MediaStream; nodes: AudioNode[]; blocks: Float32Array[]; timer: ReturnType<typeof setInterval> };

async function resample(blocks: Float32Array[], from: number) {
  const total = blocks.reduce((n, b) => n + b.length, 0);
  const off = new OfflineAudioContext(1, Math.ceil((total * LIVE_IN_RATE) / from), LIVE_IN_RATE);
  const buffer = off.createBuffer(1, total, from);
  let at = 0;
  for (const b of blocks) {
    buffer.getChannelData(0).set(b, at);
    at += b.length;
  }
  const src = off.createBufferSource();
  src.buffer = buffer;
  src.connect(off.destination);
  src.start();
  return (await off.startRendering()).getChannelData(0);
}

/**
 * One spoken call with Gemini Live. The learner's line is kept in the browser until they send it, so
 * it can be dropped and said again; Miu's voice is played as it streams in.
 */
export function useLiveCall() {
  const [phase, setPhase] = useState<LivePhase>("off");
  const [error, setError] = useState<string | null>(null);
  const [levels, setLevels] = useState<number[]>(() => new Array(BARS).fill(0));
  const [seconds, setSeconds] = useState(0);

  const alive = useRef(true);
  const session = useRef<Session | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const mic = useRef<Mic | null>(null);
  const playing = useRef(new Set<AudioBufferSourceNode>());
  const playAt = useRef(0);
  const lastLine = useRef<AudioBuffer[]>([]);
  const answerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const turn = useRef<Turn>(noTurn());
  // Called if the line goes dead during the call.
  const dropped = useRef<() => void>(() => {});
  // Bumped whenever a take starts or is dropped, so a microphone that opens late is not used.
  const take = useRef(0);

  const stopPlaying = useCallback(() => {
    for (const s of playing.current) {
      s.onended = null;
      s.stop();
    }
    playing.current.clear();
    playAt.current = 0;
  }, []);

  const closeMic = useCallback(() => {
    const m = mic.current;
    mic.current = null;
    if (!m) return null;
    clearInterval(m.timer);
    m.nodes.forEach((n) => n.disconnect());
    m.stream.getTracks().forEach((t) => t.stop());
    setLevels(new Array(BARS).fill(0));
    return m.blocks;
  }, []);

  const hangUp = useCallback(() => {
    if (answerTimer.current) clearTimeout(answerTimer.current);
    closeMic();
    stopPlaying();
    const s = session.current;
    session.current = null;
    s?.close();
    void ctx.current?.close().catch(() => {});
    ctx.current = null;
    turn.current = noTurn();
    take.current++;
    setPhase("off");
  }, [closeMic, stopPlaying]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      hangUp();
    };
  }, [hangUp]);

  /** Back to the learner's turn once the answer has arrived and been played. */
  const settle = useCallback(() => {
    if (turn.current.done && playing.current.size === 0) setPhase((p) => (p === "talking" || p === "thinking" ? "idle" : p));
  }, []);

  const play = useCallback(
    (buffer: AudioBuffer) => {
      const ac = ctx.current;
      if (!ac) return;
      const src = ac.createBufferSource();
      src.buffer = buffer;
      src.connect(ac.destination);
      playAt.current = Math.max(playAt.current, ac.currentTime + 0.05);
      src.start(playAt.current);
      playAt.current += buffer.duration;
      playing.current.add(src);
      src.onended = () => {
        playing.current.delete(src);
        settle();
      };
    },
    [settle],
  );

  const awaitAnswer = useCallback((on: TurnEvents) => {
    const mine: Turn = { ...noTurn(), done: false, stale: turn.current.stale, on };
    turn.current = mine;
    if (answerTimer.current) clearTimeout(answerTimer.current);
    answerTimer.current = setTimeout(() => {
      if (turn.current !== mine || mine.started || mine.done) return;
      mine.done = true;
      setPhase("idle");
      on.failed?.();
    }, ANSWER_TIMEOUT_MS);
    setPhase("thinking");
  }, []);

  const onMessage = useCallback(
    (m: LiveServerMessage) => {
      const sc = m.serverContent;
      if (!sc || !ctx.current) return;
      const t = turn.current;
      // What the learner said is written down separately and may arrive late; it always fits their latest line.
      if (sc.inputTranscription?.text) {
        t.heard += sc.inputTranscription.text;
        t.on.heard?.(t.heard.trim());
      }
      if (t.stale) {
        // The rest of an answer the learner talked over.
        if (sc.interrupted || sc.turnComplete) {
          t.stale = false;
          if (t.cut) t.done = true;
        }
        return;
      }
      // A very late answer never plays over the learner.
      if (mic.current || (t.done && !t.started)) return;
      for (const part of sc.modelTurn?.parts ?? []) {
        if (!part.inlineData?.data || !part.inlineData.mimeType?.startsWith("audio/pcm")) continue;
        if (!t.started) {
          t.started = true;
          lastLine.current = [];
          t.on.start?.();
          setPhase("talking");
        }
        const samples = pcmBase64ToFloat(part.inlineData.data);
        if (samples.length === 0) continue;
        const buffer = ctx.current.createBuffer(1, samples.length, OUT_RATE);
        buffer.copyToChannel(samples, 0);
        lastLine.current.push(buffer);
        play(buffer);
      }
      if (sc.outputTranscription?.text) {
        t.said += sc.outputTranscription.text;
        t.on.said?.(t.said.trim());
      }
      // An end that comes before any answer closes the turn that was talked over, not this one.
      if (sc.turnComplete && t.started) {
        t.done = true;
        settle();
      }
    },
    [play, settle],
  );

  /**
   * Opens the line; `opening` follows Miu's first words. Must run from a tap, so the browser lets the page
   * play sound. Resolves to "failed" if there is no line, or "cancelled" if hung up meanwhile.
   */
  async function begin(opts: { voice: string; scenarioId: string; opening: TurnEvents; onDrop: () => void }): Promise<"ok" | "failed" | "cancelled"> {
    hangUp();
    setError(null);
    setPhase("connecting");
    dropped.current = opts.onDrop;
    let closed = false;
    let ac: AudioContext | null = null;
    const gone = () => !alive.current || ctx.current !== ac;
    try {
      ac = new AudioContext();
      ctx.current = ac;
      void ac.resume();
      const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
      await ac.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
      const r = await fetch("/api/speak/live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voice: opts.voice, scenarioId: opts.scenarioId }),
        signal: AbortSignal.timeout(CONNECT_TIMEOUT_MS),
      });
      const data = (await r.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!r.ok || !data.token) throw new Error(data.error ?? "no pass");
      const { GoogleGenAI, Modality } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey: data.token, httpOptions: { apiVersion: "v1alpha" } });
      const connecting: Promise<Session> = ai.live.connect({
        model: LIVE_MODEL,
        config: { responseModalities: [Modality.AUDIO] },
        callbacks: {
          onmessage: onMessage,
          onerror: () => {},
          onclose: (e) => {
            closed = true;
            // Hanging up clears the session first, so this is only for a line that went dead by itself.
            if (gone() || !session.current) return;
            console.warn("[live] closed", e.code, e.reason);
            const { started, done, on } = turn.current;
            hangUp();
            if (!started && !done) on.failed?.();
            dropped.current();
          },
        },
      });
      const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), CONNECT_TIMEOUT_MS));
      const s = await Promise.race([connecting, late]);
      if (!s) {
        void connecting.then((x) => x.close()).catch(() => {});
        throw new Error("connecting took too long");
      }
      if (gone()) {
        s.close();
        return "cancelled";
      }
      if (closed) throw new Error("closed while connecting");
      session.current = s;
      awaitAnswer(opts.opening);
      s.sendRealtimeInput({ text: "(Start the role-play.)" });
      return "ok";
    } catch (e) {
      if (gone()) return "cancelled";
      console.error("[live]", e);
      hangUp();
      return "failed";
    }
  }

  /** Opens the mic. `onLimit` runs when the line reaches the longest allowed. */
  async function record(onLimit: () => void) {
    const ac = ctx.current;
    if (!ac || !session.current) return;
    setError(null);
    stopPlaying();
    // Anything still arriving belongs to the answer being talked over.
    if (!turn.current.done) turn.current.cut = turn.current.stale = true;
    const mine = ++take.current;
    setPhase("recording");
    setSeconds(0);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    } catch (e) {
      if (take.current !== mine) return;
      setPhase("idle");
      setError((e as DOMException)?.name === "NotAllowedError" ? "Bạn chưa cho phép dùng micro. Bật quyền micro trên thanh địa chỉ rồi thử lại." : "Không mở được micro. Kiểm tra thiết bị rồi thử lại.");
      return;
    }
    if (!alive.current || ctx.current !== ac || take.current !== mine) return stream.getTracks().forEach((t) => t.stop());
    await ac.resume();
    const source = ac.createMediaStreamSource(stream);
    const tap = new AudioWorkletNode(ac, "mic-tap");
    // Some browsers only run nodes that lead to the speakers, so it goes there muted.
    const mute = ac.createGain();
    mute.gain.value = 0;
    source.connect(tap).connect(mute).connect(ac.destination);
    const blocks: Float32Array[] = [];
    tap.port.onmessage = (e: MessageEvent<Float32Array>) => {
      blocks.push(e.data);
      const loud = Math.min(1, Math.sqrt(e.data.reduce((a, v) => a + v * v, 0) / e.data.length) * 6);
      if (mic.current?.blocks === blocks) setLevels((l) => [...l.slice(1), loud]);
    };
    const startedAt = performance.now();
    const timer = setInterval(() => {
      const s = Math.floor((performance.now() - startedAt) / 1000);
      setSeconds(s);
      if (s >= MAX_RECORD_SECONDS && mic.current?.blocks === blocks) onLimit();
    }, 250);
    mic.current = { stream, nodes: [source, tap, mute], blocks, timer };
  }

  /** Closes the mic and returns what was said as 16 kHz samples, or null if there is too little of it. */
  async function finishTake(): Promise<Float32Array | null> {
    const ac = ctx.current;
    if (!mic.current || !ac) return null;
    const rate = ac.sampleRate;
    const blocks = closeMic() ?? [];
    if (blocks.reduce((n, b) => n + b.length, 0) < rate * 0.4) {
      setPhase("idle");
      setError("Đoạn ghi âm quá ngắn, bạn nói dài hơn một chút nhé.");
      return null;
    }
    setPhase("thinking");
    const samples = await resample(blocks, rate);
    return ctx.current === ac ? samples : null;
  }

  function sendAudio(samples: Float32Array, on: TurnEvents) {
    const s = session.current;
    if (!s) return on.failed?.();
    awaitAnswer(on);
    s.sendRealtimeInput({ activityStart: {} });
    for (let i = 0; i < samples.length; i += LIVE_IN_RATE)
      s.sendRealtimeInput({ audio: { data: floatToPcmBase64(samples.subarray(i, i + LIVE_IN_RATE)), mimeType: `audio/pcm;rate=${LIVE_IN_RATE}` } });
    s.sendRealtimeInput({ activityEnd: {} });
  }

  function sendText(text: string, on: TurnEvents) {
    const s = session.current;
    if (!s) return on.failed?.();
    stopPlaying();
    if (!turn.current.done) turn.current.cut = turn.current.stale = true;
    awaitAnswer(on);
    s.sendRealtimeInput({ text });
  }

  function cancel() {
    take.current++;
    closeMic();
    setPhase("idle");
  }

  function retake(onLimit: () => void) {
    closeMic();
    void record(onLimit);
  }

  /** Plays Miu's latest line again. */
  function replay() {
    if (phase !== "idle" || lastLine.current.length === 0) return;
    setPhase("talking");
    lastLine.current.forEach(play);
  }

  return { phase, error, levels, seconds, begin, record, finishTake, sendAudio, sendText, cancel, retake, replay, hangUp, clearError: () => setError(null) };
}
