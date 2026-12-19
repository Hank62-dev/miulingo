"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, Dumbbell, Mic, RotateCcw, Trash2, X } from "lucide-react";
import { deleteMistake, setMistakeLearned } from "@/features/speak/actions";
import { fixedSentence, MISTAKE_GOAL, type Mistake } from "@/features/speak/lib/mistakes";
import { MistakeCard, type MistakeUpdate } from "./mistake-card";
import { Button, buttonClass } from "@/shared/ui/button";
import { SpeakButton } from "@/shared/components/speak-button";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { shuffle, cn } from "@/shared/lib/utils";

const ROUND = 8;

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
    update(m.id, { mastered: !m.mastered, practised: m.mastered ? 0 : MISTAKE_GOAL });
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
        onSaved={(m, patch) => update(m.id, patch)}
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
              {!m.mastered && m.practised > 0 && ` · đúng ${m.practised}/${MISTAKE_GOAL}, hẹn ôn ${new Date(m.next_review_at).toLocaleDateString("vi-VN")}`}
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

function Practice({ round, onSaved, onExit }: { round: Mistake[]; onSaved: (m: Mistake, update: MistakeUpdate) => void; onExit: () => void }) {
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const m = round[i];

  if (!m) {
    return (
      <div className="rounded-3xl bg-pink-faint p-8 text-center">
        <p className="font-display text-3xl font-extrabold">
          Sửa đúng {right}/{round.length}
        </p>
        <p className="mt-1 text-ink-soft">Miu sẽ hỏi lại sau vài ngày. Đúng {MISTAKE_GOAL} lần như vậy thì lỗi chuyển sang mục Đã nhớ.</p>
        <Button size="lg" className="mt-5" onClick={onExit}>
          Về sổ lỗi
        </Button>
      </div>
    );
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
          <MistakeCard
            mistake={m}
            last={i + 1 >= round.length}
            onSaved={(update) => onSaved(m, update)}
            onDone={(ok) => {
              if (ok) setRight((n) => n + 1);
              setI((n) => n + 1);
            }}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
