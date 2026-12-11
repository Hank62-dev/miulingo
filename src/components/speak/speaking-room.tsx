"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, ChevronDown, Flag, Keyboard, Languages, Lightbulb, Loader2, Mic, PartyPopper, Send, Square, Volume2 } from "lucide-react";
import { ScenarioIcon } from "@/components/ui/icons";
import { saveAiSession } from "@/app/actions/speak";
import { Mascot } from "@/components/mascot/mascot";
import type { MascotMood } from "@/components/mascot/mascot-data";
import { Button, buttonClass } from "@/components/ui/button";
import { GameResult, useGameFinish } from "@/components/games/game-shell";
import { LevelBadge } from "@/components/ui/badge";
import { MAX_TURNS, type ChatTurn, type Hint, type Scenario, type SpeakReply } from "@/lib/scenarios";
import { speak, stopSpeaking } from "@/lib/speech";
import { sfx } from "@/lib/sfx";
import { useUserStore } from "@/store/useUserStore";
import { cn } from "@/lib/utils";
import { MAX_RECORD_SECONDS, useRecorder } from "./use-recorder";

type Status = "intro" | "idle" | "recording" | "thinking" | "ai-speaking" | "ended";

const MIC_ERRORS = {
  unsupported: "Trình duyệt này không hỗ trợ ghi âm. Hãy dùng Chrome/Edge hoặc gõ câu trả lời.",
  denied: "Bạn chưa cho phép dùng micro. Bật quyền micro trên thanh địa chỉ rồi thử lại, hoặc gõ câu trả lời.",
  failed: "Không mở được micro. Kiểm tra thiết bị rồi thử lại.",
};

function scoreTone(s: number) {
  return s >= 85 ? "bg-success text-white" : s >= 65 ? "bg-gold text-obsidian" : "bg-danger text-white";
}

