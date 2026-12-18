"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SELF_VIEW, zoomOut } from "@/features/speak/lib/camera";
import type { LiveServerMessage } from "@google/genai";
import { tapMic, VOICE_CAPTURE, VoicePlayer } from "@/features/speak/lib/audio";
import { closed, emptyLog, finalTurns, heard, said, type CallLog } from "@/features/speak/lib/call-log";
import { floatToPcmBase64, LIVE_IN_RATE, LIVE_MAX_MINUTES, pcmBase64ToFloat } from "@/features/speak/lib/live";
import { LiveError, openLine, type LiveAsk, type LiveLine } from "@/features/speak/lib/live-client";
import type { CallLine } from "@/features/speak/lib/thread";
import { sfx } from "@/shared/lib/sfx";

/** off → asking (for the mic) → ringing → live. "failed" shows why, until it is closed or tried again. */
export type CallPhase = "off" | "asking" | "ringing" | "live" | "failed";
/** Whose moment it is, from what can be heard. */
export type Floor = "miu" | "learner" | "thinking" | "quiet";
export type CallEnd = { secs: number; turns: CallLine[]; reason: "hung-up" | "dropped" | "time" };

const RING_EVERY_MS = 2_200;
const MIN_RING_MS = 1_600;
const ANSWER_TIMEOUT_MS = 15_000;
const SPEAKING_LEVEL = 0.09;
/** Hang up a little before the line itself runs out. */
const MAX_SECS = LIVE_MAX_MINUTES * 60 - 30;

type Call = {
  ac: AudioContext;
  player: VoicePlayer;
  stream: MediaStream;
  line: LiveLine | null;
  untap: (() => void) | null;
  ring: ReturnType<typeof setInterval> | null;
  clock: ReturnType<typeof setInterval> | null;
  wait: ReturnType<typeof setTimeout> | null;
  wake: WakeLockSentinel | null;
  startedAt: number;
  log: CallLog;
  /** When the learner was last heard, and whether Miu has answered since. */
  spokeAt: number;
  owed: boolean;
};

/**
 * A one-to-one call with Miu. The microphone stays open the whole time and Gemini hears for itself when
 * the learner has finished, so there is nothing to press; talking over Miu makes it stop and listen.
 */
