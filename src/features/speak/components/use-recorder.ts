"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const BARS = 28;
export const MAX_RECORD_SECONDS = 30;

function pickMime() {
  if (typeof MediaRecorder === "undefined") return "";
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
}

export type RecorderError = "unsupported" | "denied" | "failed";

/** Records the microphone and exposes live volume bars for a waveform. */
export function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [levels, setLevels] = useState<number[]>(() => new Array(BARS).fill(0));
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<RecorderError | null>(null);

  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const raf = useRef(0);
  const chunks = useRef<Blob[]>([]);
  const resolver = useRef<((b: Blob | null) => void) | null>(null);
  const dropped = useRef(false);
  const autoStop = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  const cleanup = useCallback(() => {
    cancelAnimationFrame(raf.current);
    if (autoStop.current) clearTimeout(autoStop.current);
    if (tick.current) clearInterval(tick.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    void ctx.current?.close().catch(() => {});
    ctx.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const stop = useCallback(() => {
    const r = rec.current;
    if (r && r.state !== "inactive") r.stop();
    else resolver.current?.(null);
  }, []);

  /** Stops and throws the recording away: the promise from start() resolves with null. */
  const cancel = useCallback(() => {
    dropped.current = true;
    stop();
  }, [stop]);

  /** Starts recording; the promise resolves with the audio when stop() is called (or after 30s). */
  const start = useCallback(async (): Promise<Blob | null> => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("unsupported");
      return null;
    }
    let s: MediaStream;
    try {
      // One channel is all speech needs; it keeps the upload small.
      s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    } catch (e) {
      setError((e as DOMException)?.name === "NotAllowedError" ? "denied" : "failed");
      return null;
    }
    stream.current = s;

    // Live waveform from an analyser node.
    try {
      const ac = new AudioContext();
      ctx.current = ac;
      const analyser = ac.createAnalyser();
      analyser.fftSize = 256;
      ac.createMediaStreamSource(s).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      let last = 0;
      const loop = (t: number) => {
        raf.current = requestAnimationFrame(loop);
        if (t - last < 50) return;
        last = t;
        analyser.getByteFrequencyData(data);
        const step = Math.floor(data.length / BARS);
        setLevels(Array.from({ length: BARS }, (_, i) => Math.min(1, (data[i * step] ?? 0) / 200)));
      };
      raf.current = requestAnimationFrame(loop);
    } catch {
      // Waveform is decorative; recording still works.
    }

    const mime = pickMime();
    // 24 kbps is plenty for a voice (and for judging pronunciation) and uploads several times faster than the default.
    const r = new MediaRecorder(s, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 24_000 });
    rec.current = r;
    chunks.current = [];
    dropped.current = false;
    r.ondataavailable = (e) => e.data.size > 0 && chunks.current.push(e.data);

    const done = new Promise<Blob | null>((resolve) => {
      resolver.current = resolve;
      r.onstop = () => {
        cleanup();
        setRecording(false);
        setLevels(new Array(BARS).fill(0));
        const blob = new Blob(chunks.current, { type: r.mimeType || mime || "audio/webm" });
        resolve(blob.size > 0 && !dropped.current ? blob : null);
      };
    });

    r.start(250);
    setRecording(true);
    setSeconds(0);
    const startedAt = performance.now();
    tick.current = setInterval(() => setSeconds(Math.floor((performance.now() - startedAt) / 1000)), 250);
    autoStop.current = setTimeout(stop, MAX_RECORD_SECONDS * 1000);
    return done;
  }, [cleanup, stop]);

  return { recording, levels, seconds, error, start, stop, cancel };
}
