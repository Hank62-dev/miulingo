"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Brain, Check, ChevronDown, Flag, Lightbulb, Loader2, Mic, Send, Trash2, Video, X } from "lucide-react";
import { useRecordActivity } from "@/features/progress/lib/use-record-activity";
import { useUser } from "@/features/shell/components/store-hydrator";
import { saveAiSession, saveThread } from "@/features/speak/actions";
import { AFTER_TALK } from "@/features/review/lib/items";
import { barsOf, OUT_RATE } from "@/features/speak/lib/audio";
import { floatToWav, LIVE_IN_RATE, LIVE_VOICES } from "@/features/speak/lib/live";
import type { Hint, Scenario, TurnFeedback } from "@/features/speak/lib/scenarios";
import { averageScore, forSaving, linesOf, openLines, type CallItem, type CallLine, type MsgItem, type Thread, type ThreadItem } from "@/features/speak/lib/thread";
import { sfx } from "@/shared/lib/sfx";
import { speak, stopSpeaking } from "@/shared/lib/speech";
import { cn } from "@/shared/lib/utils";
import { LevelBadge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { AiMessage, CallCard, MyMessage, Typing } from "./chat-items";
import { MiuFace } from "./miu-face";
import { SessionSheet, type Reward } from "./session-sheet";
import { useVideoCall, type CallEnd } from "./use-video-call";
import { MAX_NOTE_SECS, useVoiceNote, type Note } from "./use-voice-note";
import { VideoCall } from "./video-call";

/** How many past lines go along with a request; the server looks at fewer. */
const HISTORY_SENT = 20;
const SAVE_AFTER_MS = 1_200;
/** After this many marked lines, Miu offers to sum up the chat. */
const ENOUGH_LINES = 8;

const newId = () => Math.random().toString(36).slice(2, 12);
const recent = (items: ThreadItem[]) =>
  linesOf(items)
    .slice(-HISTORY_SENT)
    .map(({ role, en }) => ({ role, en: en.slice(0, 800) }));
const plain = (lines: CallLine[]) => lines.map(({ role, en, vi, feedback }) => ({ role, en, vi, feedback }));
const dayOf = (at: number) => new Date(at).toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric" });

/** One ongoing conversation with Miu: typed messages, voice messages and video calls in the same thread. */
export function ChatRoom({ scenario, thread, aiReady }: { scenario: Scenario; thread: Thread; aiReady: boolean }) {
  const user = useUser();
  const mascot = user?.mascot;
  const confirm = useConfirm();
  const record = useRecordActivity();

  const opening = (): ThreadItem[] => [{ kind: "msg", id: newId(), at: Date.now(), role: "ai", en: scenario.opening.en, vi: scenario.opening.vi }];
  const [items, setItems] = useState<ThreadItem[]>(() => (thread.items.length ? thread.items : opening()));
  const [missionDone, setMissionDone] = useState<number[]>(thread.missionDone);
  /** Miu is working on an answer: to a typed message, or to a spoken one. */
  const [answering, setAnswering] = useState<"text" | "voice" | null>(null);
  const [draft, setDraft] = useState("");
  const [hints, setHints] = useState<Hint[] | null>(null);
  const [hinting, setHinting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** What Miu has just learned about the learner, shown until the next message. */
  const [noted, setNoted] = useState<string[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [panel, setPanel] = useState(false);
  const [sheet, setSheet] = useState<{ kind: "call"; id: string } | { kind: "chat"; lines: CallLine[]; score: number } | null>(null);
  const [reward, setReward] = useState<Reward>(null);
  const [lesson, setLesson] = useState<{ session: string; count: number } | null>(null);
  /** The typed line being read aloud by the browser. */
  const [reading, setReading] = useState<string | null>(null);
  const [voice, setVoice] = useState<string>(() => {
    try {
      const saved = localStorage.getItem("pl-live-voice");
      return LIVE_VOICES.find((v) => v.id === saved)?.id ?? LIVE_VOICES[0].id;
    } catch {
      return LIVE_VOICES[0].id;
    }
  });
  const note = useVoiceNote();
  // Recordings heard in this visit. They are never uploaded for keeping, so they go when the page does.
  const sounds = useRef(new Map<string, { samples: Float32Array<ArrayBuffer>; rate: number }>());
  const [playable, setPlayable] = useState<Set<string>>(() => new Set());
  const keepSound = (id: string, samples: Float32Array<ArrayBuffer>, rate: number) => {
    sounds.current.set(id, { samples, rate });
    setPlayable((s) => new Set(s).add(id));
  };

  // Bumped when the thread is cleared, so a late answer does not land in the new one.
  const run = useRef(0);

  /* ── Saving ── */
  const latest = useRef({ items, missionDone });
  const unsaved = useRef(false);
  const save = useCallback(() => {
    if (!unsaved.current) return;
    unsaved.current = false;
    const { items: all, missionDone: done } = latest.current;
    void saveThread({ scenarioId: scenario.id, items: forSaving(all), missionDone: done }).catch(() => (unsaved.current = true));
  }, [scenario.id]);
  const first = useRef(true);
  useEffect(() => {
    latest.current = { items, missionDone };
    if (first.current) {
      first.current = false;
      return;
    }
    unsaved.current = true;
    const id = setTimeout(save, SAVE_AFTER_MS);
    return () => clearTimeout(id);
  }, [items, missionDone, save]);
  useEffect(
    () => () => {
      save();
      stopSpeaking();
    },
    [save],
  );

  const patch = (id: string, change: Partial<MsgItem>) => setItems((l) => l.map((i) => (i.id === id && i.kind === "msg" ? { ...i, ...change } : i)));
  const patchCall = (id: string, change: Partial<CallItem>) => setItems((l) => l.map((i) => (i.id === id && i.kind === "call" ? { ...i, ...change } : i)));
  const addDone = (done: number[]) => done.length && setMissionDone((d) => [...new Set([...d, ...done])]);

  /* ── Keep the newest message in view ── */
  const count = items.length + (answering ? 1 : 0);
  const seen = useRef(0);
  useEffect(() => {
    const opened = seen.current === 0;
    const grew = count > seen.current;
    seen.current = count;
    const doc = document.documentElement;
    const near = doc.scrollHeight - (window.scrollY + window.innerHeight) < 320;
    if (!grew && !near) return;
    // Wait a frame so the new message has its height.
    const id = requestAnimationFrame(() => window.scrollTo({ top: doc.scrollHeight, behavior: opened ? "instant" : "smooth" }));
    return () => cancelAnimationFrame(id);
  }, [count, items, hints]);

  /* ── Talking to Miu ── */
  function form(mode: string, history: { role: string; en: string }[], text?: string) {
    const fd = new FormData();
    fd.set("scenarioId", scenario.id);
    fd.set("mode", mode);
    fd.set("history", JSON.stringify(history));
    if (text) fd.set("text", text);
    return fd;
  }

  /** The ordinary way: one request that answers and marks. Used for typed messages, and for voice when no live line can be had. */
  async function ask(past: ThreadItem[], mineId: string, input: { text: string } | { note: Note }, marked: () => boolean) {
    const mine = run.current;
    const spoken = "note" in input;
    const replyId = newId();
    const fd = form("reply", recent(past), spoken ? undefined : input.text);
    if (spoken) fd.set("audio", floatToWav(input.note.samples, LIVE_IN_RATE), "line.wav");
    let shown = false;
    const show = (transcript: string, reply: string) => {
      if (shown) return;
      shown = true;
      setAnswering(null);
      if (spoken && !marked()) patch(mineId, { en: transcript.trim(), ...(transcript.trim() ? {} : { checking: false }) });
      setItems((l) => [...l, { kind: "msg", id: replyId, at: Date.now(), role: "ai", en: reply }]);
      if (spoken) void readAloud(replyId, reply);
      else sfx.pop();
    };
    type Event =
      | { t: "say"; transcript: string; reply: string }
      | { t: "reply"; transcript: string; reply: string; reply_vi: string; mission_done: number[]; left: number | null }
      | { t: "feedback"; feedback: TurnFeedback }
      | { t: "feedback_error" }
      | { t: "remembered"; notes: string[] }
      | { t: "error"; error: string };
    const handle = (e: Event) => {
      if (run.current !== mine) return;
      if (e.t === "say") show(e.transcript, e.reply);
      else if (e.t === "reply") {
        show(e.transcript, e.reply);
        patch(replyId, { vi: e.reply_vi });
        if (typeof e.left === "number") setLeft(e.left);
        if (e.transcript.trim()) addDone(e.mission_done);
      } else if (e.t === "feedback") {
        if (marked()) return;
        patch(mineId, { feedback: e.feedback, checking: false });
        if (e.feedback.score >= 85) sfx.correct();
      } else if (e.t === "remembered") {
        setNoted(e.notes);
      } else if (e.t === "feedback_error") {
        if (!marked()) patch(mineId, { checking: false });
      } else throw new Error(e.error);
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
      if (!shown) throw new Error("Miu chưa trả lời được, bạn gửi lại nhé.");
    } catch (e) {
      if (run.current !== mine) return;
      setAnswering(null);
      if (shown) patch(mineId, { checking: false });
      else {
        // Nothing was answered: the message goes back, and typed words return to the box.
        setItems((l) => l.filter((i) => i.id !== mineId));
        if (!spoken) setDraft((d) => d || input.text);
        setError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
      }
    }
  }

  function quiet() {
    setError(null);
    setHints(null);
    setNoted([]);
    note.clearProblem();
    note.stopPlaying();
    stopSpeaking();
    setReading(null);
  }

  function sendText() {
    const text = draft.trim();
    if (!text || answering || !aiReady) return;
    quiet();
    setDraft("");
    const id = newId();
    const past = items;
    setItems([...past, { kind: "msg", id, at: Date.now(), role: "user", en: text, checking: true }]);
    setAnswering("text");
    void ask(past, id, { text }, () => false);
  }

  // Set while recording a line that replaces the latest exchange.
  const redo = useRef(false);
  const beforeLastLine = (all: ThreadItem[]) => all.slice(0, all.findLastIndex((i) => i.kind === "msg" && i.role === "user"));

  function startNote(again = false) {
    if (answering || !aiReady) return;
    quiet();
    redo.current = again;
    sfx.tick();
    void note.record({ scenarioId: scenario.id, voice, history: recent(again ? beforeLastLine(items) : items) }, () => sendNote());
  }

  function sendNote() {
    const taken = note.finish();
    if (!taken) return;
    const mine = run.current;
    const id = newId();
    const replyId = newId();
    // Read from the ref: this may be called by the recorder's own timer, long after the render that started it.
    const past = redo.current ? beforeLastLine(latest.current.items) : latest.current.items;
    keepSound(id, taken.samples, LIVE_IN_RATE);
    setItems([...past, { kind: "msg", id, at: Date.now(), role: "user", en: "", voice: { secs: taken.secs, bars: barsOf(taken.samples) }, checking: true }]);
    setAnswering("voice");

    // The coach listens to the same recording while Miu answers.
    let marked = false;
    const fd = form("mark", recent(past));
    fd.set("audio", floatToWav(taken.samples, LIVE_IN_RATE), "line.wav");
    void (async () => {
      try {
        const r = await fetch("/api/speak", { method: "POST", body: fd });
        const data = (await r.json()) as { transcript: string; feedback: TurnFeedback; mission_done: number[]; left: number | null; remembered?: string[]; error?: string };
        if (run.current !== mine) return;
        if (!r.ok) throw new Error(data.error);
        if (typeof data.left === "number") setLeft(data.left);
        if (!data.transcript) return patch(id, { checking: false }); // silence: nothing to mark
        marked = true;
        // Its transcript is the one the marks refer to, so it has the last word.
        patch(id, { en: data.transcript, feedback: data.feedback, checking: false });
        addDone(data.mission_done);
        if (data.remembered?.length) setNoted(data.remembered);
        if (data.feedback.score >= 85) sfx.correct();
      } catch (e) {
        console.warn("[speak] marks failed", e);
        if (run.current === mine) patch(id, { checking: false });
      }
    })();

    void note.send(taken, replyId, {
      start: () => {
        if (run.current !== mine) return;
        setAnswering(null);
        setItems((l) => [...l, { kind: "msg", id: replyId, at: Date.now(), role: "ai", en: "", voice: { secs: 0, bars: [] } }]);
      },
      heard: (en) => run.current === mine && !marked && patch(id, { en }),
      said: (en) => run.current === mine && patch(replyId, { en }),
      done: (samples) => {
        if (run.current !== mine) return;
        keepSound(replyId, samples, OUT_RATE);
        patch(replyId, { voice: { secs: samples.length / OUT_RATE, bars: barsOf(samples) } });
      },
      failed: () => run.current === mine && void ask(past, id, { note: taken }, () => marked),
    });
  }

  async function readAloud(id: string, text: string) {
    note.stopPlaying();
    setReading(id);
    await speak(text, { rate: 0.95 });
    setReading((r) => (r === id ? null : r));
  }
  function play(i: MsgItem) {
    const on = note.playing === i.id || reading === i.id;
    note.stopPlaying();
    stopSpeaking();
    setReading(null);
    if (on) return;
    const sound = sounds.current.get(i.id);
    if (sound) note.play(i.id, sound.samples, sound.rate);
    else void readAloud(i.id, i.en);
  }

  async function toVietnamese(en: string): Promise<string> {
    const line = en.trim().slice(0, 800);
    const r = await fetch("/api/speak", { method: "POST", body: form("translate", [{ role: "ai", en: line }], line) });
    const data = (await r.json().catch(() => ({}))) as { vi?: string; error?: string };
    if (!r.ok || !data.vi) throw new Error(data.error ?? "Chưa dịch được, bạn thử lại nhé.");
    return data.vi;
  }
  async function translate(i: MsgItem) {
    try {
      patch(i.id, { vi: await toVietnamese(i.en) });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Chưa dịch được, bạn thử lại nhé.");
    }
  }

  async function fetchHints(history: { role: string; en: string }[]): Promise<Hint[]> {
    const r = await fetch("/api/speak", { method: "POST", body: form("hint", history) });
    const data = (await r.json()) as { hints?: Hint[]; error?: string; left?: number };
    if (!r.ok || !data.hints) throw new Error(data.error ?? "Không lấy được gợi ý.");
    if (typeof data.left === "number") setLeft(data.left);
    return data.hints;
  }
  async function toggleHints() {
    if (hints) return setHints(null);
    setHinting(true);
    setError(null);
    try {
      setHints(await fetchHints(recent(items)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không lấy được gợi ý.");
    } finally {
      setHinting(false);
    }
  }

  /* ── Scores ── */
  // Bumped when another session's sheet opens, so a late lesson does not land on it.
  const reports = useRef(0);
  const dropLesson = () => {
    reports.current++;
    setLesson(null);
  };
  /** Files a marked session (mistakes go to their book) and collects the reward. */
  async function reportSession(lines: CallLine[], score: number) {
    setReward("pending");
    setLesson(null);
    const mine = ++reports.current;
    void saveAiSession({ scenarioId: scenario.id, messages: plain(lines).slice(-60), overallScore: score })
      .then((r) => r.ok && r.mistakes > 0 && reports.current === mine && setLesson({ session: r.id, count: Math.min(r.mistakes, AFTER_TALK) }))
      .catch((e) => console.error("[speak] session not saved", e));
    setReward(await record({ activity: "ai_session", score, total: 100, refId: scenario.id }));
  }

  async function markCall(id: string, turns: CallLine[]) {
    patchCall(id, { checking: true });
    try {
      const r = await fetch("/api/speak/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioId: scenario.id, turns: turns.slice(-120).map(({ role, en }) => ({ role, en: en.slice(0, 800) })) }),
      });
      const data = (await r.json()) as { marks?: { index: number; feedback: TurnFeedback }[]; mission_done?: number[]; remembered?: string[]; error?: string };
      if (!r.ok || !data.marks) throw new Error(data.error ?? "Chưa chấm được cuộc gọi.");
      const by = new Map(data.marks.map((m) => [m.index, m.feedback]));
      const marked = turns.slice(-120).map((t, i) => (by.has(i) ? { ...t, feedback: by.get(i) } : t));
      const score = averageScore(marked) ?? 0;
      patchCall(id, { turns: marked, score, checking: false });
      addDone(data.mission_done ?? []);
      if (data.remembered?.length) setNoted(data.remembered);
      await reportSession(marked, score);
    } catch (e) {
      patchCall(id, { checking: false });
      setError(e instanceof Error ? e.message : "Chưa chấm được cuộc gọi.");
    }
  }

  const summable = openLines(items);
  const chatScore = averageScore(summable);
  const markedLines = summable.filter((i) => i.feedback).length;
  const stillMarking = summable.some((i) => i.checking);
  async function sumUp() {
    if (chatScore === null) return;
    const lines = plain(summable);
    setPanel(false);
    setSheet({ kind: "chat", lines, score: chatScore });
    setItems((l) => [...l, { kind: "done", id: newId(), at: Date.now(), score: chatScore }]);
    await reportSession(lines, chatScore);
  }

  /* ── Calls ── */
  const onCallEnd = ({ secs, turns, reason }: CallEnd) => {
    const id = newId();
    const spoke = turns.some((t) => t.role === "user");
    setItems((l) => [...l, { kind: "call", id, at: Date.now(), secs, turns, score: null }]);
    if (reason !== "hung-up") setError(reason === "time" ? "Cuộc gọi đã tới giới hạn 14 phút. Bạn gọi lại để nói tiếp nhé." : "Đường truyền bị ngắt nên cuộc gọi dừng lại. Bạn gọi lại để nói tiếp nhé.");
    if (!spoke) return;
    setReward(null);
    dropLesson();
    setSheet({ kind: "call", id });
    void markCall(id, turns);
  };
  const call = useVideoCall(onCallEnd);
  function startCall() {
    note.cancel();
    quiet();
    setPanel(false);
    void call.start({ scenarioId: scenario.id, voice, history: recent(items) });
  }

  async function clearAll() {
    if (!(await confirm({ title: "Xóa đoạn chat này?", description: "Tin nhắn và cuộc gọi ở đây sẽ mất, bạn và Miu bắt đầu lại từ đầu. Điểm và Sổ lỗi sai vẫn giữ.", confirmLabel: "Xóa", tone: "danger" })))
      return;
    run.current++;
    quiet();
    note.dropAnswer();
    setAnswering(null);
    setItems(opening());
    setMissionDone([]);
    setPanel(false);
  }

  function pickVoice(id: string) {
    setVoice(id);
    try {
      localStorage.setItem("pl-live-voice", id);
    } catch {}
  }

  /* ── Screen ── */
  const allDone = scenario.mission.length > 0 && missionDone.length >= scenario.mission.length;
  const offerSum = !answering && !stillMarking && note.recording === "off" && chatScore !== null && (markedLines >= ENOUGH_LINES || (allDone && !items.some((i) => i.kind === "done")));
  const lastMine = items.findLastIndex((i) => i.kind === "msg" && i.role === "user");
  const lastMsg = items[lastMine];
  const canRedo = !answering && note.recording === "off" && lastMine === items.length - 2 && lastMsg?.kind === "msg" && Boolean(lastMsg.voice) && !lastMsg.checking;
  const problem = error ?? note.problem;
  const sheetCall = sheet?.kind === "call" ? items.find((i): i is CallItem => i.kind === "call" && i.id === sheet.id) : undefined;
  const hasMissions = scenario.mission.length > 0;
  const missions = hasMissions ? `${missionDone.length}/${scenario.mission.length}` : undefined;
  const closeSheet = useCallback(() => setSheet(null), []);

  return (
    // The page itself scrolls; the header and the message box stick to the top and bottom.
    <div className="mx-auto flex -mt-6 min-h-[calc(100dvh-66px)] min-w-0 max-w-3xl flex-col max-lg:-mb-28 lg:-mb-12">
      <header className="sticky top-[66px] z-20 py-2 before:absolute before:inset-y-0 before:-inset-x-[100vw] before:-z-10 before:bg-bg/85 before:backdrop-blur-md before:content-['']">
        <div className="flex items-center gap-2">
          <Link href="/speak" className="-ml-2 grid h-11 w-9 shrink-0 place-items-center rounded-full text-pink hover:bg-ink/5" aria-label="Về danh sách tình huống">
            <ArrowLeft className="h-6 w-6" />
          </Link>
          <button type="button" onClick={() => setPanel((v) => !v)} aria-expanded={panel} aria-controls="chat-info" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl py-1 pr-2 text-left hover:bg-ink/5">
            <span className="relative shrink-0">
              <MiuFace config={mascot} size={44} />
              <span className={cn("absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-bg", aiReady ? "bg-success" : "bg-muted")} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1 font-display font-extrabold leading-tight">
                Miu <ChevronDown className={cn("h-4 w-4 text-muted transition-transform", panel && "rotate-180")} />
              </span>
              <h1 className="truncate text-sm font-semibold text-ink-soft">{scenario.title}</h1>
            </span>
            {hasMissions && <span className={cn("tabular flex shrink-0 items-center gap-1 text-sm font-extrabold", allDone ? "text-success" : "text-ink-soft")}>
              <Flag className="h-4 w-4" aria-hidden /> {missions} <span className="max-sm:sr-only">nhiệm vụ</span>
            </span>}
          </button>
          <motion.button
            type="button"
            onClick={startCall}
            disabled={!aiReady}
            whileTap={{ scale: 0.9 }}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-pink text-white disabled:opacity-50"
            aria-label="Gọi video cho Miu"
            title="Gọi video"
          >
            <Video className="h-5 w-5" fill="currentColor" />
          </motion.button>
        </div>

        <AnimatePresence initial={false}>
          {panel && (
            <motion.div id="chat-info" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: "easeOut" }} className="overflow-hidden">
              <div className="space-y-4 pb-3 pt-3">
                {hasMissions && <div>
                  <p className="mb-1.5 flex items-center gap-2 text-sm font-extrabold">
                    Nhiệm vụ <LevelBadge level={scenario.level} />
                  </p>
                  <ul className="space-y-1.5 text-sm font-semibold">
                    {scenario.mission.map((m, i) => {
                      const ok = missionDone.includes(i);
                      return (
                        <li key={i} className={cn("flex items-start gap-2", ok && "text-ink-soft line-through")}>
                          <span className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2", ok ? "border-success bg-success text-white" : "border-muted/50")}>
                            {ok && <Check className="h-3 w-3" strokeWidth={4} />}
                          </span>
                          {m}
                        </li>
                      );
                    })}
                  </ul>
                </div>}
                <fieldset>
                  <legend className="mb-1.5 text-sm font-extrabold">Giọng của Miu</legend>
                  <div className="grid grid-cols-4 gap-1.5">
                    {LIVE_VOICES.map((v) => (
                      <label key={v.id} className="flex h-12 min-w-0 cursor-pointer flex-col justify-center rounded-2xl bg-surface-2 px-1 text-center leading-none has-[:checked]:bg-pink has-[:checked]:text-white has-[:focus-visible]:outline-2">
                        <input type="radio" name="voice" value={v.id} checked={voice === v.id} onChange={() => pickVoice(v.id)} className="sr-only" />
                        <span className="text-sm font-extrabold">{v.id}</span>
                        <span className="mt-1 truncate text-[11px] font-semibold opacity-80">{v.note}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" onClick={() => void sumUp()} disabled={chatScore === null || stillMarking || Boolean(answering)}>
                    Tổng kết đoạn chat
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => void clearAll()} disabled={note.recording !== "off"}>
                    <Trash2 className="h-4 w-4" /> Xóa đoạn chat
                  </Button>
                  <Link href="/profile/miu-nho" className="inline-flex h-9 items-center gap-1.5 px-2 text-sm font-bold text-ink-soft hover:text-ink">
                    <Brain className="h-4 w-4" aria-hidden /> Miu nhớ gì về bạn
                  </Link>
                  {left !== null && <span className="tabular ml-auto text-xs font-semibold text-muted">Còn {left} lượt AI hôm nay</span>}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <div className="flex flex-1 flex-col justify-end gap-3 py-4">
        {items.map((i, k) => {
          const prev = items[k - 1];
          const day = dayOf(i.at);
          return (
            <div key={i.id} className="space-y-3">
              {(!prev || dayOf(prev.at) !== day) && <p className="py-1 text-center text-xs font-bold text-muted">{day === dayOf(items[items.length - 1].at) && k === 0 && items.length === 1 ? "Hôm nay" : day}</p>}
              {i.kind === "done" ? (
                <p className="tabular text-center text-sm font-bold text-ink-soft">Đã tổng kết đoạn chat: {i.score} điểm</p>
              ) : i.kind === "call" ? (
                <CallCard item={i} onOpen={() => { setReward(null); dropLesson(); setSheet({ kind: "call", id: i.id }); }} />
              ) : i.role === "ai" ? (
                <AiMessage
                  item={i}
                  last={(() => { const n = items[k + 1]; return !(n?.kind === "msg" && n.role === "ai"); })()}
                  mascot={mascot}
                  playing={note.playing === i.id || reading === i.id}
                  onPlay={() => play(i)}
                  onTranslate={() => translate(i)}
                />
              ) : (
                <MyMessage item={i} playing={note.playing === i.id} onPlay={playable.has(i.id) ? () => play(i) : undefined} onRedo={canRedo && k === lastMine ? () => startNote(true) : undefined} />
              )}
            </div>
          );
        })}
        {answering && <Typing mascot={mascot} voice={answering === "voice"} />}
        {offerSum && (
          <div className="flex flex-wrap items-center justify-center gap-3 py-2">
            <p className="font-bold">{allDone ? "Bạn đã làm xong mọi nhiệm vụ!" : `Bạn đã nhắn ${markedLines} câu rồi đó.`}</p>
            <Button size="sm" onClick={() => void sumUp()}>
              Xem tổng kết
            </Button>
          </div>
        )}
      </div>

      {/* The message box sticks to the bottom, right above the tab bar on phones */}
      <div className="sticky bottom-0 z-20 pb-[max(12px,env(safe-area-inset-bottom))] pt-2 lg:pb-5 before:absolute before:bottom-0 before:top-0 before:-inset-x-[100vw] before:-z-10 before:bg-bg/85 before:backdrop-blur-md before:content-['']">
        {!aiReady && <p className="mb-2 rounded-xl bg-gold-soft px-3 py-2 text-sm font-semibold">Miu AI đang tạm nghỉ nên chưa trả lời được. Bạn quay lại sau nhé.</p>}
        {problem && (
          <div role="alert" className="mb-2 flex items-start gap-2 rounded-xl bg-danger-soft py-1 pl-3 pr-1 text-sm font-bold text-danger">
            <span className="min-w-0 flex-1 py-1.5">{problem}</span>
            <button type="button" onClick={() => { setError(null); note.clearProblem(); }} className="grid h-8 w-8 shrink-0 place-items-center" aria-label="Đóng thông báo">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        {noted.length > 0 && (
          <p role="status" className="mb-2 flex items-start gap-2 text-sm font-semibold text-ink-soft">
            <Brain className="mt-0.5 h-4 w-4 shrink-0 text-pink" aria-hidden />
            <span className="min-w-0 flex-1">
              Miu đã nhớ: {noted.join("; ")}.{" "}
              <Link href="/profile/miu-nho" className="font-bold text-pink underline">
                Xem hoặc xóa
              </Link>
            </span>
          </p>
        )}
        <AnimatePresence>
          {hints && note.recording === "off" && (
            <motion.ul initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-2 flex snap-x gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {hints.map((h) => (
                <li key={h.en} className="w-[min(260px,78vw)] shrink-0 snap-start">
                  <button type="button" onClick={() => { setDraft(h.en); setHints(null); }} className="h-full w-full rounded-2xl bg-gold-soft px-3.5 py-2 text-left">
                    <span className="block font-bold">{h.en}</span>
                    <span className="block text-sm text-ink-soft">{h.vi}</span>
                  </button>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>

        {note.recording !== "off" ? (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => note.cancel()} className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-ink/5" aria-label="Bỏ tin thoại này">
              <Trash2 className="h-5 w-5" />
            </button>
            <div className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-full bg-pink px-4 text-white" role="status" aria-label="Đang ghi âm">
              <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-white" />
              <span className="flex h-8 min-w-0 flex-1 items-center justify-center gap-[3px] overflow-hidden" aria-hidden>
                {note.levels.map((l, i) => (
                  <span key={i} className="w-[4px] shrink-0 rounded-full bg-white/90 transition-[height] duration-75" style={{ height: `${5 + l * 27}px` }} />
                ))}
              </span>
              <span className="tabular shrink-0 text-sm font-extrabold">{note.recording === "opening" ? "…" : `${note.secs}s/${MAX_NOTE_SECS}`}</span>
            </div>
            <SendButton onClick={() => sendNote()} disabled={note.recording === "opening"} label="Gửi tin thoại" />
          </div>
        ) : (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              sendText();
            }}
          >
            <button
              type="button"
              onClick={() => void toggleHints()}
              disabled={hinting || Boolean(answering) || !aiReady}
              aria-pressed={Boolean(hints)}
              className={cn("grid h-12 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5 disabled:opacity-50", hints ? "text-gold" : "text-pink")}
              aria-label="Gợi ý câu trả lời"
              title="Gợi ý câu trả lời"
            >
              {hinting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lightbulb className="h-6 w-6" />}
            </button>
            <MessageBox value={draft} onChange={setDraft} onSend={sendText} />
            {draft.trim() ? (
              <SendButton submit disabled={Boolean(answering) || !aiReady} label="Gửi" />
            ) : (
              <motion.button
                type="button"
                onClick={() => startNote()}
                disabled={Boolean(answering) || !aiReady}
                whileTap={{ scale: 0.9 }}
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-pink text-white disabled:opacity-50"
                aria-label="Ghi tin thoại"
                title="Ghi tin thoại"
              >
                <Mic className="h-6 w-6" />
              </motion.button>
            )}
          </form>
        )}
      </div>

      <AnimatePresence>
        {sheetCall ? (
          <SessionSheet
            key="call"
            title="Cuộc gọi video"
            secs={sheetCall.secs}
            score={sheetCall.score}
            lines={sheetCall.turns}
            missions={missions}
            reward={reward}
            checking={Boolean(sheetCall.checking)}
            lesson={lesson}
            onMark={sheetCall.turns.some((t) => t.role === "user") ? () => void markCall(sheetCall.id, sheetCall.turns) : undefined}
            mascot={mascot}
            onClose={closeSheet}
          />
        ) : sheet?.kind === "chat" ? (
          <SessionSheet key="chat" title="Tổng kết đoạn chat" score={sheet.score} lines={sheet.lines} missions={missions} reward={reward} lesson={lesson} checking={false} mascot={mascot} onClose={closeSheet} />
        ) : null}
      </AnimatePresence>
      <AnimatePresence>
        {call.phase !== "off" && (
          <VideoCall
            key="video"
            call={call}
            title={scenario.title}
            mascot={mascot}
            name={user?.displayName ?? ""}
            onHint={() => fetchHints([...recent(items), ...call.turns.filter((t) => t.en.trim()).map(({ role, en }) => ({ role, en: en.slice(0, 800) }))].slice(-HISTORY_SENT)).catch(() => [])}
            onTranslate={toVietnamese}
            onRetry={startCall}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Grows with the message, up to about five lines. On a keyboard Enter sends and Shift + Enter starts a new line;
 * on a touch screen Enter starts a new line and the button sends.
 */
function MessageBox({ value, onChange, onSend }: { value: string; onChange: (v: string) => void; onSend: () => void }) {
  const box = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={box}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || window.matchMedia("(pointer: coarse)").matches) return;
        e.preventDefault();
        onSend();
      }}
      maxLength={600}
      autoComplete="off"
      placeholder="Nhắn tiếng Anh…"
      aria-label="Tin nhắn tiếng Anh"
      className="block max-h-36 min-h-12 min-w-0 flex-1 resize-none [scrollbar-width:none] rounded-3xl bg-surface-2 px-5 py-3 font-semibold leading-6 outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-pink"
    />
  );
}

function SendButton({ onClick, submit, disabled, label }: { onClick?: () => void; submit?: boolean; disabled?: boolean; label: string }) {
  return (
    <motion.button
      type={submit ? "submit" : "button"}
      onClick={onClick}
      disabled={disabled}
      initial={{ scale: 0.7 }}
      animate={{ scale: 1 }}
      whileTap={{ scale: 0.9 }}
      className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-pink text-white disabled:opacity-50"
      aria-label={label}
    >
      <Send className="h-5 w-5" fill="currentColor" />
    </motion.button>
  );
}
