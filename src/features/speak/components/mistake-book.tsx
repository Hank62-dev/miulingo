"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, Dumbbell, Mic, RotateCcw, Trash2, X } from "lucide-react";
import { deleteMistake, practiseMistake, setMistakeLearned } from "@/features/speak/actions";
import { acceptedAnswers, loose } from "@/features/speak/lib/answers";
import { Button, buttonClass } from "@/shared/ui/button";
import { SpeakButton } from "@/shared/components/speak-button";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { sfx } from "@/shared/lib/sfx";
import { shuffle, cn } from "@/shared/lib/utils";
import { personalize } from "@/shared/lib/call-name";
import { useUser } from "@/features/shell/components/store-hydrator";

export type Mistake = {
  id: string;
  scenario_title: string | null;
  said: string | null;
  wrong: string;
  right_text: string;
  explain_vi: string | null;
  practised: number;
  mastered: boolean;
  created_at: string;
};

const ROUND = 8;

/** The learner's sentence split around the wrong part, so it can be underlined. */
function splitSaid(m: Mistake) {
  const said = m.said ?? "";
  const at = said.toLowerCase().indexOf(m.wrong.toLowerCase());
  if (at < 0) return null;
  return { before: said.slice(0, at), part: said.slice(at, at + m.wrong.length), after: said.slice(at + m.wrong.length) };
}

/** The learner's sentence with the first accepted fix in place, for reading aloud. */
function fixedSentence(m: Mistake) {
  const s = splitSaid(m);
  const r = acceptedAnswers(m.right_text)[0] ?? m.right_text;
  return s ? `${s.before}${r}${s.after}` : r;
}

/** Each accepted fix on its own, and each put back into the learner's sentence. */
function accepted(m: Mistake) {
  const s = splitSaid(m);
  return acceptedAnswers(m.right_text).flatMap((r) => (s ? [r, `${s.before}${r}${s.after}`] : [r])).map(loose);
}

