"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUp, Headphones, Mic, Play, RotateCcw, SkipForward, Sparkles, Square } from "lucide-react";
import { assessSpeaking, savePlacement } from "@/features/plan/placement-actions";
import {
  appLevel,
  CEFR,
  cefrIndex,
  isRight,
  nextLevel,
  overallLevel,
  PER_SKILL,
  pickQuestion,
  shuffledOptions,
  SKILL_LABEL,
  SKILLS,
  skillLevel,
  speakingPrompt,
  startLevel,
  type Answer,
  type Cefr,
  type PlacementResult,
  type Question,
  type Skill,
  type SkillRecord,
} from "@/features/plan/lib/placement";
import { PLACEMENT_BANK } from "@/features/plan/lib/placement-bank";
import { useRecorder, MAX_RECORD_SECONDS } from "@/features/speak/components/use-recorder";
import { Mascot } from "@/features/mascot/components/mascot";
import { useUser } from "@/features/shell/components/store-hydrator";
import { canSpeak, speak } from "@/shared/lib/speech";
import { safeAction } from "@/shared/lib/safe-action";
import { cn } from "@/shared/lib/utils";

export const CEFR_VI: Record<Cefr, string> = { A1: "Mới bắt đầu", A2: "Sơ cấp", B1: "Trung cấp", B2: "Trung cấp cao", C1: "Cao cấp" };
const APP_LEVEL_VI = { Beginner: "Cơ bản", Intermediate: "Trung cấp", Advanced: "Nâng cao" } as const;
const MAX_PLAYS = 3;

type Step = "intro" | "quiz" | "speak" | "result";
type Speaking = { level: Cefr; comment: string; transcript: string };

/** The placement test, from the intro to the result. */
export function PlacementTest({ previous, hasPlan, aiReady }: { previous: PlacementResult | null; hasPlan: boolean; aiReady: boolean }) {
  const [step, setStep] = useState<Step>("intro");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [records, setRecords] = useState<Record<Skill, SkillRecord[]>>({ vocab: [], grammar: [], listening: [] });
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();

  const soFar = useMemo(() => overallLevel(SKILLS.map((s) => skillLevel(records[s]))), [records]);

  const save = (speaking: Speaking | null) =>
    startSave(async () => {
      setError(null);
      const r = await safeAction(savePlacement({ answers, speaking: speaking && { level: speaking.level, comment: speaking.comment } }));
      if (!r.ok) return setError(r.error);
      setResult(r.data);
      setStep("result");
    });

  const restart = () => {
    setAnswers([]);
    setRecords({ vocab: [], grammar: [], listening: [] });
    setResult(null);
    setStep("intro");
  };

  if (saving) return <Waiting title="Miu đang chấm bài…" text="Xem bạn đúng ở mức nào cho từng phần." />;

  return (
    <div className="mx-auto max-w-2xl">
      {error && (
        <p role="alert" className="mb-4 rounded-2xl bg-danger/10 px-4 py-3 font-bold text-danger">
          {error}
        </p>
      )}
      {step === "intro" && <Intro previous={previous} onStart={() => setStep("quiz")} />}
      {step === "quiz" && (
        <Quiz
          onDone={(a, r) => {
            setAnswers(a);
            setRecords(r);
            setStep("speak");
          }}
        />
      )}
      {step === "speak" && <SpeakPart level={soFar} aiReady={aiReady} onDone={save} />}
      {step === "result" && result && <ResultView result={result} previous={previous} hasPlan={hasPlan} onRetake={restart} />}
    </div>
  );
}

function Waiting({ title, text }: { title: string; text: string }) {
  const config = useUser()?.mascot;
  return (
    <div className="flex flex-col items-center py-16 text-center" role="status">
      <Mascot mood="thinking" config={config} size={160} />
      <p className="mt-4 font-display text-2xl font-extrabold">{title}</p>
      <p className="mt-2 max-w-sm font-semibold text-ink-soft">{text}</p>
    </div>
  );
}

/* ───────────────────────── Intro ───────────────────────── */

