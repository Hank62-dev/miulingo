"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Lightbulb, PenLine, Repeat1, Snail, Volume2 } from "lucide-react";
import { saveVideoProgress } from "@/features/watch/actions";
import { Button } from "@/shared/ui/button";
import { ProgressBar } from "@/shared/ui/progress-bar";
import { GameResult, useGameFinish } from "@/features/progress/components/game-shell";
import { diffDictation, type DiffWord } from "@/features/watch/lib/subtitles";
import { sfx } from "@/shared/lib/sfx";
import { cn } from "@/shared/lib/utils";
import { personalize } from "@/shared/lib/call-name";
import { useUser } from "@/features/shell/components/store-hydrator";
import type { LinePlayer } from "./use-line-player";
import type { StudioVideo } from "./video-studio";

const PER_ROUND = 8;

type Checked = { words: DiffWord[]; correct: number; total: number };

function maskHint(sentence: string) {
  return sentence
    .split(/\s+/)
    .map((w) => w.replace(/[A-Za-z]/g, (c, i) => (i === 0 ? c : "_")))
    .join(" ");
}

export function Dictation({ video, player }: { video: StudioVideo; player: LinePlayer }) {
  const user = useUser();
  // Lines that make good dictation: not too short, not too long.
  const pool = useMemo(
    () =>
      video.lines
        .map((l, i) => ({ i, n: l.en.split(/\s+/).filter(Boolean).length }))
        .filter((x) => x.n >= 3 && x.n <= 22)
        .map((x) => x.i),
    [video.lines],
  );
  const rounds = useMemo(() => {
    const r: number[][] = [];
    for (let k = 0; k < pool.length; k += PER_ROUND) r.push(pool.slice(k, k + PER_ROUND));
    return r;
  }, [pool]);

  const [round, setRound] = useState(0);
  const [pos, setPos] = useState(-1); // -1 = intro
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState<Checked | null>(null);
  const [hinted, setHinted] = useState(false);
  const [results, setResults] = useState<Checked[]>([]);
  const [replays, setReplays] = useState(0);
  const { result, finish, reset } = useGameFinish("dictation", video.slug);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const items = rounds[round] ?? [];
  const lineIdx = pos >= 0 ? items[pos] : -1;
  const line = lineIdx >= 0 ? video.lines[lineIdx] : null;
  const finished = pos >= items.length && items.length > 0;
  const totals = results.reduce((a, r) => ({ c: a.c + r.correct, t: a.t + r.total }), { c: 0, t: 0 });

  function playCurrent(i = lineIdx) {
    if (i < 0) return;
    player.playLine(i, { once: true });
    inputRef.current?.focus();
  }

  function start(r = round) {
    setRound(r);
    setPos(0);
    setResults([]);
    setInput("");
    setChecked(null);
    setHinted(false);
    setReplays(0);
    reset();
    playCurrent(rounds[r][0]);
  }

  function check() {
    if (!line || checked || !input.trim()) return;
    const d = diffDictation(line.en, input);
    setChecked(d);
    setResults((r) => [...r, d]);
    if (d.correct === d.total) sfx.correct();
    else if (d.correct / d.total >= 0.6) sfx.pop();
    else sfx.wrong();
  }

  function next() {
    // A skipped line counts as zero correct words.
    let all = results;
    if (!checked && line) {
      all = [...results, diffDictation(line.en, "")];
      setResults(all);
    }
    const n = pos + 1;
    setInput("");
    setChecked(null);
    setHinted(false);
    setPos(n);
    if (n < items.length) {
      playCurrent(items[n]);
      return;
    }
    const c = all.reduce((a, r) => a + r.correct, 0);
    const t = all.reduce((a, r) => a + r.total, 0);
    void finish(c, Math.max(1, t));
    void saveVideoProgress({
      videoId: video.id,
      watchedLines: player.reached,
      dictationPercent: t ? Math.round((c / t) * 100) : 0,
    });
  }

  if (pool.length === 0) {
    return (
      <aside className="card p-6 text-center">
        <p className="font-display text-lg font-extrabold">Bài này chưa có câu phù hợp để chép chính tả.</p>
      </aside>
    );
  }

  if (finished) {
    return (
      <div>
        <GameResult
          score={totals.c}
          total={totals.t}
          result={result}
          title={totals.c === totals.t ? "{ten} tai siêu thính!" : undefined}
          stats={[
            { label: "Câu đúng hoàn toàn", value: `${results.filter((r) => r.correct === r.total).length}/${results.length}` },
            { label: "Lượt nghe lại", value: replays },
          ]}
          onReplay={() => start(round)}
          backHref="/watch"
        />
        {round + 1 < rounds.length && (
          <Button variant="dark" size="lg" className="mx-auto mt-4 flex" onClick={() => start(round + 1)}>
            Đoạn tiếp theo <ArrowRight className="h-5 w-5" />
          </Button>
        )}
      </div>
    );
  }

  if (pos < 0) {
    return (
      <aside className="card flex flex-col gap-4 p-6">
        <span className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-line bg-pink text-white shadow-brut-sm">
          <PenLine className="h-7 w-7" />
        </span>
        <div>
          <h2 className="font-display text-2xl font-extrabold">Chép chính tả</h2>
          <p className="mt-1 text-ink-soft">
            Nghe từng câu rồi gõ lại đúng những gì bạn nghe. Không cần viết hoa hay dấu câu. Từ đúng sẽ hiện màu xanh, từ sai màu đỏ.
          </p>
        </div>
        {rounds.length > 1 && (
          <label className="text-sm font-bold">
            Chọn đoạn
            <select
              value={round}
              onChange={(e) => setRound(Number(e.target.value))}
              className="mt-1 block h-11 w-full rounded-xl border-2 border-line bg-surface px-3 font-semibold"
            >
              {rounds.map((r, k) => (
                <option key={k} value={k}>
                  Đoạn {k + 1} · câu {r[0] + 1}–{r.at(-1)! + 1}
                </option>
              ))}
            </select>
          </label>
        )}
        <Button size="lg" onClick={() => start(round)} disabled={!player.ready}>
          <Volume2 className="h-5 w-5" /> Bắt đầu · {items.length} câu
        </Button>
      </aside>
    );
  }

  return (
    <aside className="card flex flex-col gap-4 p-5">
      <div className="flex items-center gap-3">
        <ProgressBar value={pos / items.length} className="flex-1" label="Tiến độ chép chính tả" />
        <span className="tabular text-sm font-extrabold text-muted">
          {pos + 1}/{items.length}
        </span>
      </div>

      <div className="flex gap-2">
        <Button
          className="flex-1"
          onClick={() => {
            setReplays((n) => n + 1);
            player.setRate(1);
            playCurrent();
          }}
        >
          <Repeat1 className="h-5 w-5" /> Nghe lại
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setReplays((n) => n + 1);
            player.setRate(0.75);
            playCurrent();
          }}
          aria-label="Nghe chậm"
          title="Nghe chậm"
        >
          <Snail className="h-5 w-5" />
        </Button>
        <Button
          variant="secondary"
          onClick={() => setHinted(true)}
          disabled={hinted || !!checked}
          aria-label="Gợi ý chữ cái đầu"
          title="Gợi ý chữ cái đầu"
        >
          <Lightbulb className="h-5 w-5" />
        </Button>
      </div>

      {hinted && !checked && line && (
        <p className="rounded-xl border-2 border-dashed border-line/40 bg-gold-soft px-3 py-2 font-mono text-sm tracking-wide">
          {maskHint(line.en)}
        </p>
      )}

      <textarea
        ref={inputRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (checked) next();
            else check();
          }
        }}
        readOnly={!!checked}
        autoFocus
        rows={3}
        placeholder="Gõ những gì bạn nghe được…"
        aria-label="Câu bạn nghe được"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        className="w-full resize-none rounded-2xl border-2 border-line bg-surface p-3 text-lg font-semibold outline-none placeholder:text-muted focus:shadow-brut-pink read-only:bg-surface-2"
      />

      <AnimatePresence mode="wait">
        {checked && line ? (
          <motion.div key="res" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
            <div
              className={cn(
                "rounded-2xl border-2 border-line p-3",
                checked.correct === checked.total ? "bg-success-soft" : "bg-surface-2",
              )}
            >
              <p className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-muted">
                {checked.correct === checked.total ? personalize("Chính xác 100%, {ten} ơi!", user?.displayName) : `Đúng ${checked.correct}/${checked.total} từ`}
              </p>
              <p className="flex flex-wrap gap-1.5 text-lg font-bold leading-snug">
                {checked.words.map((w, k) => (
                  <span
                    key={k}
                    className={cn(
                      "rounded-md px-1",
                      w.correct ? "text-success" : "bg-danger-soft text-danger underline decoration-wavy decoration-1 underline-offset-4",
                    )}
                  >
                    {w.word}
                  </span>
                ))}
              </p>
              {line.vi && <p className="mt-2 text-sm text-ink-soft">{line.vi}</p>}
            </div>
            <Button size="lg" className="w-full" onClick={next}>
              {pos + 1 < items.length ? "Câu tiếp" : "Xem kết quả"} <ArrowRight className="h-5 w-5" />
            </Button>
          </motion.div>
        ) : (
          <motion.div key="check" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-[auto_1fr] gap-2">
            <Button variant="ghost" onClick={next} title="Bỏ qua câu này">
              Bỏ qua
            </Button>
            <Button size="lg" variant="success" onClick={check} disabled={!input.trim()}>
              <Check className="h-5 w-5" /> Kiểm tra
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
      <p className="text-center text-xs font-semibold text-muted">Enter để kiểm tra / sang câu · Shift+Enter xuống dòng</p>
    </aside>
  );
}
