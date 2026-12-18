"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveServerMessage } from "@google/genai";
import { OUT_RATE, tapMic, VOICE_CAPTURE, VoicePlayer } from "@/features/speak/lib/audio";
import { floatToPcmBase64, LIVE_IN_RATE, pcmBase64ToFloat } from "@/features/speak/lib/live";
import { openLine, type LiveAsk, type LiveLine } from "@/features/speak/lib/live-client";

export const MAX_NOTE_SECS = 45;
const MIN_NOTE_SECS = 0.4;
const ANSWER_TIMEOUT_MS = 12_000;
const BARS = 26;

/** Miu's spoken answer as it comes in. `said` gives the whole text so far. */
export type Answer = { start: () => void; heard: (text: string) => void; said: (text: string) => void; done: (voice: Float32Array<ArrayBuffer>) => void; failed: () => void };
export type Note = { samples: Float32Array<ArrayBuffer>; secs: number; line: Promise<LiveLine | null> };

const join = (blocks: Float32Array[]) => {
  const out = new Float32Array(blocks.reduce((n, b) => n + b.length, 0));
  let at = 0;
  for (const b of blocks) {
    out.set(b, at);
    at += b.length;
  }
  return out;
};

type Take = { stream: MediaStream; untap: () => void; blocks: Float32Array[]; timer: ReturnType<typeof setInterval>; line: Promise<LiveLine | null> };

/**
 * Voice messages: record, send, hear the answer. The line to Miu is opened while the learner is still
 * talking, so the answer starts soon after they send.
 */