export function SpeakingRoom({ scenario, aiReady }: { scenario: Scenario; aiReady: boolean }) {
  const mascot = useUserStore((s) => s.user?.mascot);
  const [status, setStatus] = useState<Status>("intro");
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
  const listRef = useRef<HTMLDivElement>(null);

  const userTurns = messages.filter((m) => m.role === "user" && m.feedback);
  const avgScore = userTurns.length
    ? Math.round(userTurns.reduce((a, m) => a + (m.feedback?.score ?? 0), 0) / userTurns.length)
    : 0;
  const turnLimitReached = userTurns.length >= MAX_TURNS;

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status, hints]);

  useEffect(() => () => stopSpeaking(), []);

  async function say(text: string) {
    setStatus("ai-speaking");
    await speak(text, { rate: 0.95 });
    setStatus((s) => (s === "ai-speaking" ? "idle" : s));
  }

  function begin() {
    sfx.pop();
    void say(scenario.opening.en);
  }

  async function send(input: { audio?: Blob; text?: string }) {
    setError(null);
    setHints(null);
    setStatus("thinking");
    const placeholder: ChatTurn = { role: "user", en: input.text ?? "" };
    setMessages((m) => [...m, placeholder]);

    const fd = new FormData();
    fd.set("scenarioId", scenario.id);
    fd.set("mode", "reply");
    fd.set("history", JSON.stringify(messages.map(({ role, en }) => ({ role, en }))));
    if (input.audio) fd.set("audio", input.audio, "reply.webm");
    if (input.text) fd.set("text", input.text);

    try {
      const r = await fetch("/api/speak", { method: "POST", body: fd });
      const data = (await r.json()) as SpeakReply & { error?: string; left?: number };
      if (!r.ok || data.error) throw new Error(data.error ?? "Có lỗi xảy ra.");
      if (typeof data.left === "number") setLeft(data.left);
      const heard = data.transcript.trim();
      if (!heard) {
        setMessages((m) => [...m.slice(0, -1), { role: "ai", en: data.reply, vi: data.reply_vi }]);
        sfx.wrong();
        void say(data.reply);
        return;
      }
      setMessages((m) => [
        ...m.slice(0, -1),
        { role: "user", en: heard, feedback: data.feedback },
        { role: "ai", en: data.reply, vi: data.reply_vi },
      ]);
      setMissionDone((d) => [...new Set([...d, ...data.mission_done])]);
      if (data.feedback.score >= 85) sfx.correct();
      if (data.finished) setFinishedByAi(true);
      void say(data.reply);
    } catch (e) {
      setMessages((m) => m.slice(0, -1));
      setError(e instanceof Error ? e.message : "Có lỗi xảy ra.");
      setStatus("idle");
    }
  }

  async function toggleMic() {
    if (status === "recording") {
      recorder.stop();
      return;
    }
    stopSpeaking();
    setError(null);
    setStatus("recording");
    sfx.tick();
    const blob = await recorder.start();
    if (!blob) {
      setStatus("idle");
      return;
    }
    if (blob.size < 2500) {
      setStatus("idle");
      setError("Đoạn ghi âm quá ngắn, giữ micro lâu hơn một chút nhé.");
      return;
    }
    void send({ audio: blob });
  }

  async function getHints() {
    setHintLoading(true);
    setError(null);
    const fd = new FormData();
    fd.set("scenarioId", scenario.id);
    fd.set("mode", "hint");
    fd.set("history", JSON.stringify(messages.map(({ role, en }) => ({ role, en }))));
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
    setStatus("ended");
    if (userTurns.length === 0) return;
    void saveAiSession({ scenarioId: scenario.id, messages, overallScore: avgScore });
    void finish(avgScore, 100);
  }

  function restart() {
    reset();
    setMessages([{ role: "ai", en: scenario.opening.en, vi: scenario.opening.vi }]);
    setMissionDone([]);
    setHints(null);
    setFinishedByAi(false);
    setError(null);
    begin();
  }

  const mood: MascotMood =
    status === "recording"
      ? "listening"
      : status === "thinking"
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
            title={avgScore >= 85 ? "Nói như người bản xứ!" : avgScore >= 65 ? "Giao tiếp tốt lắm!" : "Cố lên, tiến bộ rồi!"}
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
          <div className="card p-5">
            <p className="font-display text-lg font-extrabold">Những lỗi cần nhớ</p>
            <ul className="mt-3 space-y-2">
              {corrections.map((c, i) => (
                <li key={i} className="rounded-xl border-2 border-line bg-surface-2 p-3 text-sm">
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

  return (
    <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
      {/* Left: scenario + mascot + missions */}
      <aside className="space-y-4">
        <div className="flex items-center gap-3">
          <Link
            href="/speak"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-line bg-surface shadow-brut-sm"
            aria-label="Về danh sách tình huống"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-xl font-extrabold">
              <span className="inline-flex items-center gap-2"><ScenarioIcon id={scenario.id} className="h-5 w-5 text-pink" /> {scenario.title}</span>
            </h1>
            <LevelBadge level={scenario.level} />
          </div>
          <Mascot mood={mood} config={mascot} size={60} className="shrink-0 lg:hidden" />
        </div>
        <div className="card bg-dots hidden justify-center py-4 lg:flex">
          <Mascot mood={mood} config={mascot} size={150} track={status === "idle"} />
        </div>
        <div className="card p-4">
          <p className="flex items-center gap-2 font-display font-extrabold">
            <Flag className="h-4 w-4 text-pink" /> Nhiệm vụ
          </p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {scenario.mission.map((m, i) => {
              const ok = missionDone.includes(i);
              return (
                <li key={i} className={cn("flex items-start gap-2", ok && "text-ink-soft line-through")}>
                  <span
                    className={cn(
                      "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 border-line",
                      ok ? "bg-success text-white" : "bg-surface",
                    )}
                  >
                    {ok && <Check className="h-3 w-3" strokeWidth={4} />}
                  </span>
                  {m}
                </li>
              );
            })}
          </ul>
        </div>
        {left !== null && <p className="text-center text-xs font-semibold text-muted">Còn {left} lượt AI hôm nay</p>}
      </aside>

      {/* Right: chat */}
      <section className="card flex h-[calc(100dvh-13rem)] min-h-[460px] flex-col overflow-hidden p-0 lg:h-[calc(100dvh-9rem)] lg:min-h-[520px]">
        {!aiReady && (
          <div className="border-b-2 border-line bg-gold-soft px-4 py-2 text-sm font-semibold">
            Máy chủ chưa có GEMINI_API_KEY nên AI chưa trả lời được. Bạn vẫn xem được tình huống mẫu.
          </div>
        )}
        <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {messages.map((m, i) =>
            m.role === "ai" ? <AiBubble key={i} turn={m} /> : <UserBubble key={i} turn={m} pending={!m.feedback && status === "thinking" && i === messages.length - 1} />,
          )}
          {status === "thinking" && (
            <div className="flex items-center gap-2 text-sm font-semibold text-muted">
              <Loader2 className="h-4 w-4 animate-spin" /> Miu đang nghe và chấm điểm…
            </div>
          )}
          <AnimatePresence>
            {hints && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wide text-muted">Bạn có thể nói…</p>
                {hints.map((h, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => void speak(h.en)}
                    className="flex w-full items-start gap-3 rounded-2xl border-2 border-dashed border-line/50 bg-gold-soft p-3 text-left transition-colors hover:border-line"
                  >
                    <Volume2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      <span className="block font-bold">{h.en}</span>
                      <span className="block text-sm text-ink-soft">{h.vi}</span>
                    </span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
          {(finishedByAi || turnLimitReached) && status !== "thinking" && (
            <div className="card flex flex-wrap items-center gap-3 bg-pink-faint p-4">
              <PartyPopper className="h-7 w-7 text-pink" aria-hidden />
              <p className="flex-1 font-bold">
                {finishedByAi ? "Bạn đã hoàn thành cuộc hội thoại!" : "Đã đủ số lượt nói cho buổi này."} Xem nhận xét tổng nhé.
              </p>
              <Button size="sm" onClick={end}>
                Xem kết quả
              </Button>
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="mx-4 mb-2 rounded-xl border-2 border-line bg-danger-soft px-3 py-2 text-sm font-bold text-danger">
            {error}
          </p>
        )}
        {recorder.error && status !== "recording" && (
          <p role="alert" className="mx-4 mb-2 rounded-xl border-2 border-line bg-danger-soft px-3 py-2 text-sm font-bold text-danger">
            {MIC_ERRORS[recorder.error]}
          </p>
        )}

        {/* Controls */}
        <div className="border-t-2 border-line bg-surface-2 p-3 sm:p-4">
          {status === "intro" ? (
            <Button size="lg" className="w-full" onClick={begin}>
              <Volume2 className="h-5 w-5" /> Bắt đầu hội thoại
            </Button>
          ) : typing ? (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const t = draft.trim();
                if (!t || status === "thinking") return;
                setDraft("");
                void send({ text: t });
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
                className="h-12 min-w-0 flex-1 rounded-xl border-2 border-line bg-surface px-3 font-semibold outline-none focus:shadow-brut-pink"
              />
              <Button type="submit" size="md" disabled={!draft.trim() || status === "thinking" || !aiReady} aria-label="Gửi">
                <Send className="h-5 w-5" />
              </Button>
            </form>
          ) : (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTyping(true)}
                className={buttonClass("secondary", "md")}
                aria-label="Gõ thay vì nói"
                title="Gõ thay vì nói"
              >
                <Keyboard className="h-5 w-5" />
              </button>

              <div className="flex flex-1 items-center justify-center gap-4">
                {status === "recording" ? (
                  <Waveform levels={recorder.levels} />
                ) : (
                  <span className="hidden text-sm font-semibold text-muted sm:block">
                    {status === "thinking" ? "Đang chấm…" : status === "ai-speaking" ? "Miu đang nói…" : "Bấm micro để nói"}
                  </span>
                )}
                <motion.button
                  type="button"
                  onClick={toggleMic}
                  disabled={status === "thinking" || !aiReady}
                  whileTap={{ scale: 0.92 }}
                  className={cn(
                    "relative grid h-16 w-16 shrink-0 place-items-center rounded-full border-2 border-line text-white shadow-brut transition-colors disabled:opacity-50",
                    status === "recording" ? "bg-danger" : "bg-pink",
                  )}
                  aria-label={status === "recording" ? "Dừng ghi âm và gửi" : "Bắt đầu nói"}
                >
                  {status === "recording" && <span className="absolute inset-0 animate-ping rounded-full bg-danger/40" />}
                  {status === "recording" ? <Square className="relative h-6 w-6" fill="currentColor" /> : <Mic className="h-7 w-7" />}
                </motion.button>
                {status === "recording" && (
                  <span className="tabular w-14 text-sm font-extrabold">
                    {recorder.seconds}s/{MAX_RECORD_SECONDS}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={getHints}
                disabled={hintLoading || status === "thinking" || status === "recording" || !aiReady}
                className={buttonClass("secondary", "md")}
                aria-label="Gợi ý câu trả lời"
                title="Gợi ý câu trả lời"
              >
                {hintLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lightbulb className="h-5 w-5" />}
              </button>
              <Button variant="dark" size="md" onClick={end} disabled={status === "thinking" || status === "recording"}>
                Kết thúc
              </Button>
            </div>
          )}
        </div>
      </section>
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

function AiBubble({ turn }: { turn: ChatTurn }) {
  const [showVi, setShowVi] = useState(false);
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex max-w-[85%] flex-col items-start gap-1">
      <div className="rounded-2xl rounded-tl-sm border-2 border-line bg-surface px-4 py-3 font-semibold shadow-brut-sm">
        {turn.en}
        {showVi && turn.vi && <p className="mt-1.5 border-t-2 border-dashed border-line/20 pt-1.5 text-sm text-ink-soft">{turn.vi}</p>}
      </div>
      <div className="flex gap-1">
        <button
          type="button"
          onClick={() => void speak(turn.en, { rate: 0.95 })}
          className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"
          aria-label="Nghe lại"
        >
          <Volume2 className="h-4 w-4" />
        </button>
        {turn.vi && (
          <button
            type="button"
            onClick={() => setShowVi((v) => !v)}
            aria-pressed={showVi}
            className={cn("grid h-7 w-7 place-items-center rounded-lg hover:bg-surface-2", showVi ? "text-pink" : "text-muted")}
            aria-label="Dịch sang tiếng Việt"
          >
            <Languages className="h-4 w-4" />
          </button>
        )}
      </div>
    </motion.div>
  );
}

function UserBubble({ turn, pending }: { turn: ChatTurn; pending: boolean }) {
  const [open, setOpen] = useState(true);
  const f = turn.feedback;
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ml-auto flex max-w-[85%] flex-col items-end gap-1.5">
      <div className="rounded-2xl rounded-tr-sm border-2 border-line bg-pink px-4 py-3 font-semibold text-white shadow-brut-sm">
        {pending && !turn.en ? (
          <span className="flex items-center gap-2">
            <Mic className="h-4 w-4" /> Đã ghi âm
          </span>
        ) : (
          turn.en
        )}
      </div>
      {f && (
        <div className="w-full rounded-2xl border-2 border-line bg-surface-2 text-sm">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="flex w-full items-center gap-2 px-3 py-2 text-left font-extrabold"
            aria-expanded={open}
          >
            <span className={cn("tabular rounded-lg border-2 border-line px-2 py-0.5 text-xs", scoreTone(f.score))}>{f.score}</span>
            {f.corrections.length === 0 ? "Chuẩn rồi!" : `${f.corrections.length} điểm cần sửa`}
            <ChevronDown className={cn("ml-auto h-4 w-4 transition-transform", open && "rotate-180")} />
          </button>
          {open && (
            <div className="space-y-2 border-t-2 border-dashed border-line/20 px-3 py-2">
              {f.corrections.map((c, i) => (
                <p key={i}>
                  <span className="text-danger line-through">{c.wrong}</span> → <span className="font-bold text-success">{c.right}</span>
                  <span className="block text-ink-soft">{c.explain_vi}</span>
                </p>
              ))}
              {f.better && (
                <p className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={() => void speak(f.better)}
                    className="mt-0.5 shrink-0 text-pink"
                    aria-label="Nghe câu tự nhiên hơn"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <span>
                    <span className="font-bold">Tự nhiên hơn: </span>
                    {f.better}
                  </span>
                </p>
              )}
              {f.tip_vi && (
                <p className="flex gap-1.5 text-ink-soft">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden /> {f.tip_vi}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
