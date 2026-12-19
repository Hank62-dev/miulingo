"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Flag, LocateFixed, Play, X } from "lucide-react";
import { useUser } from "@/features/shell/components/store-hydrator";
import { boardStops, layoutBoard, pawnStep, type Board, type Stop } from "@/features/plan/lib/board";
import { shortDate, taskHref, type PlanTask } from "@/features/plan/lib/tasks";
import { sfx } from "@/shared/lib/sfx";
import { Ground, HOP_MS, Land, Pawn, RoundButton, Sky, Square, StartMark } from "./board-scene";
import { TaskRow } from "./task-row";

/** After a long break only the last few hops are played. */
const MAX_HOPS = 10;

type Props = {
  planId: string;
  goal: string;
  today: string;
  tasks: PlanTask[];
  themes: ({ theme: string } | undefined)[];
};

/**
 * The plan as a board game: a road of squares, one per study day, climbing from a meadow to a castle in the
 * clouds. Miu is the pawn and hops on whenever a day is finished. Every square opens that day's tasks.
 */
export function JourneyBoard({ planId, goal, today, tasks, themes }: Props) {
  const mascot = useUser()?.mascot;
  const frame = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const stops = useMemo(() => boardStops(tasks), [tasks]);
  const goalStep = pawnStep(stops);
  const { at, landed } = usePawn(`pl-board:${planId}`, goalStep);
  const finish = stops.length + 1;

  // The board is drawn for the exact width it has, so squares keep a comfortable size on every screen.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const board = useMemo(() => {
    if (!width || !stops.length) return null;
    const weeks = [...new Set(stops.map((s) => s.week))].map((week) => ({ week, days: stops.filter((s) => s.week === week).length }));
    return layoutBoard(weeks, width);
  }, [stops, width]);

  const lookAt = (step: number, behavior: ScrollBehavior) => {
    const el = scroller.current;
    if (!el || !board) return;
    // The castle is seen whole, from the goal above it down.
    el.scrollTo({ top: step >= finish ? 0 : board.points[step].y - el.clientHeight * 0.56, behavior });
  };
  // Follow Miu: at once when the board appears or is redrawn, smoothly while it hops.
  const drawn = useRef<Board | null>(null);
  useLayoutEffect(() => {
    lookAt(at, drawn.current === board ? "smooth" : "instant");
    drawn.current = board;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, board]);

  // Reaching the castle is worth a party, once per visit.
  const won = landed && goalStep === finish;
  useEffect(() => {
    if (!won || !frame.current) return;
    const r = frame.current.getBoundingClientRect();
    const origin = { x: (r.left + r.width / 2) / innerWidth, y: Math.max(0.1, (r.top + r.height / 2) / innerHeight) };
    void confetti({ particleCount: 140, spread: 100, startVelocity: 42, origin, colors: ["#ff4d8d", "#ffd34e", "#7fd5b2", "#9aa8ff"], disableForReducedMotion: true });
  }, [won]);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  if (!stops.length) return null;
  const here = stops[goalStep - 1];
  const next = here?.tasks.find((t) => !t.done_at);
  const shown = stops.find((s) => s.day === open);

  return (
    <section aria-labelledby="journey">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h2 id="journey" className="font-display text-2xl font-extrabold">
          Hành trình tới lâu đài
        </h2>
        <p className="tabular text-sm font-bold text-ink-soft">{goalStep === finish ? "Đã tới đích!" : `Ô ${goalStep} trên ${stops.length}, còn ${finish - goalStep} bước nữa là tới`}</p>
      </div>

      <div ref={frame} className="relative mt-3 overflow-hidden rounded-[28px] border-2 border-line bg-gradient-to-b from-[#bfe3ff] via-[#ffd9ec] to-[#9bdb84] shadow-brut">
        <div ref={scroller} tabIndex={0} aria-label="Bàn cờ, cuộn lên để xem đường tới đích" className="h-[min(640px,74dvh)] overflow-y-auto overflow-x-hidden outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {board && (
            <div className="relative dark:brightness-[.88]" style={{ height: board.height }}>
              <Ground board={board} at={at} />
              <Sky board={board} goal={goal} won={won} />
              {board.lands.map((l) => (
                <Land key={l.week} land={l} width={board.width} theme={themes[l.week - 1]?.theme} reached={at > 0 && (stops[at - 1]?.week ?? Infinity) >= l.week} />
              ))}
              <StartMark x={board.points[0].x} y={board.points[0].y} />
              <ol>
                {stops.map((s, i) => (
                  <Square
                    key={s.day}
                    stop={s}
                    point={board.points[i + 1]}
                    wide={board.width >= 640}
                    here={i + 1 === goalStep}
                    today={s.day === today}
                    gift={stops[i + 1]?.week !== s.week}
                    onOpen={() => setOpen(s.day)}
                  />
                ))}
              </ol>
              <Pawn config={mascot} point={board.points[Math.min(at, finish)]} hop={at} wide={board.width >= 640} won={won} left={landed ? (here?.left ?? 0) : 0} />
            </div>
          )}
        </div>

        <div className="absolute right-3 top-3 flex gap-2">
          <RoundButton label="Xem đích" onClick={() => lookAt(finish, "smooth")}>
            <Flag className="h-5 w-5" />
          </RoundButton>
          <RoundButton label="Về chỗ Miu" onClick={() => lookAt(at, "smooth")}>
            <LocateFixed className="h-5 w-5" />
          </RoundButton>
        </div>

        {!shown && next && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center">
            <Link
              href={taskHref(next)}
              className="key-3d pointer-events-auto flex h-14 min-w-0 max-w-md items-center gap-3 rounded-2xl bg-pink pl-4 pr-5 text-white [--key-depth:4px]"
            >
              <Play className="h-5 w-5 shrink-0 fill-current" aria-hidden />
              <span className="min-w-0 leading-tight">
                <span className="block text-xs font-bold">{here.day > today ? "Học trước ô này" : "Học để đi tiếp"}</span>
                <span className="block truncate font-display font-extrabold">{next.title}</span>
              </span>
            </Link>
          </div>
        )}

        <AnimatePresence>{shown && <DayPanel key={shown.day} stop={shown} today={today} onClose={() => setOpen(null)} />}</AnimatePresence>
      </div>
    </section>
  );
}