export function useVoiceNote() {
  const [recording, setRecording] = useState<"off" | "opening" | "on">("off");
  const [levels, setLevels] = useState<number[]>(() => new Array(BARS).fill(0));
  const [secs, setSecs] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  /** Which message is being played: its id. */
  const [playing, setPlaying] = useState<string | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const player = useRef<VoicePlayer | null>(null);
  const take = useRef<Take | null>(null);
  const tries = useRef(0);
  // The line of the answer being waited for. Its messages go to `route`.
  const open = useRef<LiveLine | null>(null);
  const route = useRef<{ line: Promise<LiveLine | null>; on: (m: LiveServerMessage) => void; drop: () => void } | null>(null);
  const waiting = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Must first run from a tap, so the browser lets the page play sound. */
  const audio = useCallback(() => {
    if (!ctx.current || ctx.current.state === "closed") {
      ctx.current = new AudioContext();
      player.current = new VoicePlayer(ctx.current, () => setPlaying(null));
    }
    void ctx.current.resume().catch(() => {});
    return { ac: ctx.current, player: player.current! };
  }, []);

  const stopPlaying = useCallback(() => {
    player.current?.stop();
    setPlaying(null);
  }, []);

  const closeTake = useCallback(() => {
    tries.current++;
    const t = take.current;
    take.current = null;
    if (t) {
      clearInterval(t.timer);
      t.untap();
      t.stream.getTracks().forEach((x) => x.stop());
    }
    setRecording("off");
    setLevels(new Array(BARS).fill(0));
    setSecs(0);
    return t;
  }, []);

  const dropAnswer = useCallback(() => {
    if (waiting.current) clearTimeout(waiting.current);
    waiting.current = null;
    route.current = null;
    open.current?.close();
    open.current = null;
  }, []);

  useEffect(
    () => () => {
      const t = closeTake();
      void t?.line.then((l) => l?.close());
      dropAnswer();
      player.current?.stop();
      void ctx.current?.close().catch(() => {});
      ctx.current = null;
    },
    [closeTake, dropAnswer],
  );

  /** Starts recording. `onFull` runs when the message reaches its longest. */
  const record = useCallback(
    async (ask: Omit<LiveAsk, "kind">, onFull: () => void) => {
      stopPlaying();
      setProblem(null);
      const { ac } = audio();
      const mine = ++tries.current;
      setRecording("opening");
      let stream: MediaStream | null = null;
      let untap: () => void;
      const blocks: Float32Array[] = [];
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: VOICE_CAPTURE });
        if (tries.current !== mine) return stream.getTracks().forEach((t) => t.stop());
        untap = await tapMic(ac, stream, (samples, level) => {
          blocks.push(samples);
          if (take.current?.blocks === blocks) setLevels((l) => [...l.slice(1), level]);
        });
      } catch (e) {
        stream?.getTracks().forEach((t) => t.stop());
        if (tries.current !== mine) return;
        setRecording("off");
        setProblem(
          (e as DOMException)?.name === "NotAllowedError"
            ? "Bạn chưa cho phép dùng micro. Bật quyền micro trên thanh địa chỉ rồi thử lại, hoặc gõ tin nhắn."
            : "Không mở được micro. Bạn kiểm tra thiết bị rồi thử lại nhé.",
        );
        return;
      }
      if (tries.current !== mine) {
        untap();
        return stream.getTracks().forEach((t) => t.stop());
      }
      // A line that cannot be had is not an error here: the message then goes the ordinary way.
      const line: Promise<LiveLine | null> = openLine(
        { ...ask, kind: "note" },
        (m) => route.current?.line === line && route.current.on(m),
        () => route.current?.line === line && route.current.drop(),
      ).catch((e) => {
        console.warn("[note] no line", e);
        return null;
      });
      const startedAt = performance.now();
      const timer = setInterval(() => {
        const s = (performance.now() - startedAt) / 1000;
        setSecs(Math.floor(s));
        if (s >= MAX_NOTE_SECS && take.current?.blocks === blocks) onFull();
      }, 200);
      take.current = { stream, untap, blocks, timer, line };
      setRecording("on");
    },
    [audio, stopPlaying],
  );

  const cancel = useCallback(() => {
    void closeTake()?.line.then((l) => l?.close());
  }, [closeTake]);

  /** Ends the recording and hands it over, or null if there was too little of it. */
  const finish = useCallback((): Note | null => {
    const t = closeTake();
    if (!t) return null;
    const samples = join(t.blocks);
    const length = samples.length / LIVE_IN_RATE;
    if (length < MIN_NOTE_SECS) {
      void t.line.then((l) => l?.close());
      setProblem("Tin thoại ngắn quá, bạn nói dài hơn một chút nhé.");
      return null;
    }
    return { samples, secs: length, line: t.line };
  }, [closeTake]);

  /** Sends a recording and plays the answer as message `id`. */
  const send = useCallback(
    async (note: Note, id: string, on: Answer) => {
      dropAnswer();
      let text = "";
      let heard = "";
      let over = false;
      const voice: Float32Array[] = [];
      const close = (ok: boolean) => {
        if (over) return;
        over = true;
        if (route.current === mine) dropAnswer();
        else void note.line.then((l) => l?.close());
        if (ok) on.done(join(voice));
        else on.failed();
      };
      const mine = {
        line: note.line,
        // An answer cut short is still worth keeping.
        drop: () => close(voice.length > 0),
        on: (m: LiveServerMessage) => {
          const sc = m.serverContent;
          if (!sc) return;
          if (sc.inputTranscription?.text) on.heard((heard += sc.inputTranscription.text).trim());
          for (const part of sc.modelTurn?.parts ?? []) {
            if (!part.inlineData?.data || !part.inlineData.mimeType?.startsWith("audio/pcm")) continue;
            if (!voice.length) {
              if (waiting.current) clearTimeout(waiting.current);
              on.start();
              setPlaying(id);
            }
            const samples = pcmBase64ToFloat(part.inlineData.data);
            voice.push(samples);
            player.current?.push(samples);
          }
          if (sc.outputTranscription?.text) on.said((text += sc.outputTranscription.text).trim());
          if (sc.turnComplete && voice.length) close(true);
        },
      };
      route.current = mine;
      waiting.current = setTimeout(() => close(voice.length > 0), ANSWER_TIMEOUT_MS);
      const line = await note.line;
      if (route.current !== mine) return line?.close();
      if (!line) return close(false);
      open.current = line;
      const s = line.session;
      s.sendRealtimeInput({ activityStart: {} });
      for (let i = 0; i < note.samples.length; i += LIVE_IN_RATE)
        s.sendRealtimeInput({ audio: { data: floatToPcmBase64(note.samples.subarray(i, i + LIVE_IN_RATE)), mimeType: `audio/pcm;rate=${LIVE_IN_RATE}` } });
      s.sendRealtimeInput({ activityEnd: {} });
    },
    [dropAnswer],
  );

  /** Plays a message kept in memory. */
  const play = useCallback(
    (id: string, samples: Float32Array<ArrayBuffer>, rate = OUT_RATE) => {
      stopPlaying();
      audio().player.push(samples, rate);
      setPlaying(id);
    },
    [audio, stopPlaying],
  );

  const clearProblem = useCallback(() => setProblem(null), []);
  return { recording, levels, secs, problem, playing, record, cancel, finish, send, play, stopPlaying, dropAnswer, clearProblem };
}