function Intro({ previous, onStart }: { previous: PlacementResult | null; onStart: () => void }) {
  const parts = [
    { label: "Từ vựng", text: "Chọn nghĩa của từ trong câu." },
    { label: "Ngữ pháp", text: "Chọn từ đúng điền vào chỗ trống." },
    { label: "Nghe", text: "Nghe một câu rồi trả lời." },
    { label: "Nói", text: "Không bắt buộc: nói 20–30 giây cho Miu nghe." },
  ];
  return (
    <section>
      <h2 className="font-display text-2xl font-extrabold sm:text-3xl">Bài kiểm tra trình độ</h2>
      <p className="mt-2 font-semibold leading-relaxed text-ink-soft">
        Khoảng 5–7 phút. Câu hỏi khó dần lên khi bạn trả lời đúng và dễ lại khi bạn sai, nên cứ làm thật lòng: không biết thì bấm &quot;Mình không biết&quot;.
      </p>
      <ol className="mt-6 divide-y-2 divide-line/10 border-y-2 border-line/10">
        {parts.map((p, i) => (
          <li key={p.label} className="flex items-baseline gap-4 py-3">
            <span className="w-6 shrink-0 font-display text-lg font-extrabold tabular text-pink">{i + 1}</span>
            <span>
              <span className="font-display font-extrabold">{p.label}</span>
              <span className="ml-2 font-semibold text-ink-soft">{p.text}</span>
            </span>
          </li>
        ))}
      </ol>
      {previous && (
        <p className="mt-5 text-sm font-bold text-ink-soft">
          Lần trước ({new Date(previous.created_at).toLocaleDateString("vi-VN")}): <span className="text-ink">{previous.overall}</span> · {CEFR_VI[previous.overall]}
        </p>
      )}
      <button type="button" onClick={onStart} className="key-3d mt-6 inline-flex h-14 items-center gap-2 rounded-2xl bg-pink px-7 font-display text-lg font-extrabold text-white">
        Bắt đầu <ArrowRight className="h-5 w-5" />
      </button>
    </section>
  );
}

/* ───────────────────────── Multiple choice ───────────────────────── */

function Quiz({ onDone }: { onDone: (answers: Answer[], records: Record<Skill, SkillRecord[]>) => void }) {
  const reduce = useReducedMotion();
  const [skillIdx, setSkillIdx] = useState(0);
  const [level, setLevel] = useState<Cefr>(startLevel());
  const [used, setUsed] = useState<Set<string>>(() => new Set());
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [records, setRecords] = useState<Record<Skill, SkillRecord[]>>({ vocab: [], grammar: [], listening: [] });
  const [picked, setPicked] = useState<string | null>(null);

  const skill = SKILLS[skillIdx];
  const question = useMemo(() => pickQuestion(PLACEMENT_BANK, skill, level, used), [skill, level, used]);
  const asked = records[skill].length;
  const total = SKILLS.length * PER_SKILL;
  const done = answers.length;

  const answer = (choice: string | null) => {
    if (!question || picked !== null) return;
    setPicked(choice ?? "");
    const right = isRight(question, choice);
    window.setTimeout(
      () => {
        const nextAnswers = [...answers, { id: question.id, choice }];
        const nextRecords = { ...records, [skill]: [...records[skill], { level: question.level, right }] };
        setAnswers(nextAnswers);
        setRecords(nextRecords);
        setPicked(null);
        if (nextRecords[skill].length >= PER_SKILL) {
          if (skillIdx + 1 >= SKILLS.length) return onDone(nextAnswers, nextRecords);
          setSkillIdx(skillIdx + 1);
          setLevel(startLevel());
        } else {
          setLevel(nextLevel(question.level, right));
        }
        setUsed(new Set([...used, question.id]));
      },
      reduce ? 0 : 220,
    );
  };

  if (!question) return null;

  return (
    <section aria-live="polite">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-display text-sm font-extrabold text-pink">
          Phần {skillIdx + 1}/{SKILLS.length} · {SKILL_LABEL[skill]}
        </p>
        <p className="text-sm font-bold tabular text-muted">
          Câu {asked + 1}/{PER_SKILL}
        </p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Tiến độ bài kiểm tra">
        <motion.div className="h-full rounded-full bg-pink" animate={{ width: `${(done / total) * 100}%` }} transition={{ duration: reduce ? 0 : 0.3 }} />
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={question.id}
          initial={reduce ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 }}
          transition={{ duration: 0.18 }}
          className="mt-8"
        >
          <QuestionPrompt q={question} />
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {shuffledOptions(question).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => answer(opt)}
                disabled={picked !== null}
                className={cn(
                  "min-h-14 rounded-2xl border-2 px-4 py-3 text-left font-display text-[17px] font-bold transition-colors",
                  picked === opt ? "border-line bg-pink text-white" : "border-line/20 bg-surface hover:border-pink hover:text-pink",
                )}
              >
                {opt}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => answer(null)} disabled={picked !== null} className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-muted hover:text-pink">
            <SkipForward className="h-4 w-4" /> Mình không biết
          </button>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

