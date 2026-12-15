"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveServerMessage, Session } from "@google/genai";
import { floatToPcmBase64, LIVE_MODEL, pcmBase64ToFloat } from "@/features/speak/lib/live";

export type LivePhase = "intro" | "connecting" | "idle" | "recording" | "thinking" | "talking" | "ended";

const OUT_RATE = 24_000;
const IN_RATE = 16_000;
const MAX_SECONDS = 30;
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
  const off = new OfflineAudioContext(1, Math.ceil((total * IN_RATE) / from), IN_RATE);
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
  const [phase, setPhase] = useState<LivePhase>("intro");
  const [error, setError] = useState<string | null>(null);
  const [aiText, setAiText] = useState("");
  const [userText, setUserText] = useState("");
  const [level, setLevel] = useState(0);
  const [seconds, setSeconds] = useState(0);
  /** How long each answer took to start, in ms. */
  const [waits, setWaits] = useState<number[]>([]);

  const alive = useRef(true);
  const session = useRef<Session | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const mic = useRef<Mic | null>(null);
  const playing = useRef(new Set<AudioBufferSourceNode>());
  const playAt = useRef(0);
  const lastLine = useRef<AudioBuffer[]>([]);
  const answerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // State of the answer being received. `cut`: the learner talked over it. `stale`: the rest of a cut
  // answer is still arriving and must be ignored, also after the next line has been sent.
  const turn = useRef({ done: true, cut: false, stale: false, started: false, sentAt: 0 });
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
    setLevel(0);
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

  const awaitAnswer = useCallback(() => {
    turn.current = { done: false, cut: false, stale: turn.current.stale, started: false, sentAt: performance.now() };
    if (answerTimer.current) clearTimeout(answerTimer.current);
    answerTimer.current = setTimeout(() => {
      if (turn.current.started || turn.current.done) return;
      turn.current.done = true;
      setPhase("idle");
      setError("Miu chưa trả lời được, bạn nói lại câu vừa rồi nhé.");
    }, ANSWER_TIMEOUT_MS);
    setPhase("thinking");
  }, []);

  const onMessage = useCallback(
    (m: LiveServerMessage) => {
      const sc = m.serverContent;
      if (!sc || !ctx.current) return;
      const t = turn.current;
      // What the learner said is written down separately and may arrive late; it always fits their latest line.
      if (sc.inputTranscription?.text) setUserText((x) => x + sc.inputTranscription!.text);
      if (t.stale) {
        // The rest of an answer the learner talked over.
        if (sc.interrupted || sc.turnComplete) {
          t.stale = false;
          if (t.cut) t.done = true;
        }
        return;
      }
      // A very late answer never plays over the learner.
      if (mic.current) return;
      for (const part of sc.modelTurn?.parts ?? []) {
        if (!part.inlineData?.data || !part.inlineData.mimeType?.startsWith("audio/pcm")) continue;
        if (!t.started) {
          t.started = true;
          const waited = performance.now() - t.sentAt;
          setWaits((w) => [...w, waited]);
          setAiText("");
          lastLine.current = [];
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
        const said = sc.outputTranscription.text;
        setAiText((x) => x + said);
      }
      // An end that comes before any answer closes the turn that was talked over, not this one.
      if (sc.turnComplete && t.started) {
        t.done = true;
        settle();
      }
    },
    [play, settle],
  );

  /** Must run from a tap, so the browser lets the page play sound. */
  async function begin(voice: string) {
    setError(null);
    setAiText("");
    setUserText("");
    setWaits([]);
    setPhase("connecting");
    const ac = new AudioContext();
    ctx.current = ac;
    void ac.resume();
    let closed = "";
    try {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
      await ac.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
      const r = await fetch("/api/speak/live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voice }),
      });
      const data = (await r.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!r.ok || !data.token) throw new Error(data.error ?? "Không mở được cuộc gọi.");
      const { GoogleGenAI, Modality } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey: data.token, httpOptions: { apiVersion: "v1alpha" } });
      const s: Session = await ai.live.connect({
        model: LIVE_MODEL,
        config: { responseModalities: [Modality.AUDIO] },
        callbacks: {
          onmessage: onMessage,
          onerror: () => {},
          onclose: (e) => {
            closed = e.reason || "closed";
            // Only an unexpected end: hanging up clears the session first.
            if (!alive.current || !session.current || session.current !== s) return;
            console.warn("[live] closed", e.code, e.reason);
            hangUp();
            setPhase("ended");
            setError("Cuộc gọi đã bị ngắt. Bạn gọi lại nhé.");
          },
        },
      });
      if (!alive.current || ctx.current !== ac) return s.close();
      if (closed) throw new Error("Không mở được cuộc gọi, bạn thử lại nhé.");
      session.current = s;
      turn.current = { done: true, cut: false, stale: false, started: false, sentAt: 0 };
      awaitAnswer();
      s.sendRealtimeInput({ text: "(Start the role-play.)" });
    } catch (e) {
      if (!alive.current) return;
      console.error("[live]", e);
      hangUp();
      setPhase("intro");
      setError(e instanceof Error && /[à-ỹ]/i.test(e.message) ? e.message : "Không mở được cuộc gọi, bạn thử lại nhé.");
    }
  }

  async function record() {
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
      const loud = Math.sqrt(e.data.reduce((a, v) => a + v * v, 0) / e.data.length);
      if (mic.current?.blocks === blocks) setLevel(Math.min(1, loud * 6));
    };
    const startedAt = performance.now();
    const timer = setInterval(() => {
      const s = Math.floor((performance.now() - startedAt) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS) void send();
    }, 250);
    mic.current = { stream, nodes: [source, tap, mute], blocks, timer };
  }

  async function send() {
    const ac = ctx.current;
    const s = session.current;
    if (!mic.current || !ac || !s) return;
    const blocks = closeMic() ?? [];
    if (blocks.reduce((n, b) => n + b.length, 0) < ac.sampleRate * 0.4) {
      setPhase("idle");
      setError("Đoạn ghi âm quá ngắn, bạn nói dài hơn một chút nhé.");
      return;
    }
    setUserText("");
    setPhase("thinking");
    const samples = await resample(blocks, ac.sampleRate);
    if (session.current !== s) return;
    awaitAnswer();
    s.sendRealtimeInput({ activityStart: {} });
    for (let i = 0; i < samples.length; i += IN_RATE)
      s.sendRealtimeInput({ audio: { data: floatToPcmBase64(samples.subarray(i, i + IN_RATE)), mimeType: `audio/pcm;rate=${IN_RATE}` } });
    s.sendRealtimeInput({ activityEnd: {} });
  }

  function cancel() {
    take.current++;
    closeMic();
    setPhase("idle");
  }

  function retake() {
    closeMic();
    void record();
  }

  function replay() {
    if (phase !== "idle") return;
    setPhase("talking");
    lastLine.current.forEach(play);
    settle();
  }

  function end() {
    hangUp();
    setPhase("ended");
  }

  return { phase, error, aiText, userText, level, seconds, waits, begin, record, send, cancel, retake, replay, end };
}
