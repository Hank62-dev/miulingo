"use client";

import { useUser } from "@/features/shell/components/store-hydrator";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, ChevronDown, Flag, Keyboard, Languages, Lightbulb, Loader2, MessagesSquare, Mic, PartyPopper, PhoneOff, RotateCcw, Send, Square, Video, Volume2, X } from "lucide-react";
import { CallStage, CallTimer, FeedbackBody, useTranslation, type Speaking } from "./call-stage";
import { ScenarioIcon } from "@/shared/ui/icons";
import { saveAiSession } from "@/features/speak/actions";
import { Mascot } from "@/features/mascot/components/mascot";
import type { MascotMood } from "@/features/mascot/lib/mascot-data";
import { Button, buttonClass } from "@/shared/ui/button";
import { GameResult, useGameFinish } from "@/features/progress/components/game-shell";
import { LevelBadge } from "@/shared/ui/badge";
import { MAX_TURNS, type ChatTurn, type Hint, type Scenario, type TurnFeedback } from "@/features/speak/lib/scenarios";
import { speak, stopSpeaking } from "@/shared/lib/speech";
import { sfx } from "@/shared/lib/sfx";
import { cn } from "@/shared/lib/utils";
import { floatToWav, LIVE_IN_RATE, LIVE_VOICES } from "@/features/speak/lib/live";
import { useLiveCall, type LivePhase } from "./use-live-call";
import { MAX_RECORD_SECONDS, useRecorder } from "./use-recorder";

type Status = "intro" | "connecting" | "idle" | "recording" | "thinking" | "ai-speaking" | "ended";

const LIVE_STATUS: Record<LivePhase, Status> = {
  off: "idle",
  connecting: "connecting",
  idle: "idle",
  recording: "recording",
  thinking: "thinking",
  talking: "ai-speaking",
};

/** How many past lines go along with a request; the server looks at fewer. */
const HISTORY_SENT = 20;
const historyOf = (turns: ChatTurn[]) =>
  JSON.stringify(turns.filter((t) => t.en.trim()).slice(-HISTORY_SENT).map(({ role, en }) => ({ role, en: en.slice(0, 800) })));

const MIC_ERRORS = {
  unsupported: "Trình duyệt này không hỗ trợ ghi âm. Hãy dùng Chrome/Edge hoặc gõ câu trả lời.",
  denied: "Bạn chưa cho phép dùng micro. Bật quyền micro trên thanh địa chỉ rồi thử lại, hoặc gõ câu trả lời.",
  failed: "Không mở được micro. Kiểm tra thiết bị rồi thử lại.",
};

function scoreTone(s: number) {
  return s >= 85 ? "bg-success text-white" : s >= 65 ? "bg-gold text-obsidian" : "bg-danger text-white";
}