export function MistakeBook({ initial }: { initial: Mistake[] }) {
  const [items, setItems] = useState(initial);
  const [round, setRound] = useState<Mistake[] | null>(null);
  const [showLearned, setShowLearned] = useState(false);
  const confirm = useConfirm();

  const todo = items.filter((m) => !m.mastered);
  const learned = items.filter((m) => m.mastered);
  const update = (id: string, patch: Partial<Mistake>) => setItems((list) => list.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  async function remove(m: Mistake) {
    const ok = await confirm({
      title: "Xoá lỗi này khỏi sổ?",
      description: `“${m.wrong}” → “${m.right_text}”. Bạn sẽ không luyện lại lỗi này nữa.`,
      confirmLabel: "Xoá",
      tone: "danger",
    });
    if (!ok) return;
    setItems((list) => list.filter((x) => x.id !== m.id));
    await deleteMistake(m.id);
  }

  async function toggleLearned(m: Mistake) {
    update(m.id, { mastered: !m.mastered, practised: m.mastered ? 0 : 2 });
    await setMistakeLearned(m.id, !m.mastered);
  }

  if (items.length === 0) {
    return (
      <div className="rounded-3xl bg-surface-2 p-8 text-center">
        <p className="font-display text-xl font-extrabold">Sổ còn trống</p>
        <p className="mx-auto mt-1 max-w-md text-ink-soft">
          Khi luyện nói, mỗi chỗ Miu sửa cho bạn sẽ được ghi vào đây để luyện lại. Bắt đầu một cuộc trò chuyện nhé!
        </p>
        <Link href="/speak" className={cn(buttonClass("primary", "lg"), "mt-5")}>
          <Mic className="h-5 w-5" /> Chọn tình huống
        </Link>
      </div>
    );
  }

  if (round) {
    return (
      <Practice
        round={round}
        onAnswer={(m, ok, res) => res && update(m.id, { practised: res.practised, mastered: res.mastered })}
        onExit={() => setRound(null)}
      />
    );
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center gap-4 rounded-3xl bg-pink-faint p-5">
        <div className="flex-1">
          <p className="font-display text-2xl font-extrabold tabular">
            {todo.length} lỗi cần luyện
          </p>
          <p className="text-sm font-semibold text-ink-soft">{learned.length} lỗi đã nhớ</p>
        </div>
        <Button size="lg" disabled={todo.length === 0} onClick={() => setRound(shuffle(todo).slice(0, ROUND))}>
          <Dumbbell className="h-5 w-5" /> Luyện {Math.min(todo.length, ROUND)} lỗi
        </Button>
      </section>

      {todo.length > 0 && <MistakeList items={todo} onToggle={toggleLearned} onRemove={remove} onPractise={(m) => setRound([m])} />}

      {learned.length > 0 && (
        <section>
          <button type="button" onClick={() => setShowLearned((v) => !v)} className="flex items-center gap-2 font-display text-lg font-extrabold" aria-expanded={showLearned}>
            Đã nhớ ({learned.length}) <ChevronDown className={cn("h-5 w-5 transition-transform", showLearned && "rotate-180")} />
          </button>
          {showLearned && <MistakeList items={learned} onToggle={toggleLearned} onRemove={remove} />}
        </section>
      )}
    </div>
  );
}

function MistakeList({
  items,
  onToggle,
  onRemove,
  onPractise,
}: {
  items: Mistake[];
  onToggle: (m: Mistake) => void;
  onRemove: (m: Mistake) => void;
  /** Practise just this one sentence. */
  onPractise?: (m: Mistake) => void;
}) {
  return (
    <ul className="mt-2 divide-y-2 divide-line/10">
      {items.map((m) => (
        <li key={m.id} className="flex items-start gap-3 py-4">
          <div className="min-w-0 flex-1">
            <p className="text-lg">
              <span className="text-danger line-through decoration-2">{m.wrong}</span>
              <ArrowRight className="mx-1.5 inline h-4 w-4 text-muted" aria-label="sửa thành" />
              <span className="font-bold text-success">{m.right_text}</span>
            </p>
            {m.explain_vi && <p className="mt-0.5 text-sm text-ink-soft">{m.explain_vi}</p>}
            <p className="mt-1 text-xs font-semibold text-muted">
              {m.scenario_title ?? "Luyện nói"} · {new Date(m.created_at).toLocaleDateString("vi-VN")}
              {!m.mastered && m.practised > 0 && ` · đúng ${m.practised}/2`}
            </p>
            {onPractise && (
              <button type="button" onClick={() => onPractise(m)} className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-xl bg-pink-faint px-3 text-sm font-extrabold text-pink hover:bg-pink-soft">
                <Dumbbell className="h-4 w-4" /> Luyện lại câu này
              </button>
            )}
          </div>
          <SpeakButton text={fixedSentence(m)} size="sm" />
          <button
            type="button"
            onClick={() => onToggle(m)}
            className={cn("grid h-11 w-11 place-items-center rounded-xl", m.mastered ? "bg-success text-white" : "bg-surface-2 text-ink-soft")}
            aria-label={m.mastered ? "Đánh dấu cần luyện lại" : "Đánh dấu đã nhớ"}
            title={m.mastered ? "Luyện lại" : "Đã nhớ"}
          >
            {m.mastered ? <RotateCcw className="h-4 w-4" /> : <Check className="h-4 w-4" strokeWidth={3} />}
          </button>
          <button type="button" onClick={() => onRemove(m)} className="grid h-11 w-11 place-items-center rounded-xl text-muted hover:bg-danger-soft hover:text-danger" aria-label="Xoá lỗi này">
            <Trash2 className="h-4 w-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Practice({
  round,
  onAnswer,
  onExit,
}: {
  round: Mistake[];
  onAnswer: (m: Mistake, ok: boolean, res: { practised: number; mastered: boolean } | null) => void;
  onExit: () => void;
}) {
  const user = useUser();
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState<boolean | null>(null);
  const [right, setRight] = useState(0);
  const m = round[i];

  if (!m) {
    return (
      <div className="rounded-3xl bg-pink-faint p-8 text-center">
        <p className="font-display text-3xl font-extrabold">
          Sửa đúng {right}/{round.length}
        </p>
        <p className="mt-1 text-ink-soft">Lỗi nào sửa đúng 2 lần liền sẽ chuyển sang mục Đã nhớ.</p>
        <Button size="lg" className="mt-5" onClick={onExit}>
          Về sổ lỗi
        </Button>
      </div>
    );
  }

  const parts = splitSaid(m);

  async function check() {
    if (checked !== null || !typed.trim()) return;
    const ok = accepted(m).includes(loose(typed));
    setChecked(ok);
    if (ok) {
      setRight((n) => n + 1);
      sfx.correct();
    } else sfx.wrong();
    const r = await practiseMistake(m.id, ok);
    onAnswer(m, ok, r.ok ? { practised: r.practised, mastered: r.mastered } : null);
  }

  function next() {
    setI((n) => n + 1);
    setTyped("");
    setChecked(null);
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6 flex items-center gap-3">
        <button type="button" onClick={onExit} className="grid h-10 w-10 place-items-center rounded-xl bg-surface-2" aria-label="Dừng luyện">
          <X className="h-5 w-5" />
        </button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={i} aria-valuemax={round.length} aria-label="Tiến độ">
          <div className="h-full rounded-full bg-pink transition-[width]" style={{ width: `${(i / round.length) * 100}%` }} />
        </div>
        <span className="text-sm font-bold tabular text-ink-soft">
          {i + 1}/{round.length}
        </span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={m.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
          <p className="text-sm font-bold text-pink">Sửa phần gạch dưới cho đúng</p>
          <p className="mt-2 font-display text-2xl font-bold leading-snug">
            {parts ? (
              <>
                {parts.before}
                <span className="rounded bg-danger-soft px-1 underline decoration-danger decoration-wavy decoration-2 underline-offset-4">{parts.part}</span>
                {parts.after}
              </>
            ) : (
              <span className="rounded bg-danger-soft px-1 underline decoration-danger decoration-wavy decoration-2 underline-offset-4">{m.wrong}</span>
            )}
          </p>
          {m.scenario_title && <p className="mt-1 text-xs font-semibold text-muted">Trong tình huống: {m.scenario_title}</p>}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (checked === null) void check();
              else next();
            }}
            className="mt-6"
          >
            {checked === null ? (
              <input
                autoFocus
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                className="h-14 w-full rounded-2xl border-2 border-line bg-surface px-4 font-display text-xl font-bold outline-none focus:shadow-brut-pink"
                placeholder="Gõ cách nói đúng…"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="done"
                aria-label="Cách nói đúng"
              />
            ) : (
              <div className={cn("rounded-2xl p-4", checked ? "bg-success-soft" : "bg-danger-soft")} aria-live="polite">
                <p className="font-display text-lg font-extrabold">{checked ? personalize("Chuẩn rồi, {ten} ơi!", user?.displayName) : "Chưa đúng"}</p>
                {!checked && (
                  <p className="mt-1">
                    Bạn gõ: <span className="line-through">{typed}</span>
                  </p>
                )}
                <div className="mt-2 flex items-center gap-2">
                  <p className="flex-1 text-lg">
                    Đúng là: <b>{m.right_text}</b>
                  </p>
                  <SpeakButton text={fixedSentence(m)} size="sm" />
                </div>
                {m.explain_vi && <p className="mt-1 text-sm text-ink-soft">{m.explain_vi}</p>}
              </div>
            )}
            <Button type="submit" size="lg" className="mt-4 w-full" disabled={checked === null && !typed.trim()}>
              {checked === null ? "Kiểm tra" : i + 1 >= round.length ? "Xem kết quả" : "Câu tiếp theo"}
            </Button>
          </form>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
