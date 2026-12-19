"use client";

import { useMemo, useState } from "react";
import { ArrowRight, MicVocal, Repeat1, Snail } from "lucide-react";
import { saveVideoProgress } from "@/features/watch/actions";
import { compareHeard, type HeardResult } from "@/features/watch/lib/heard";
import { sayableLines } from "@/features/watch/lib/subtitles";
import { GameResult, useGameFinish } from "@/features/progress/components/game-shell";
import { Button } from "@/shared/ui/button";
import { ProgressBar } from "@/shared/ui/progress-bar";
import { SayLine } from "./say-line";
import type { LinePlayer } from "./use-line-player";
import type { StudioVideo } from "./video-studio";

const PER_ROUND = 8;

/** Shadowing: hear a line, say it right after, see which words came through. */
export function Shadowing({ video, player }: { video: StudioVideo; player: LinePlayer }) {
  const rounds = useMemo(() => {
    const pool = sayableLines(video.lines, 2, 16);
    return Array.from({ length: Math.ceil(pool.length / PER_ROUND) }, (_, k) => pool.slice(k * PER_ROUND, (k + 1) * PER_ROUND));
  }, [video.lines]);
  const [round, setRound] = useState(0);
  const [pos, setPos] = useState(-1); // -1 = intro
  // The best try for each line of the round, by place in the round.
  const [best, setBest] = useState<Record<number, HeardResult>>({});
  const { result, finish, reset } = useGameFinish("shadowing", video.slug);

  const items = rounds[round] ?? [];
  const line = pos >= 0 && pos < items.length ? video.lines[items[pos]] : null;

  function play(at: number, rate = 1) {
    player.setRate(rate);
    player.playLine(items[at], { once: true });
  }

  function start(r: number) {
    setRound(r);
    setPos(0);
    setBest({});
    reset();
    player.setRate(1);
    player.playLine(rounds[r][0], { once: true });
  }

  const totals = items.reduce(
    (sum, i, k) => {
      const r = best[k] ?? compareHeard(video.lines[i].en, []);
      return { correct: sum.correct + r.correct, total: sum.total + r.total };
    },
    { correct: 0, total: 0 },
  );
  const tried = Object.keys(best).length;

  function next() {
    const n = pos + 1;
    setPos(n);
    if (n < items.length) return play(n);
    player.pause();
    // A round where nothing was said is no practice.
    if (tried === 0) return;
    void finish(totals.correct, Math.max(1, totals.total));
    void saveVideoProgress({ videoId: video.id, watchedLines: player.reached });
  }

  if (!rounds.length) {
    return (
      <aside className="card p-6 text-center">
        <p className="font-display text-lg font-extrabold">Bài này chưa có câu vừa sức để nói theo.</p>
      </aside>
    );
  }

  if (pos >= items.length) {
    const clear = Object.values(best).filter((r) => r.correct === r.total).length;
    return (
      <div>
        {tried === 0 ? (
          <aside className="card p-6 text-center">
            <p className="font-display text-xl font-extrabold">Đoạn này bạn chưa nói câu nào</p>
            <p className="mt-1 text-ink-soft">Nói nhỏ thôi cũng được, thử lại nhé!</p>
            <Button size="lg" className="mt-4" onClick={() => start(round)}>
              Thử lại
            </Button>
          </aside>
        ) : (
          <GameResult
            score={totals.correct}
            total={totals.total}
            result={result}
            stats={[
              { label: "Câu rõ từng chữ", value: `${clear}/${items.length}` },
              { label: "Câu đã nói", value: tried },
            ]}
            onReplay={() => start(round)}
            backHref="/watch"
          />
        )}
        {round + 1 < rounds.length && (
          <Button variant="dark" size="lg" className="mx-auto mt-4 flex" onClick={() => start(round + 1)}>
            Đoạn tiếp theo <ArrowRight className="h-5 w-5" />
          </Button>
        )}
      </div>
    );
  }

  if (!line) {
    return (
      <aside className="card flex flex-col gap-4 p-6">
        <span className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-line bg-pink text-white shadow-brut-sm">
          <MicVocal className="h-7 w-7" />
        </span>
        <div>
          <h2 className="font-display text-2xl font-extrabold">Nói đuổi</h2>
          <p className="mt-1 text-ink-soft">Nghe một câu rồi nói theo ngay, bắt chước cả nhịp và giọng lên xuống. Từ nào chưa nghe ra sẽ được tô vàng để bạn thử lại.</p>
        </div>
        {rounds.length > 1 && (
          <label className="text-sm font-bold">
            Chọn đoạn
            <select value={round} onChange={(e) => setRound(Number(e.target.value))} className="mt-1 block h-11 w-full rounded-xl border-2 border-line bg-surface px-3 font-semibold">
              {rounds.map((r, k) => (
                <option key={k} value={k}>
                  Đoạn {k + 1}: câu {r[0] + 1} đến {r[r.length - 1] + 1}
                </option>
              ))}
            </select>
          </label>
        )}
        <Button size="lg" onClick={() => start(round)} disabled={!player.ready}>
          <MicVocal className="h-5 w-5" /> Bắt đầu {items.length} câu
        </Button>
      </aside>
    );
  }

  return (
    <aside className="card flex flex-col gap-5 p-5">
      <div className="flex items-center gap-3">
        <ProgressBar value={pos / items.length} className="flex-1" label="Tiến độ nói đuổi" />
        <span className="tabular text-sm font-extrabold text-muted">
          {pos + 1}/{items.length}
        </span>
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={() => play(pos)}>
          <Repeat1 className="h-5 w-5" /> Nghe lại
        </Button>
        <Button variant="secondary" onClick={() => play(pos, 0.75)} aria-label="Nghe chậm" title="Nghe chậm">
          <Snail className="h-5 w-5" />
        </Button>
      </div>
      <SayLine
        key={`${round}-${pos}`}
        text={line.en}
        vi={line.vi}
        onBeforeListen={player.pause}
        onResult={(r) => setBest((b) => (b[pos] && b[pos].correct >= r.correct ? b : { ...b, [pos]: r }))}
      />
      <Button size="lg" variant={best[pos] ? "primary" : "ghost"} className="w-full" onClick={next}>
        {best[pos] ? (pos + 1 < items.length ? "Câu tiếp" : "Xem kết quả") : "Bỏ qua câu này"} <ArrowRight className="h-5 w-5" />
      </Button>
    </aside>
  );
}