export function SpeakingRoom({ scenario, aiReady }: { scenario: Scenario; aiReady: boolean }) {
  const mascot = useUser()?.mascot;
  const [ownStatus, setStatus] = useState<Status>("intro");
  // Miu normally hears and speaks through Gemini Live; "classic" (record, send, read aloud by the
  // browser) takes over when a Live line cannot be had.
  const [engine, setEngine] = useState<"live" | "classic">("classic");
  const live = useLiveCall();
  const status: Status = engine === "live" && ownStatus !== "intro" && ownStatus !== "ended" ? LIVE_STATUS[live.phase] : ownStatus;
  const [voice, setVoice] = useState<string>(() => {
    try {
      const saved = localStorage.getItem("pl-live-voice");
      return LIVE_VOICES.find((v) => v.id === saved)?.id ?? LIVE_VOICES[0].id;
    } catch {
      return LIVE_VOICES[0].id;
    }
  });
  function pickVoice(id: string) {
    setVoice(id);
    try {
      localStorage.setItem("pl-live-voice", id);
    } catch {}
  }
  const micAsk = useMicNotYetAllowed();
  const [messages, setMessages] = useState<ChatTurn[]>([{ role: "ai", en: scenario.opening.en, vi: scenario.opening.vi }]);
  const [missionDone, setMissionDone] = useState<number[]>([]);
  const [hints, setHints] = useState<Hint[] | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [finishedByAi, setFinishedByAi] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const recorder = useRecorder();
  const { result, finish, reset } = useGameFinish("ai_session", scenario.id);
  // Two ways to see the same conversation: face to face ("call") or as messages ("chat"). Remembered.
  const [view, setView] = useState<"call" | "chat">(() => {
    try {
      return localStorage.getItem("pl-speak-view") === "chat" ? "chat" : "call";
    } catch {
      return "call";
    }
  });
  const switchView = () =>
    setView((v) => {
      const next = v === "call" ? "chat" : "call";
      try {
        localStorage.setItem("pl-speak-view", next);
      } catch {}
      return next;
    });
  const [callStart, setCallStart] = useState<number | null>(null);
  const [speaking, setSpeaking] = useState<Speaking | null>(null);
  const [showMissions, setShowMissions] = useState(() => {
    try {
      return localStorage.getItem("pl-speak-missions") !== "0";
    } catch {
      return true;
    }
  });

  function toggleMissions() {
    setShowMissions((v) => {
      try {
        localStorage.setItem("pl-speak-missions", v ? "0" : "1");
      } catch {}
      return !v;
    });
  }

  const userTurns = messages.filter((m) => m.role === "user" && m.feedback);
  const avgScore = userTurns.length
    ? Math.round(userTurns.reduce((a, m) => a + (m.feedback?.score ?? 0), 0) / userTurns.length)
    : 0;
  const turnLimitReached = userTurns.length >= MAX_TURNS;

  // Keep the newest line in view. Scrolling to the very bottom of the page puts the sticky controls
  // back in their own place below the conversation, so they never cover the last line. Only new
  // content scrolls: pressing the mic doesn't, and marks arriving later don't pull the learner
  // back down if they have scrolled up to read.
  const seen = useRef({ count: messages.length, hints: false });
  useEffect(() => {
    const grew = messages.length > seen.current.count || (Boolean(hints) && !seen.current.hints);
    seen.current = { count: messages.length, hints: Boolean(hints) };
    if (view !== "chat" || (messages.length <= 1 && !hints)) return;
    const doc = document.documentElement;
    const nearBottom = doc.scrollHeight - (window.scrollY + window.innerHeight) < 320;
    if (!grew && !nearBottom) return;
    // Wait a frame so the new bubble has its height.
    const id = requestAnimationFrame(() => window.scrollTo({ top: doc.scrollHeight, behavior: "smooth" }));
    return () => cancelAnimationFrame(id);
  }, [messages, hints, view]);

  useEffect(() => () => stopSpeaking(), []);

  async function say(text: string) {
    setStatus("ai-speaking");
    setSpeaking({ text, char: 0, start: performance.now(), boundary: false });
    await speak(text, {
      rate: 0.95,
      onWord: (char) => setSpeaking((s) => (s && s.text === text ? { ...s, char, boundary: true } : s)),
    });
    setSpeaking((s) => (s?.text === text ? null : s));
    setStatus((s) => (s === "ai-speaking" ? "idle" : s));
  }

  // Bumped on restart, so a late answer from an old conversation is ignored.
  const run = useRef(0);

  async function begin() {
    sfx.pop();
    setCallStart(Date.now());
    if (!aiReady) return void say(scenario.opening.en);
    setStatus("idle");
    setEngine("live");
    const opened = await live.begin({
      voice,
      scenarioId: scenario.id,
      // The first line is already on screen; its words light up with the voice.
      opening: {
        start: () => {
          const line: Speaking = { text: scenario.opening.en, char: 0, start: performance.now(), boundary: false };
          setSpeaking(line);
          setTimeout(() => setSpeaking((now) => (now === line ? null : now)), line.text.length * 80 + 1000);
        },
      },
      onDrop: () => {
        setEngine("classic");
        setStatus("idle");
        setError("Đường truyền giọng AI bị ngắt, Miu chuyển sang giọng máy. Bạn cứ nói tiếp nhé.");
      },
    });
    if (opened !== "failed") return;
    setEngine("classic");
    setError("Giọng AI đang bận nên Miu dùng tạm giọng máy.");
    void say(scenario.opening.en);
  }

  // Missions done before the latest line, put back if that line is said again.
  const missionsBefore = useRef<number[]>([]);

  /** The conversation before a new line. `redo` drops the latest exchange, which the new line replaces. */
  function pastFor(redo: boolean) {
    const past = redo ? messages.slice(0, messages.findLastIndex((m) => m.role === "user")) : messages;
    if (redo) {
      run.current++; // marks still on their way belong to the replaced line
      setMissionDone(missionsBefore.current);
      setFinishedByAi(false);
    } else {
      missionsBefore.current = missionDone;
    }
    setError(null);
    live.clearError();
    setHints(null);
    return past;
  }

  /** Sends a line to Miu on the Live call; the coach marks it at the same time, from the same recording. */
  function sendLive(input: { samples: Float32Array } | { text: string }, redo = false) {
    const past = pastFor(redo);
    const at = past.length;
    const mine = run.current;
    let marked = false;
    const typed = "text" in input ? input.text : "";
    setMessages((m) => [...m.slice(0, at), { role: "user", en: typed, checking: true }]);
    const patch = (change: Partial<ChatTurn>) => setMessages((m) => m.map((t, k) => (k === at ? { ...t, ...change } : t)));

    const on = {
      heard: (text: string) => {
        // The coach's own transcript is the one its marks refer to, so it has the last word.
        if (run.current === mine && !marked && !typed) patch({ en: text });
      },
      said: (text: string) => {
        if (run.current === mine) setMessages((m) => [...m.slice(0, at + 1), { ...m[at + 1], role: "ai", en: text }]);
      },
      failed: () => {
        if (run.current !== mine) return;
        run.current++;
        setMessages((m) => m.slice(0, at));
        setError("Miu chưa trả lời được, bạn nói lại câu vừa rồi nhé.");
      },
    };
    if ("text" in input) live.sendText(input.text, on);
    else live.sendAudio(input.samples, on);

    const fd = new FormData();
    fd.set("scenarioId", scenario.id);
    fd.set("mode", "mark");
    fd.set("history", historyOf(past));
    if ("text" in input) fd.set("text", input.text);
    else fd.set("audio", floatToWav(input.samples, LIVE_IN_RATE), "line.wav");
    void (async () => {
      try {
        const r = await fetch("/api/speak", { method: "POST", body: fd });
        const data = (await r.json()) as { transcript: string; feedback: TurnFeedback; mission_done: number[]; left: number | null; error?: string };
        if (run.current !== mine) return;
        if (!r.ok) throw new Error(data.error);
        if (typeof data.left === "number") setLeft(data.left);
        if (!data.transcript) return patch({ checking: false }); // silence: nothing to mark
        marked = true;
        patch({ en: typed || data.transcript, feedback: data.feedback, checking: false });
        setMissionDone((d) => [...new Set([...d, ...data.mission_done])]);
        if (data.feedback.score >= 85) sfx.correct();
      } catch (e) {
        console.warn("[speak] marks failed", e);
        if (run.current === mine) patch({ checking: false });
      }
    })();
  }

  /** Vietnamese for one of Miu's lines, fetched when asked for (Live answers come without it). */
  async function translate(index: number) {
    const line = messages[index]?.en;
    if (!line) return;
    const mine = run.current;
    const fd = new FormData();
    fd.set("scenarioId", scenario.id);
    fd.set("mode", "translate");
    fd.set("history", historyOf([messages[index]]));
    fd.set("text", line);
    try {
      const r = await fetch("/api/speak", { method: "POST", body: fd });
      const data = (await r.json()) as { vi?: string; error?: string };
      if (!r.ok || !data.vi) throw new Error(data.error ?? "Chưa dịch được, bạn thử lại nhé.");
      if (run.current === mine) setMessages((m) => m.map((t, k) => (k === index && t.en === line ? { ...t, vi: data.vi } : t)));
    } catch (e) {
      if (run.current === mine) setError(e instanceof Error ? e.message : "Chưa dịch được, bạn thử lại nhé.");
    }
  }

  /** Sends a line the classic way. `redo` replaces the latest exchange instead of adding a new one. */
  async function send(input: { audio?: Blob; text?: string }, redo = false) {
    const past = pastFor(redo);
    setStatus("thinking");
    const at = past.length; // where the learner's line goes
    const placeholder: ChatTurn = { role: "user", en: input.text ?? "" };
    setMessages((m) => [...m.slice(0, at), placeholder]);

    const fd = new FormData();
    fd.set("scenarioId", scenario.id);
    fd.set("mode", "reply");
    fd.set("history", historyOf(past));
    if (input.audio) fd.set("audio", input.audio, "reply.webm");
    if (input.text) fd.set("text", input.text);

    const mine = run.current;
    let shown = false;
    let heard = "";
    const startedAt = performance.now();

    // Miu's answer is shown and spoken the moment it arrives; translation and marks follow.
    const show = (transcript: string, reply: string) => {
      shown = true;
      heard = transcript.trim();
      if (process.env.NODE_ENV !== "production") console.info(`[speak] answer after ${Math.round(performance.now() - startedAt)}ms`);
      if (!heard) {
        setMessages((m) => [...m.slice(0, at), { role: "ai", en: reply }]);
        sfx.wrong();
      } else {
        setMessages((m) => [...m.slice(0, at), { role: "user", en: heard, checking: true }, { role: "ai", en: reply }]);
      }
      void say(reply);
    };
    const patch = (index: number, change: Partial<ChatTurn>) =>
      setMessages((m) => m.map((t, k) => (k === index ? { ...t, ...change } : t)));

    type Event =
      | { t: "say"; transcript: string; reply: string }
      | { t: "reply"; transcript: string; reply: string; reply_vi: string; mission_done: number[]; finished: boolean; left: number | null }
      | { t: "feedback"; feedback: TurnFeedback }
      | { t: "feedback_error" }
      | { t: "error"; error: string };

    const handle = (e: Event) => {
      if (run.current !== mine) return;
      if (e.t === "say") {
        if (!shown) show(e.transcript, e.reply);
      } else if (e.t === "reply") {
        if (!shown) show(e.transcript, e.reply);
        patch(heard ? at + 1 : at, { vi: e.reply_vi });
        if (typeof e.left === "number") setLeft(e.left);
        if (heard) setMissionDone((d) => [...new Set([...d, ...e.mission_done])]);
        if (heard && e.finished) setFinishedByAi(true);
      } else if (e.t === "feedback") {
        patch(at, { feedback: e.feedback, checking: false });
        if (e.feedback.score >= 85) sfx.correct();
        if (process.env.NODE_ENV !== "production") console.info(`[speak] marks after ${Math.round(performance.now() - startedAt)}ms`);
      } else if (e.t === "feedback_error") {
        patch(at, { checking: false });
      } else {
        throw new Error(e.error);
      }
    };

    try {
      const r = await fetch("/api/speak", { method: "POST", body: fd });
      if (!r.ok || !r.body || !r.headers.get("content-type")?.includes("ndjson")) {
        const data = (await r.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Có lỗi xảy ra.");
      }
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (value) buffer += value;
        let nl: number;
        while ((nl = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (line) handle(JSON.parse(line) as Event);
        }
        if (done) break;
      }
      if (!shown) throw new Error("Miu AI chưa trả lời được, thử lại nhé.");
    } catch (e) {
      if (run.current !== mine) return;
      if (!shown) {
        setMessages((m) => m.slice(0, at));
        setStatus("idle");
      } else if (heard) {
        patch(at, { checking: false });
      }
      setError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
    }
  }

  // Whether the take being recorded on the Live call replaces the latest line.
  const redoing = useRef(false);
  async function sendTake() {
    const samples = await live.finishTake();
    if (samples) sendLive({ samples }, redoing.current);
  }

  async function toggleMic() {
    if (engine === "live") {
      if (status === "recording") void sendTake();
      else void record();
      return;
    }
    if (status === "recording") {
      recorder.stop();
      return;
    }
    await record();
  }

  // Set by "Nói lại" while recording: drop this take and start a fresh one.
  const again = useRef(false);
  function retake() {
    if (engine === "live") {
      sfx.tick();
      return live.retake(() => void sendTake());
    }
    again.current = true;
    sfx.tick();
    recorder.cancel();
  }

  async function record(redo = false) {
    stopSpeaking();
    setSpeaking(null);
    setError(null);
    if (engine === "live") {
      redoing.current = redo;
      sfx.tick();
      return live.record(() => void sendTake());
    }
    setStatus("recording");
    sfx.tick();
    let blob: Blob | null;
    do {
      again.current = false;
      blob = await recorder.start();
    } while (!blob && again.current);
    if (!blob) {
      setStatus("idle");
      return;
    }
    if (blob.size < 2500) {
      setStatus("idle");
      setError("Đoạn ghi âm quá ngắn, giữ micro lâu hơn một chút nhé.");
      return;
    }
    void send({ audio: blob }, redo);
  }

  async function getHints() {
    setHintLoading(true);
    setError(null);
    const fd = new FormData();
    fd.set("scenarioId", scenario.id);
    fd.set("mode", "hint");
    fd.set("history", historyOf(messages));
    try {
      const r = await fetch("/api/speak", { method: "POST", body: fd });
      const data = (await r.json()) as { hints?: Hint[]; error?: string; left?: number };
      if (!r.ok || !data.hints) throw new Error(data.error ?? "Không lấy được gợi ý.");
      if (typeof data.left === "number") setLeft(data.left);
      setHints(data.hints);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không lấy được gợi ý.");
    } finally {
      setHintLoading(false);
    }
  }

  async function end() {
    stopSpeaking();
    recorder.stop();
    live.hangUp();
    setStatus("ended");
    if (userTurns.length === 0) return;
    void saveAiSession({ scenarioId: scenario.id, messages, overallScore: avgScore });
    void finish(avgScore, 100);
  }

  function restart() {
    run.current++;
    reset();
    setMessages([{ role: "ai", en: scenario.opening.en, vi: scenario.opening.vi }]);
    setMissionDone([]);
    setHints(null);
    setFinishedByAi(false);
    setError(null);
    setSpeaking(null);
    void begin();
  }

  const mood: MascotMood =
    status === "recording"
      ? "listening"
      : status === "thinking" || status === "connecting"
        ? "thinking"
        : status === "ai-speaking"
          ? "talking"
          : status === "intro"
            ? "wave"
            : "idle";

  if (status === "ended") {
    const corrections = userTurns.flatMap((m) => m.feedback?.corrections ?? []);
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        {userTurns.length > 0 ? (
          <GameResult
            score={avgScore}
            total={100}
            result={result}
            title={avgScore >= 85 ? "{ten} nói như người bản xứ!" : avgScore >= 65 ? "{ten} giao tiếp tốt lắm!" : "Cố lên {ten}, tiến bộ rồi!"}
            stats={[
              { label: "Lượt nói", value: userTurns.length },
              { label: "Nhiệm vụ", value: `${missionDone.length}/${scenario.mission.length}` },
            ]}
            onReplay={restart}
            backHref="/speak"
          />
        ) : (
          <div className="card p-8 text-center">
            <p className="font-display text-2xl font-extrabold">Bạn chưa nói câu nào</p>
            <p className="mt-1 text-ink-soft">Thử lại và nói ít nhất một câu để nhận nhận xét nhé.</p>
            <div className="mt-5 flex justify-center gap-3">
              <Link href="/speak" className={buttonClass("secondary", "lg")}>
                Về danh sách
              </Link>
              <Button size="lg" onClick={restart}>
                Thử lại
              </Button>
            </div>
          </div>
        )}
        {corrections.length > 0 && (
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-display text-lg font-extrabold">Những lỗi cần nhớ</p>
              <Link href="/speak/loi-sai" className="text-sm font-bold text-pink hover:underline">
                Đã lưu vào Sổ lỗi sai, luyện lại ngay
              </Link>
            </div>
            <ul className="mt-2 divide-y divide-line">
              {corrections.map((c, i) => (
                <li key={i} className="py-3 text-sm">
                  <span className="text-danger line-through">{c.wrong}</span> → <span className="font-bold text-success">{c.right}</span>
                  <p className="mt-0.5 text-ink-soft">{c.explain_vi}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  const missionCount = `${missionDone.length}/${scenario.mission.length}`;
  const lastAiIndex = messages.findLastIndex((m) => m.role === "ai");
  const lastAi = messages[lastAiIndex] ?? null;
  const lastUserIndex = messages.findLastIndex((m) => m.role === "user");
  // Your line shows on the call while it is the latest exchange (until Miu's next answer is followed by yours).
  const lastUser = lastUserIndex >= 0 ? messages[lastUserIndex] : null;
  const onAir = engine === "live";
  const levels = onAir ? live.levels : recorder.levels;
  const recent = onAir ? levels.slice(-4) : levels;
  const micLevel = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
  const micOpen = onAir || recorder.recording;
  const allMissionsDone = onAir && scenario.mission.length > 0 && missionDone.length === scenario.mission.length;
  const shownError = error ?? (onAir ? live.error : null);

  // The latest line can be said again once Miu has answered it.
  const canRedo = (status === "idle" || status === "ai-speaking") && aiReady && Boolean(lastUser?.en) && lastUserIndex === messages.length - 2;

  const hintList = (
    <AnimatePresence>
      {hints && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-1">
          <p className="flex items-center gap-1.5 text-sm font-extrabold text-ink-soft">
            <Lightbulb className="h-4 w-4 text-gold" /> Bạn có thể nói…
          </p>
          {hints.map((h, i) => (
            <button
              key={i}
              type="button"
              onClick={() => void speak(h.en)}
              className="flex w-full items-start gap-3 rounded-2xl px-2 py-2 text-left hover:bg-gold-soft"
            >
              <Volume2 className="mt-1 h-4 w-4 shrink-0 text-gold" />
              <span>
                <span className="block font-bold">{h.en}</span>
                <span className="block text-sm text-ink-soft">{h.vi}</span>
              </span>
            </button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );

  const finishBanner = (finishedByAi || allMissionsDone || turnLimitReached) && status !== "thinking" && (
    <div className="flex flex-wrap items-center gap-3 border-y-2 border-line py-4">
      <PartyPopper className="h-7 w-7 text-pink" aria-hidden />
      <p className="min-w-0 flex-1 font-bold">
        {finishedByAi || allMissionsDone ? "Bạn đã hoàn thành cuộc hội thoại!" : "Đã đủ số lượt nói cho buổi này."} Xem nhận xét tổng nhé.
      </p>
      <Button size="sm" onClick={end}>
        Xem kết quả
      </Button>
    </div>
  );
  const statusText =
    status === "intro"
      ? "Miu sẽ mở lời trước"
      : status === "connecting"
        ? "Đang nối máy…"
      : status === "recording"
        ? null
        : status === "thinking"
          ? onAir
            ? "Miu đang nghe…"
            : "Miu đang nghe và chấm điểm…"
          : status === "ai-speaking"
            ? "Miu đang nói…"
            : "Bấm micro để nói";

  return (
    // Open layout: the page itself scrolls; the header and the controls stick to the top and bottom.
    // min-h fills the screen between the top bar and the tab bar, so the controls sit right above it.
    <div className="mx-auto flex min-h-[calc(100dvh-154px)] max-w-3xl min-w-0 flex-col max-lg:-mb-12 lg:-mb-12 lg:min-h-[calc(100dvh-138px)]">
      {/* Sticky header: scenario, Miu and the mission list (hide/show, remembered) */}
      <header
        className={cn(
          "sticky top-[66px] z-20 -mx-4 px-4 pb-2 pt-1 lg:-mx-8 lg:px-8",
          // In the call it floats see-through over the page, like the controls; messages need a backing.
          view === "chat" && "bg-bg/85 backdrop-blur-md",
        )}
      >
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/speak"
            className="-ml-2 grid h-10 w-9 shrink-0 place-items-center rounded-xl text-ink-soft hover:bg-ink/5"
            aria-label="Về danh sách tình huống"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          {/* No eye tracking at this size: it is invisible here and trips a motion bug on fast mood changes. */}
          {view === "chat" && <Mascot mood={mood} config={mascot} size={52} className="shrink-0" />}
          <div className="min-w-0 flex-1">
            <h1 className="line-clamp-2 font-display text-base font-extrabold leading-tight sm:text-lg">
              <ScenarioIcon id={scenario.id} className="mr-1 inline h-4 w-4 align-[-2px] text-pink" />
              {scenario.title}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              <LevelBadge level={scenario.level} />
              {view === "call" && <CallTimer start={callStart} />}
            </div>
          </div>
          <button
            type="button"
            onClick={switchView}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface px-3 text-sm font-extrabold text-ink-soft ring-1 ring-line hover:text-ink"
            aria-label={view === "call" ? "Chuyển sang nhắn tin" : "Chuyển sang gọi video"}
            title={view === "call" ? "Xem dạng tin nhắn" : "Xem dạng gọi video"}
          >
            {view === "call" ? <MessagesSquare className="h-4 w-4" /> : <Video className="h-4 w-4" />}
            <span className="max-sm:hidden">{view === "call" ? "Nhắn tin" : "Gọi video"}</span>
          </button>
          <button
            type="button"
            onClick={() => toggleMissions()}
            aria-expanded={showMissions}
            aria-controls="speak-missions"
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-extrabold",
              missionDone.length === scenario.mission.length ? "bg-success-soft text-success" : "bg-pink-faint text-pink",
            )}
          >
            <Flag className="h-4 w-4" />
            <span className="tabular">{missionCount}</span>
            <ChevronDown className={cn("h-4 w-4 transition-transform", showMissions && "rotate-180")} />
          </button>
        </div>
        <AnimatePresence initial={false}>
          {showMissions && (
            <motion.div
              id="speak-missions"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <p className="mt-3 text-xs font-extrabold text-muted">Nhiệm vụ trong buổi này</p>
              <ul className="mt-1.5 space-y-1.5 pb-1 text-sm font-semibold">
                {scenario.mission.map((m, i) => {
                  const ok = missionDone.includes(i);
                  return (
                    <li key={i} className={cn("flex items-start gap-2", ok && "text-ink-soft line-through")}>
                      <span
                        className={cn(
                          "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2",
                          ok ? "border-success bg-success text-white" : "border-line bg-surface",
                        )}
                      >
                        {ok && <Check className="h-3 w-3" strokeWidth={4} />}
                      </span>
                      {m}
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {!aiReady && (
        <p className="mt-3 rounded-xl bg-gold-soft px-3 py-2 text-sm font-semibold">
          Miu AI đang tạm nghỉ nên chưa trả lời được. Bạn vẫn xem được tình huống mẫu.
        </p>
      )}

      {view === "call" ? (
        <div className="flex-1 space-y-4 pb-5">
          <CallStage
            mascot={mascot}
            mood={mood}
            thinking={status === "thinking"}
            recording={status === "recording"}
            level={micLevel}
            // Before the call starts there is no subtitle yet, which leaves room for choosing a voice.
            lastAi={status === "intro" ? null : lastAi}
            waiting={status === "intro"}
            lineKey={lastAiIndex}
            onTranslate={() => translate(lastAiIndex)}
            lastUser={status === "intro" ? null : lastUser}
            speaking={speaking}
            onReplay={(t) => {
              if (onAir) return live.replay();
              stopSpeaking();
              void say(t);
            }}
          />
          {hintList}
          {finishBanner}
        </div>
      ) : (
      /* Conversation: bubbles straight on the page */
      <div className="flex-1 space-y-5 py-5">
        {messages.map((m, i) =>
          m.role === "ai" ? (
            <AiBubble
              key={i}
              turn={m}
              // The latest line is replayed in Miu's own voice; older ones are read by the browser.
              onPlay={() => (onAir && i === lastAiIndex ? live.replay() : void speak(m.en, { rate: 0.95 }))}
              onTranslate={() => translate(i)}
            />
          ) : <UserBubble key={i} turn={m} pending={!m.feedback && status === "thinking" && i === messages.length - 1} />,
        )}
        {status === "thinking" && (
          <div className="flex items-center gap-2 text-sm font-semibold text-muted">
            <Loader2 className="h-4 w-4 animate-spin" /> Miu đang nghe…
          </div>
        )}
        {hintList}
        {finishBanner}
      </div>
      )}

      {/* Controls: stick to the bottom, right above the tab bar on phones */}
      <div
        className={cn(
          "sticky bottom-[calc(78px+env(safe-area-inset-bottom))] z-20 -mx-4 px-4 pb-3 pt-2 lg:bottom-0 lg:-mx-8 lg:px-8 lg:pb-5",
          // In the call the controls float see-through over the page; messages need a backing to scroll under.
          view === "chat" && "bg-bg/85 backdrop-blur-md",
        )}
      >
        {shownError && (
          <p role="alert" className="mb-2 rounded-xl bg-danger-soft px-3 py-2 text-sm font-bold text-danger">
            {shownError}
          </p>
        )}
        {recorder.error && status !== "recording" && (
          <p role="alert" className="mb-2 rounded-xl bg-danger-soft px-3 py-2 text-sm font-bold text-danger">
            {MIC_ERRORS[recorder.error]}
          </p>
        )}

        {status === "intro" ? (
          <>
            {/* Say why the browser will ask for the mic before it does, so the prompt is not a surprise. */}
            {micAsk && (
              <p className="mb-2 flex items-start gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm font-semibold text-ink-soft">
                <Mic className="mt-0.5 h-4 w-4 shrink-0 text-pink" />
                Lần đầu bấm micro, trình duyệt sẽ hỏi quyền dùng micro: chọn &quot;Cho phép&quot; để Miu nghe bạn nói. Không tiện nói thì bạn gõ cũng được.
              </p>
            )}
            {aiReady && (
              <fieldset className="mb-3">
                <legend className="sr-only">Giọng của Miu</legend>
                <div className="flex items-center gap-1.5">
                  {LIVE_VOICES.map((v) => (
                    <label
                      key={v.id}
                      title={`Giọng ${v.note}`}
                      className="flex h-11 min-w-0 flex-1 cursor-pointer flex-col justify-center rounded-full bg-surface px-1 text-center leading-none ring-1 ring-line has-[:checked]:bg-pink has-[:checked]:text-white has-[:focus-visible]:outline-2"
                    >
                      <input type="radio" name="voice" value={v.id} checked={voice === v.id} onChange={() => pickVoice(v.id)} className="sr-only" />
                      <span className="block text-sm font-extrabold">{v.id}</span>
                      <span className="mt-0.5 block truncate text-[11px] font-semibold opacity-80">{v.note}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <Button size="lg" className="w-full" onClick={() => void begin()}>
              <Volume2 className="h-5 w-5" /> Bắt đầu hội thoại
            </Button>
          </>
        ) : typing ? (
          <form
            className="flex min-w-0 gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const t = draft.trim();
              if (!t || status === "thinking" || status === "connecting") return;
              setDraft("");
              setSpeaking(null);
              if (onAir) sendLive({ text: t });
              else void send({ text: t });
            }}
          >
            <button type="button" onClick={() => setTyping(false)} className={buttonClass("secondary", "md")} aria-label="Quay lại nói">
              <Mic className="h-5 w-5" />
            </button>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={600}
              autoFocus
              placeholder="Gõ câu trả lời bằng tiếng Anh…"
              className="h-12 min-w-0 flex-1 rounded-xl border-2 border-line bg-surface px-3 font-semibold outline-none focus:border-pink"
            />
            <Button type="submit" size="md" disabled={!draft.trim() || status === "thinking" || status === "connecting" || !aiReady} aria-label="Gửi">
              <Send className="h-5 w-5" />
            </Button>
          </form>
        ) : (
          <>
            <div className="mb-1 flex h-6 items-center justify-center gap-3 text-sm font-semibold text-muted" aria-live="polite">
              {status === "recording" ? (
                <>
                  <Waveform levels={levels} />
                  <span className="tabular font-extrabold text-danger">
                    {onAir ? live.seconds : recorder.seconds}s/{MAX_RECORD_SECONDS}
                  </span>
                </>
              ) : (
                <>
                  {statusText}
                  {canRedo && (
                    <button
                      type="button"
                      onClick={() => void record(true)}
                      className="relative inline-flex items-center gap-1 whitespace-nowrap font-extrabold text-pink after:absolute after:-inset-2.5 after:content-['']"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Nói lại câu vừa rồi
                    </button>
                  )}
                </>
              )}
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              {status === "recording" ? (
                <button
                  type="button"
                  onClick={retake}
                  disabled={!micOpen}
                  className="inline-flex h-11 items-center gap-1.5 justify-self-start whitespace-nowrap rounded-full bg-surface px-3.5 text-sm font-extrabold text-ink ring-1 ring-line disabled:opacity-50"
                  aria-label="Bỏ đoạn này và nói lại từ đầu"
                >
                  <RotateCcw className="h-4 w-4" /> Nói lại
                </button>
              ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTyping(true)}
                  className="grid h-11 w-11 place-items-center rounded-xl bg-surface text-ink-soft ring-1 ring-line hover:text-ink disabled:opacity-50"
                  aria-label="Gõ thay vì nói"
                  title="Gõ thay vì nói"
                >
                  <Keyboard className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={getHints}
                  disabled={hintLoading || status === "thinking" || !aiReady}
                  className="grid h-11 w-11 place-items-center rounded-xl bg-surface text-ink-soft ring-1 ring-line hover:text-ink disabled:opacity-50"
                  aria-label="Gợi ý câu trả lời"
                  title="Gợi ý câu trả lời"
                >
                  {hintLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lightbulb className="h-5 w-5" />}
                </button>
              </div>
              )}
              <motion.button
                type="button"
                onClick={toggleMic}
                disabled={status === "thinking" || status === "connecting" || !aiReady}
                whileTap={{ scale: 0.92 }}
                className={cn(
                  "relative grid h-16 w-16 shrink-0 place-items-center rounded-full text-white shadow-brut-pink transition-colors disabled:opacity-50",
                  status === "recording" ? "bg-danger" : "bg-pink",
                )}
                aria-label={status === "recording" ? "Dừng ghi âm và gửi" : "Bắt đầu nói"}
              >
                {status === "recording" && <span className="absolute inset-0 animate-ping rounded-full bg-danger/40" />}
                {status === "recording" ? <Square className="relative h-6 w-6" fill="currentColor" /> : <Mic className="h-7 w-7" />}
              </motion.button>
              <div className="flex justify-end">
                {status === "recording" ? (
                  <button
                    type="button"
                    onClick={onAir ? live.cancel : recorder.cancel}
                    disabled={!micOpen}
                    className="inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-surface px-3.5 text-sm font-extrabold text-ink-soft ring-1 ring-line disabled:opacity-50"
                    aria-label="Hủy ghi âm, không gửi"
                  >
                    <X className="h-4 w-4" /> Hủy
                  </button>
                ) : view === "call" ? (
                  <button
                    type="button"
                    onClick={end}
                    disabled={status === "thinking"}
                    className="grid h-12 w-12 place-items-center rounded-full bg-danger text-white disabled:opacity-50"
                    aria-label="Kết thúc cuộc gọi"
                    title="Kết thúc"
                  >
                    <PhoneOff className="h-5 w-5" />
                  </button>
                ) : (
                  <Button variant="dark" size="sm" onClick={end} disabled={status === "thinking"}>
                    Kết thúc
                  </Button>
                )}
              </div>
            </div>
            {left !== null && <p className="mt-1 text-center text-xs font-semibold text-muted">Còn {left} lượt AI hôm nay</p>}
          </>
        )}
      </div>
    </div>
  );
}

function Waveform({ levels }: { levels: number[] }) {
  return (
    <div className="flex h-12 items-center gap-[3px]" aria-hidden>
      {levels.map((l, i) => (
        <span key={i} className="w-[4px] rounded-full bg-pink transition-[height] duration-75" style={{ height: `${8 + l * 40}px` }} />
      ))}
    </div>
  );
}

function AiBubble({ turn, onPlay, onTranslate }: { turn: ChatTurn; onPlay: () => void; onTranslate: () => Promise<void> }) {
  const { showVi, busy, toggle } = useTranslation(turn.vi, onTranslate);
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex max-w-[85%] flex-col items-start gap-1">
      <div className="rounded-3xl rounded-tl-md bg-surface px-4 py-3 font-semibold ring-1 ring-line">
        {turn.en}
        {showVi && turn.vi && <p className="mt-1.5 border-t border-dashed border-line pt-1.5 text-sm text-ink-soft">{turn.vi}</p>}
      </div>
      <div className="flex gap-1">
        <button
          type="button"
          onClick={onPlay}
          className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"
          aria-label="Nghe lại"
        >
          <Volume2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-pressed={showVi}
          className={cn("grid h-7 w-7 place-items-center rounded-lg hover:bg-surface-2", showVi ? "text-pink" : "text-muted")}
          aria-label="Dịch sang tiếng Việt"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />}
        </button>
      </div>
    </motion.div>
  );
}

function UserBubble({ turn, pending }: { turn: ChatTurn; pending: boolean }) {
  const [open, setOpen] = useState(true);
  const f = turn.feedback;
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ml-auto flex max-w-[85%] flex-col items-end gap-1.5">
      <div className="rounded-3xl rounded-tr-md bg-pink px-4 py-3 font-semibold text-white">
        {pending && !turn.en ? (
          <span className="flex items-center gap-2">
            <Mic className="h-4 w-4" /> Đã ghi âm
          </span>
        ) : (
          turn.en
        )}
      </div>
      {turn.checking && (
        <p className="flex items-center gap-1.5 py-1 text-xs font-bold text-muted">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang chấm điểm…
        </p>
      )}
      {f && (
        <div className="w-full text-sm">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="ml-auto flex items-center gap-2 py-1 text-left font-extrabold"
            aria-expanded={open}
          >
            <span className={cn("tabular rounded-full px-2 py-0.5 text-xs", scoreTone(f.score))}>{f.score}</span>
            {f.corrections.length === 0 ? "Chuẩn rồi!" : `${f.corrections.length} điểm cần sửa`}
            <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
          </button>
          {open && (
            <div className="border-r-2 border-pink/40 py-1 pr-3">
              <FeedbackBody f={f} align="right" />
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}

/** True while the browser has not been given the mic yet (it will ask on first use). */
function useMicNotYetAllowed() {
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    let live = true;
    navigator.permissions
      ?.query({ name: "microphone" as PermissionName })
      .then((p) => live && setAsk(p.state === "prompt"))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return ask;
}