function QuestionPrompt({ q }: { q: Question }) {
  if (q.skill === "listening") return <ListenPrompt q={q} />;
  if (q.skill === "vocab" && q.word) {
    const at = q.prompt.indexOf(q.word);
    return (
      <div>
        <p className="font-display text-2xl font-extrabold leading-snug sm:text-[28px]">
          {q.prompt.slice(0, at)}
          <mark className="rounded-lg bg-pink-soft px-1.5 text-pink">{q.word}</mark>
          {q.prompt.slice(at + q.word.length)}
        </p>
        <p className="mt-3 font-semibold text-ink-soft">
          &quot;{q.word}&quot; trong câu này nghĩa là gì?
        </p>
      </div>
    );
  }
  const [before, after] = q.prompt.split("___");
  return (
    <div>
      <p className="font-display text-2xl font-extrabold leading-snug sm:text-[28px]">
        {before}
        <span className="mx-1 inline-block w-20 border-b-4 border-pink align-baseline" aria-label="chỗ trống" />
        {after}
      </p>
      <p className="mt-3 font-semibold text-ink-soft">Chọn từ đúng điền vào chỗ trống.</p>
    </div>
  );
}

function ListenPrompt({ q }: { q: Question }) {
  const [plays, setPlays] = useState(0);
  const [playing, setPlaying] = useState(false);
  const started = useRef(false);

  const play = async () => {
    if (playing || plays >= MAX_PLAYS || !q.audio) return;
    setPlaying(true);
    setPlays((n) => n + 1);
    await speak(q.audio, { rate: 0.9 });
    setPlaying(false);
  };

  // The learner just clicked an answer, so the browser lets this autoplay.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!canSpeak()) {
    return <p className="font-semibold text-danger">Trình duyệt này không đọc được tiếng Anh. Hãy bấm &quot;Mình không biết&quot; để qua phần nghe.</p>;
  }

  return (
    <div className="flex items-center gap-5">
      <button
        type="button"
        onClick={play}
        disabled={playing || plays >= MAX_PLAYS}
        aria-label={playing ? "Đang phát" : "Nghe câu"}
        className={cn("key-3d grid h-20 w-20 shrink-0 place-items-center rounded-full bg-pink text-white disabled:opacity-60", playing && "animate-pulse")}
      >
        {playing ? <Headphones className="h-8 w-8" /> : <Play className="ml-1 h-8 w-8" />}
      </button>
      <div>
        <p className="font-display text-2xl font-extrabold leading-snug">{q.prompt}</p>
        <p className="mt-1 text-sm font-bold text-muted">
          {plays >= MAX_PLAYS ? "Hết lượt nghe" : `Còn ${MAX_PLAYS - plays} lượt nghe`}
        </p>
      </div>
    </div>
  );
}

/* ───────────────────────── Speaking ───────────────────────── */