/**
 * Miu's step on the board: starts where the learner last saw it and hops to where it belongs.
 * `landed` is true once it is there.
 */
function usePawn(key: string, target: number) {
  const still = useReducedMotion();
  const [at, setAt] = useState(() => {
    if (typeof window === "undefined") return target;
    try {
      const seen = Number(localStorage.getItem(key) ?? 0);
      return seen > target ? target : Math.max(seen, target - MAX_HOPS);
    } catch {
      return target;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, String(target));
    } catch {}
  }, [key, target]);
  useEffect(() => {
    if (at === target) return;
    const jump = still || at > target;
    const t = setTimeout(
      () => {
        setAt(jump ? target : at + 1);
        if (!jump) sfx.pop();
      },
      jump ? 0 : HOP_MS + 60,
    );
    return () => clearTimeout(t);
  }, [at, target, still]);
  return { at, landed: at === target };
}

/** One day's tasks, over the lower part of the board. */
function DayPanel({ stop: s, today, onClose }: { stop: Stop; today: string; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  return (
    <motion.div
      role="dialog"
      aria-label={`Việc của ${shortDate(s.day)}`}
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", stiffness: 420, damping: 38 }}
      className="absolute inset-x-0 bottom-0 z-20 flex max-h-[72%] flex-col rounded-t-3xl border-t-2 border-line bg-surface-solid"
    >
      <div className="flex items-center gap-3 px-4 pt-3 sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-extrabold">
            {shortDate(s.day)}
            {s.day === today && <span className="text-pink-text"> hôm nay</span>}
          </p>
          <p className="text-sm font-semibold text-ink-soft">{s.left === 0 ? "Xong hết rồi, giỏi quá!" : `Còn ${s.left} việc, khoảng ${s.tasks.reduce((n, t) => n + (t.done_at ? 0 : t.minutes), 0)} phút`}</p>
        </div>
        <button ref={close} type="button" onClick={onClose} aria-label="Đóng" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/5">
          <X className="h-5 w-5" />
        </button>
      </div>
      <ul className="mt-1 divide-y-2 divide-line/5 overflow-y-auto px-4 pb-4 sm:px-6">
        {s.tasks.map((t) => (
          <TaskRow key={t.id} task={t} />
        ))}
      </ul>
    </motion.div>
  );
}
