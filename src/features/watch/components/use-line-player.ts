"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { YouTubeEvent, YouTubePlayer } from "react-youtube";
import { activeLineIndex, type SubtitleLine } from "@/features/watch/lib/subtitles";
import { speak, stopSpeaking, voiceForSpeaker } from "@/shared/lib/speech";

export type PlayerSource = "youtube" | "story";

export type LinePlayer = ReturnType<typeof useLinePlayer>;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * One interface over two very different players: a YouTube iframe (time based)
 * and a narrated story read line by line with the browser's voices.
 */
export function useLinePlayer({
  lines,
  source,
  onFinish,
}: {
  lines: SubtitleLine[];
  source: PlayerSource;
  onFinish?: () => void;
}) {
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [rate, setRateState] = useState(1);
  const [loop, setLoopState] = useState(false);
  const [ytReady, setYtReady] = useState(false);
  const [reached, setReached] = useState(0);

  const yt = useRef<YouTubePlayer | null>(null);
  const indexRef = useRef(-1);
  const rateRef = useRef(1);
  const loopRef = useRef(false);
  const stopAt = useRef<number | null>(null);
  const runId = useRef(0);
  const finishRef = useRef(onFinish);
  useEffect(() => {
    finishRef.current = onFinish;
  }, [onFinish]);

  const cast = useMemo(() => [...new Set(lines.map((l) => l.speaker).filter((s): s is string => !!s))], [lines]);

  const mark = useCallback((i: number) => {
    indexRef.current = i;
    setIndex(i);
    setReached((m) => Math.max(m, i + 1));
  }, []);

  // ---- Story engine: speak lines one after another. ----
  const runStory = useCallback(
    async (start: number, once: boolean) => {
      const id = ++runId.current;
      setPlaying(true);
      let i = start;
      while (i < lines.length && id === runId.current) {
        mark(i);
        const voice = voiceForSpeaker(lines[i].speaker, cast);
        await speak(lines[i].en, { rate: 0.92 * rateRef.current, ...voice });
        if (id !== runId.current) return;
        await wait(once ? 0 : 500);
        if (id !== runId.current) return;
        if (once) break;
        if (!loopRef.current) i++;
      }
      if (id !== runId.current) return;
      setPlaying(false);
      if (i >= lines.length) finishRef.current?.();
    },
    [cast, lines, mark],
  );

  const stopStory = useCallback(() => {
    runId.current++;
    stopSpeaking();
    setPlaying(false);
  }, []);

  // ---- YouTube engine: poll the current time while playing. ----
  useEffect(() => {
    if (source !== "youtube" || !playing) return;
    const timer = setInterval(async () => {
      const p = yt.current;
      if (!p) return;
      const now = await p.getCurrentTime();
      const i = indexRef.current;
      if (stopAt.current !== null && now >= stopAt.current - 0.08) {
        stopAt.current = null;
        void p.pauseVideo();
        return;
      }
      if (loopRef.current && i >= 0 && now >= lines[i].end - 0.08) {
        void p.seekTo(lines[i].start, true);
        return;
      }
      const next = activeLineIndex(lines, now);
      if (next >= 0 && next !== i) mark(next);
    }, 150);
    return () => clearInterval(timer);
  }, [source, playing, lines, mark]);

  useEffect(
    () => () => {
      runId.current++;
      stopSpeaking();
    },
    [],
  );

  const playLine = useCallback(
    (i: number, opts: { once?: boolean } = {}) => {
      const target = Math.max(0, Math.min(lines.length - 1, i));
      if (source === "story") {
        stopSpeaking();
        void runStory(target, !!opts.once);
        return;
      }
      const p = yt.current;
      if (!p) return;
      stopAt.current = opts.once ? lines[target].end : null;
      mark(target);
      void p.seekTo(lines[target].start, true);
      void p.playVideo();
    },
    [lines, mark, runStory, source],
  );

  const pause = useCallback(() => {
    if (source === "story") stopStory();
    else void yt.current?.pauseVideo();
  }, [source, stopStory]);

  const play = useCallback(() => {
    const i = indexRef.current;
    if (source === "story") {
      // Resume from the current line; start over after the last one.
      void runStory(i < 0 || i >= lines.length - 1 ? 0 : i, false);
      return;
    }
    stopAt.current = null;
    if (i < 0) playLine(0);
    else void yt.current?.playVideo();
  }, [lines.length, playLine, runStory, source]);

  const toggle = useCallback(() => (playing ? pause() : play()), [pause, play, playing]);

  const setRate = useCallback((r: number) => {
    rateRef.current = r;
    setRateState(r);
    void yt.current?.setPlaybackRate(r);
  }, []);

  const setLoop = useCallback((v: boolean) => {
    loopRef.current = v;
    setLoopState(v);
  }, []);

  const youtubeProps = {
    onReady: (e: YouTubeEvent) => {
      yt.current = e.target;
      setYtReady(true);
    },
    onStateChange: (e: YouTubeEvent<number>) => {
      if (e.data === 1) setPlaying(true);
      else if (e.data === 2 || e.data === 0) setPlaying(false);
      if (e.data === 0) finishRef.current?.();
    },
  };

  return {
    index,
    playing,
    rate,
    loop,
    reached,
    cast,
    ready: source === "story" || ytReady,
    play,
    pause,
    toggle,
    playLine,
    next: () => playLine(index + 1),
    prev: () => playLine(index - 1),
    repeat: () => playLine(Math.max(0, index), { once: true }),
    setRate,
    setLoop,
    youtubeProps,
  };
}