function SpeakPart({ level, aiReady, onDone }: { level: Cefr; aiReady: boolean; onDone: (s: Speaking | null) => void }) {
  const prompt = speakingPrompt(level);
  const rec = useRecorder();
  const [checking, startCheck] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [heard, setHeard] = useState<Speaking | null>(null);

  const record = async () => {
    setError(null);
    const blob = await rec.start();
    if (!blob) return;
    startCheck(async () => {
      const form = new FormData();
      form.set("level", level);
      form.set("audio", blob, "answer.webm");
      const r = await safeAction(assessSpeaking(form));
      if (!r.ok) return setError(r.error);
      setHeard({ level: r.data.level, comment: r.data.comment, transcript: r.data.transcript });
    });
  };

  if (checking) return <Waiting title="Miu đang nghe bạn nói…" text="Chấm độ trôi chảy, từ vựng, ngữ pháp và phát âm." />;

  if (heard) {
    return (
      <section>
        <p className="font-display text-sm font-extrabold text-pink">Phần 4 · Nói</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold">
          Phần nói: {heard.level} · {CEFR_VI[heard.level]}
        </h2>
        <p className="mt-3 font-semibold leading-relaxed text-ink-soft">{heard.comment}</p>
        <p className="mt-4 rounded-2xl bg-surface-2 px-4 py-3 text-sm font-semibold italic text-ink-soft">&quot;{heard.transcript}&quot;</p>
        <button type="button" onClick={() => onDone(heard)} className="key-3d mt-6 inline-flex h-14 items-center gap-2 rounded-2xl bg-pink px-7 font-display text-lg font-extrabold text-white">
          Xem kết quả <ArrowRight className="h-5 w-5" />
        </button>
      </section>
    );
  }

  return (
    <section>
      <p className="font-display text-sm font-extrabold text-pink">Phần 4 · Nói (không bắt buộc)</p>
      <h2 className="mt-1 font-display text-2xl font-extrabold leading-snug">{prompt.en}</h2>
      <p className="mt-2 font-semibold text-ink-soft">{prompt.vi}</p>
      <button type="button" onClick={() => speak(prompt.en)} className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-pink hover:underline">
        <Headphones className="h-4 w-4" /> Nghe câu hỏi
      </button>

      {!aiReady ? (
        <p className="mt-6 font-semibold text-ink-soft">Miu AI chưa được bật nên chưa chấm phần nói được.</p>
      ) : (
        <div className="mt-6 flex flex-wrap items-center gap-4">
          {rec.recording ? (
            <button type="button" onClick={rec.stop} className="key-3d inline-flex h-14 items-center gap-2 rounded-2xl bg-obsidian px-6 font-display text-lg font-extrabold text-white dark:bg-white dark:text-obsidian">
              <Square className="h-5 w-5" /> Xong ({rec.seconds}s/{MAX_RECORD_SECONDS}s)
            </button>
          ) : (
            <button type="button" onClick={record} className="key-3d inline-flex h-14 items-center gap-2 rounded-2xl bg-pink px-6 font-display text-lg font-extrabold text-white">
              <Mic className="h-5 w-5" /> Bấm để nói
            </button>
          )}
          {rec.recording && (
            <span className="flex h-10 items-center gap-[3px]" aria-hidden>
              {rec.levels.map((v, i) => (
                <span key={i} className="w-1 rounded-full bg-pink" style={{ height: `${8 + v * 32}px` }} />
              ))}
            </span>
          )}
          {!rec.recording && (
            <p className="flex items-center gap-1.5 text-sm font-semibold text-muted">
              <Sparkles className="h-4 w-4" /> Dùng 1 lượt Miu AI
            </p>
          )}
        </div>
      )}
      {rec.error && (
        <p role="alert" className="mt-3 font-bold text-danger">
          {rec.error === "denied" ? "Bạn chưa cho phép dùng micro." : "Không ghi âm được trên trình duyệt này."}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 font-bold text-danger">
          {error}
        </p>
      )}
      <button type="button" onClick={() => onDone(null)} disabled={rec.recording} className="mt-8 inline-flex items-center gap-1.5 font-display font-bold text-ink-soft hover:text-pink disabled:opacity-50">
        <SkipForward className="h-4 w-4" /> Bỏ qua phần nói, xem kết quả
      </button>
    </section>
  );
}