export function useVideoCall(onEnd: (end: CallEnd) => void) {
  const [phase, setPhase] = useState<CallPhase>("off");
  const [problem, setProblem] = useState<string | null>(null);
  const [floor, setFloor] = useState<Floor>("quiet");
  const [turns, setTurns] = useState<CallLine[]>([]);
  const [secs, setSecs] = useState(0);
  const [muted, setMuted] = useState(false);
  const [camera, setCamera] = useState<MediaStream | null>(null);
  const call = useRef<Call | null>(null);
  const cam = useRef<MediaStream | null>(null);
  const micLevel = useRef(0);
  const ended = useRef(onEnd);
  // Bumped by every start and every ending, so an answer to an old permission or connection is ignored.
  const run = useRef(0);

  useEffect(() => {
    ended.current = onEnd;
  }, [onEnd]);

  const stopCamera = useCallback(() => {
    cam.current?.getTracks().forEach((t) => t.stop());
    cam.current = null;
    setCamera(null);
  }, []);

  /** Lets go of everything the call was using. */
  const release = useCallback(() => {
    run.current++;
    stopCamera();
    micLevel.current = 0;
    const c = call.current;
    call.current = null;
    if (!c) return null;
    if (c.ring) clearInterval(c.ring);
    if (c.clock) clearInterval(c.clock);
    if (c.wait) clearTimeout(c.wait);
    c.untap?.();
    c.stream.getTracks().forEach((t) => t.stop());
    c.player.stop();
    c.line?.close();
    void c.wake?.release().catch(() => {});
    void c.ac.close().catch(() => {});
    return c;
  }, [stopCamera]);

  useEffect(() => () => void release(), [release]);

  const end = useCallback(
    (reason: CallEnd["reason"]) => {
      const c = release();
      setPhase("off");
      if (!c?.startedAt) return;
      sfx.hangUp();
      ended.current({ secs: Math.round((performance.now() - c.startedAt) / 1000), turns: finalTurns(c.log), reason });
    },
    [release],
  );

  const fail = useCallback(
    (why: string) => {
      release();
      setProblem(why);
      setPhase("failed");
    },
    [release],
  );

  /** Must run from a tap, so the browser lets the page play sound. */
  const start = useCallback(
    async (ask: Omit<LiveAsk, "kind">) => {
      release();
      const mine = run.current;
      const stale = () => run.current !== mine;
      setProblem(null);
      setTurns([]);
      setSecs(0);
      setMuted(false);
      setFloor("quiet");
      setPhase("asking");
      const ac = new AudioContext();
      void ac.resume().catch(() => {});

      const media = navigator.mediaDevices;
      let stream: MediaStream;
      try {
        if (!media?.getUserMedia) throw new DOMException("", "NotSupportedError");
        // One question for both; a call without a camera is still a call.
        stream = await media
          .getUserMedia({ audio: VOICE_CAPTURE, video: SELF_VIEW })
          .catch(() => media.getUserMedia({ audio: VOICE_CAPTURE }));
      } catch (e) {
        void ac.close().catch(() => {});
        if (stale()) return;
        const name = (e as DOMException)?.name;
        return fail(
          name === "NotAllowedError"
            ? "Bạn chưa cho phép dùng micro nên Miu không nghe được. Bật quyền micro trên thanh địa chỉ rồi gọi lại."
            : name === "NotSupportedError"
              ? "Trình duyệt này chưa gọi được. Bạn mở bằng Chrome, Edge hoặc Safari nhé."
              : "Không mở được micro. Bạn kiểm tra thiết bị rồi gọi lại nhé.",
        );
      }
      if (stale()) {
        stream.getTracks().forEach((t) => t.stop());
        return void ac.close().catch(() => {});
      }
      const video = stream.getVideoTracks();
      if (video.length) {
        video.forEach((t) => stream.removeTrack(t));
        zoomOut(video[0]);
        cam.current = new MediaStream(video);
        setCamera(cam.current);
      }

      const settle = () => {
        const c = call.current;
        if (c && !c.player.playing) setFloor((f) => (f === "miu" ? "quiet" : f));
      };
      const c: Call = {
        ac,
        player: new VoicePlayer(ac, settle),
        stream,
        line: null,
        untap: null,
        ring: null,
        clock: null,
        wait: null,
        wake: null,
        startedAt: 0,
        log: emptyLog,
        spokeAt: 0,
        owed: false,
      };
      call.current = c;
      setPhase("ringing");
      sfx.ring();
      c.ring = setInterval(() => sfx.ring(), RING_EVERY_MS);
      const rangAt = performance.now();

      const write = (next: CallLog) => {
        if (next === c.log) return;
        c.log = next;
        setTurns(next.turns);
      };
      const onMessage = (m: LiveServerMessage) => {
        const sc = m.serverContent;
        if (!sc || call.current !== c) return;
        if (sc.interrupted) {
          c.player.stop();
          write(closed(c.log));
          setFloor("learner");
        }
        if (sc.inputTranscription?.text) write(heard(c.log, sc.inputTranscription.text));
        for (const part of sc.modelTurn?.parts ?? []) {
          if (!part.inlineData?.data || !part.inlineData.mimeType?.startsWith("audio/pcm")) continue;
          if (c.wait) clearTimeout(c.wait);
          c.wait = null;
          c.owed = false;
          c.player.push(pcmBase64ToFloat(part.inlineData.data));
          setFloor("miu");
        }
        if (sc.outputTranscription?.text) write(said(c.log, sc.outputTranscription.text));
        if (sc.turnComplete) write(closed(c.log));
      };

      try {
        const line = await openLine({ ...ask, kind: "call" }, onMessage, () => {
          if (call.current !== c) return;
          if (c.startedAt) end("dropped");
          else fail("Đường truyền bị ngắt. Bạn gọi lại nhé.");
        });
        if (stale()) return line.close();
        c.line = line;
        // Answering on the first instant would not feel like a call.
        await new Promise((r) => setTimeout(r, Math.max(0, MIN_RING_MS - (performance.now() - rangAt))));
        if (stale()) return;
        const untap = await tapMic(ac, stream, (samples, level) => {
          if (call.current !== c) return;
          micLevel.current = level;
          line.session.sendRealtimeInput({ audio: { data: floatToPcmBase64(samples), mimeType: `audio/pcm;rate=${LIVE_IN_RATE}` } });
          const now = performance.now();
          if (c.player.playing) return;
          if (level > SPEAKING_LEVEL) {
            c.spokeAt = now;
            c.owed = true;
            setFloor("learner");
          } else if (c.spokeAt && now - c.spokeAt > 900) {
            // Nothing heard for a while: either Miu owes an answer, or it was only a noise.
            setFloor(c.owed && now - c.spokeAt < 6_000 ? "thinking" : "quiet");
          }
        });
        if (stale()) return untap();
        c.untap = untap;
      } catch (e) {
        if (stale()) return;
        console.error("[call]", e);
        return fail(e instanceof LiveError ? e.message : "Miu đang bận máy. Bạn gọi lại sau một chút nhé.");
      }

      if (c.ring) clearInterval(c.ring);
      c.ring = null;
      c.startedAt = performance.now();
      c.clock = setInterval(() => {
        const s = Math.floor((performance.now() - c.startedAt) / 1000);
        setSecs(s);
        if (s >= MAX_SECS) end("time");
      }, 500);
      c.wait = setTimeout(() => fail("Miu chưa trả lời được. Bạn gọi lại sau một chút nhé."), ANSWER_TIMEOUT_MS);
      setPhase("live");
      c.line.session.sendRealtimeInput({ text: "(The call has started.)" });
      // Nobody touches the screen during a call, so it must not go to sleep.
      const wake = await navigator.wakeLock?.request("screen").catch(() => null);
      if (call.current === c) c.wake = wake ?? null;
      else void wake?.release().catch(() => {});
    },
    [end, fail, release],
  );

  const toggleMute = useCallback(() => {
    const c = call.current;
    if (!c) return;
    const off = c.stream.getAudioTracks().some((t) => t.enabled);
    // A disabled track still sends silence, which also tells Miu the line is finished.
    c.stream.getAudioTracks().forEach((t) => (t.enabled = !off));
    setMuted(off);
  }, []);

  const toggleCamera = useCallback(async () => {
    if (cam.current) return stopCamera();
    const mine = run.current;
    const s = await navigator.mediaDevices.getUserMedia({ video: SELF_VIEW }).catch(() => null);
    if (!s) return;
    if (run.current !== mine || cam.current) return s.getTracks().forEach((t) => t.stop());
    zoomOut(s.getVideoTracks()[0]);
    cam.current = s;
    setCamera(s);
  }, [stopCamera]);

  /** How loud Miu's voice is at this instant, 0..1, for moving its mouth. */
  const voiceLevel = useCallback(() => call.current?.player.level() ?? 0, []);

  return { phase, problem, floor, turns, secs, muted, camera, micLevel, start, hangUp: end, toggleMute, toggleCamera, voiceLevel };
}
export type VideoCallState = ReturnType<typeof useVideoCall>;