/* ───────────────────────── Result ───────────────────────── */

export function LevelScale({ label, level, before }: { label: string; level: Cefr | null; before?: Cefr | null }) {
  const at = level ? cefrIndex(level) : -1;
  const diff = level && before ? cefrIndex(level) - cefrIndex(before) : 0;
  return (
    <div className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3">
      <span className="font-display font-extrabold">{label}</span>
      <span className="grid grid-cols-5 gap-1" aria-label={level ? `${label}: ${level}` : `${label}: chưa làm`}>
        {CEFR.map((c, i) => (
          <span key={c} className={cn("h-3 rounded-full", i <= at ? "bg-pink" : "bg-surface-2")} />
        ))}
      </span>
      <span className="flex w-16 items-center justify-end gap-1 font-display font-extrabold tabular">
        {level ?? "–"}
        {diff > 0 && <ArrowUp className="h-4 w-4 text-success" aria-label="tăng" />}
        {diff < 0 && <ArrowDown className="h-4 w-4 text-danger" aria-label="giảm" />}
      </span>
    </div>
  );
}

function ResultView({ result, previous, hasPlan, onRetake }: { result: PlacementResult; previous: PlacementResult | null; hasPlan: boolean; onRetake: () => void }) {
  const router = useRouter();
  const config = useUser()?.mascot;
  const up = previous ? cefrIndex(result.overall) - cefrIndex(previous.overall) : 0;
  return (
    <section>
      <div className="flex items-center gap-5">
        <Mascot mood="happy" config={config} size={110} />
        <div>
          <p className="font-display text-sm font-extrabold text-pink">Trình độ của bạn</p>
          <p className="font-display text-5xl font-extrabold leading-none">{result.overall}</p>
          <p className="mt-1 font-bold text-ink-soft">
            {CEFR_VI[result.overall]} · lộ trình bắt đầu ở mức {APP_LEVEL_VI[appLevel(result.overall)]}
          </p>
        </div>
      </div>

      {previous && (
        <p className="mt-5 font-semibold text-ink-soft">
          {up > 0
            ? `Lên ${up} bậc so với lần trước (${previous.overall}). Giỏi quá!`
            : up === 0
              ? `Giữ nguyên ${previous.overall} như lần trước. Xem phần nào tăng ở bên dưới nhé.`
              : `Thấp hơn lần trước (${previous.overall}). Có thể hôm nay bạn mệt, đừng lo.`}
        </p>
      )}

      <div className="mt-6 space-y-3 border-t-2 border-line/10 pt-6">
        <LevelScale label="Từ vựng" level={result.vocab} before={previous?.vocab} />
        <LevelScale label="Ngữ pháp" level={result.grammar} before={previous?.grammar} />
        <LevelScale label="Nghe" level={result.listening} before={previous?.listening} />
        <LevelScale label="Nói" level={result.speaking} before={previous?.speaking} />
      </div>
      {result.comment && <p className="mt-4 font-semibold leading-relaxed text-ink-soft">{result.comment}</p>}

      <div className="mt-8 flex flex-wrap items-center gap-3 border-t-2 border-line/10 pt-6">
        <button
          type="button"
          onClick={() => {
            router.push("/lo-trinh");
            router.refresh();
          }}
          className="key-3d inline-flex h-14 items-center gap-2 rounded-2xl bg-pink px-7 font-display text-lg font-extrabold text-white"
        >
          {hasPlan ? "Về lộ trình" : "Tạo lộ trình theo kết quả này"} <ArrowRight className="h-5 w-5" />
        </button>
        <button type="button" onClick={onRetake} className="inline-flex h-14 items-center gap-2 px-3 font-display font-bold text-ink-soft hover:text-pink">
          <RotateCcw className="h-4 w-4" /> Làm lại
        </button>
        <Link href="/home" className="inline-flex h-14 items-center px-3 font-display font-bold text-ink-soft hover:text-pink">
          Trang chủ
        </Link>
      </div>
    </section>
  );
}
