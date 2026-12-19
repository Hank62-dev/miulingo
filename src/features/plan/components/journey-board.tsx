"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Flag, LocateFixed, Play, X } from "lucide-react";
import { Mascot } from "@/features/mascot/components/mascot";
import { useUser } from "@/features/shell/components/store-hydrator";
import { boardStops, layoutBoard, pawnStep, type Board, type Stop } from "@/features/plan/lib/board";
import { shortDate, taskHref, type PlanTask } from "@/features/plan/lib/tasks";
import { sfx } from "@/shared/lib/sfx";
import { cn } from "@/shared/lib/utils";
import { Art, Castle } from "./journey-art";
import { TaskRow } from "./task-row";

/** One hop takes this long; after a long break only the last few are played. */
const HOP_MS = 460;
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
              <Pawn point={board.points[Math.min(at, finish)]} hop={at} wide={board.width >= 640} won={won} left={landed ? (here?.left ?? 0) : 0} />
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

/** A hill's outline: gentle waves across the whole width. */
function hill(width: number, y: number, height: number, flip: boolean) {
  const n = width >= 640 ? 4 : 2;
  const w = width / n;
  let d = `M0 ${y}`;
  for (let i = 0; i < n; i++) d += `q${w / 2} ${(i % 2 === 0) === flip ? -height : height} ${w} 0`;
  return d;
}

/** The lands and the road, drawn as one picture under everything else. */
function Ground({ board: b, at }: { board: Board; at: number }) {
  const wide = b.width >= 640;
  const road = wide ? 46 : 36;
  const from = `M${b.points[0].x} ${b.points[0].y}`;
  const end = b.points.at(-1)!;
  const whole = from + b.road.join("");
  return (
    <svg width={b.width} height={b.height} className="absolute inset-0" aria-hidden>
      <defs>
        <linearGradient id="jb-sky" x2="0" y2="1">
          <stop stopColor="#8fd0ff" />
          <stop offset=".6" stopColor="#d9ccff" />
          <stop offset="1" stopColor="#ffd9ec" />
        </linearGradient>
        {b.lands.map((l) => (
          <linearGradient key={l.week} id={`jb-${l.week}`} x2="0" y2="1">
            <stop stopColor={l.scene.ground[0]} />
            <stop offset="1" stopColor={l.scene.ground[1]} />
          </linearGradient>
        ))}
        <pattern id="jb-dots" width="76" height="62" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
          <ellipse cx="16" cy="14" rx="9" ry="4" fill="#fff" opacity=".28" />
          <ellipse cx="54" cy="42" rx="6" ry="3" fill="#fff" opacity=".22" />
          <ellipse cx="44" cy="12" rx="3" ry="1.6" fill="#000" opacity=".07" />
          <ellipse cx="14" cy="46" rx="4" ry="2" fill="#000" opacity=".06" />
        </pattern>
      </defs>
      <rect width={b.width} height={b.lands.at(-1)!.top + 60} fill="url(#jb-sky)" />
      <g fill="none" strokeWidth={wide ? 15 : 11} opacity=".75">
        {["#ff8fae", "#ffc078", "#ffe27a", "#9fe0a8", "#8ecbff", "#c3a6ff"].map((c, i) => (
          <circle key={c} cx={end.x} cy={end.y + 20} r={(wide ? 250 : 158) - i * (wide ? 15 : 11)} stroke={c} />
        ))}
      </g>
      {/* Far lands first, so each nearer hill covers the foot of the one behind it. */}
      {[...b.lands].reverse().map((l) => {
        const edge = hill(b.width, l.top, wide ? 34 : 22, l.week % 2 === 0);
        const body = `${edge}V${l.bottom + 40}H0Z`;
        return (
          <g key={l.week}>
            <path d={edge} fill="none" stroke="#000" strokeOpacity=".12" strokeWidth="14" transform="translate(0 -5)" />
            <path d={body} fill={`url(#jb-${l.week})`} />
            <path d={body} fill="url(#jb-dots)" />
            <path d={edge} fill="none" stroke={l.scene.rim} strokeWidth="9" />
          </g>
        );
      })}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={whole} stroke="#5b3550" strokeOpacity=".28" strokeWidth={road + 6} transform="translate(0 9)" />
        <path d={whole} stroke="#c98f6d" strokeWidth={road + 5} transform="translate(0 4)" />
        <path d={whole} stroke="#fff3df" strokeWidth={road} />
        {/* The way already travelled */}
        <motion.g initial={false}>
          {b.road.slice(0, at).map((piece, i) => (
            <motion.path key={i} d={`M${b.points[i].x} ${b.points[i].y}${piece}`} stroke="#ff8fb8" strokeWidth={road - 10} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: HOP_MS / 1000, ease: "easeOut" }} />
          ))}
        </motion.g>
        <path d={whole} stroke="#fff" strokeOpacity=".95" strokeWidth={wide ? 5 : 4} strokeDasharray="1 17" />
      </g>
    </svg>
  );
}

/** A drawing standing on the board; its point is the middle of the picture. */
function Prop({ art, x, y, size, className }: { art: string; x: number; y: number; size: number; className?: string }) {
  return <Art name={art} className={cn("pointer-events-none absolute", className)} style={{ left: x - size / 2, top: y - size / 2, width: size, height: size }} />;
}

const SWAYING = new Set(["tree", "palm", "tulips", "lollipop"]);
const FLOATING = new Set(["balloon", "cloud", "sleepycloud", "skyisland", "ufo", "rocket", "planet", "star", "moon", "gem", "boat"]);

function Land({ land: l, width, theme, reached }: { land: Board["lands"][number]; width: number; theme?: string; reached: boolean }) {
  return (
    <>
      {l.props.map((p, i) => (
        <Prop key={i} {...p} className={SWAYING.has(p.art) ? "board-sway" : FLOATING.has(p.art) ? "board-float" : undefined} />
      ))}
      {/* A wooden sign at the gate of each land */}
      <div className="absolute -translate-y-1/2" style={{ top: l.sign.y, [l.sign.side]: l.sign.side === "left" ? l.sign.x : width - l.sign.x }}>
        <span aria-hidden className="absolute left-7 top-1/2 h-11 w-2 rounded-b bg-[#8f5a3c]" />
        <span aria-hidden className="absolute right-7 top-1/2 h-11 w-2 rounded-b bg-[#8f5a3c]" />
        <p className={cn("relative max-w-[216px] rounded-2xl border-2 border-[#7a4a30] px-3.5 py-1.5 leading-tight shadow-[0_4px_0_#7a4a30] sm:max-w-[350px]", reached ? "bg-[#ffe2b8] text-[#4d2c1b]" : "bg-[#f3e3d3] text-[#6d5040]")}>
          <span className="block text-xs font-bold">
            Tuần {l.week}, {l.scene.name}
          </span>
          <span className="block truncate font-display text-sm font-extrabold sm:text-base">{theme ?? `Chặng ${l.week}`}</span>
        </p>
      </div>
    </>
  );
}

function Sky({ board: b, goal, won }: { board: Board; goal: string; won: boolean }) {
  const wide = b.width >= 640;
  const end = b.points.at(-1)!;
  const castle = wide ? 216 : 168;
  return (
    <>
      <Prop art="cloud" x={b.width * 0.12} y={end.y - castle * 0.8} size={wide ? 130 : 78} className="board-drift" />
      <Prop art="cloud" x={b.width * 0.88} y={end.y - castle * 0.5} size={wide ? 140 : 84} className="board-drift [animation-delay:-5s]" />
      <div aria-hidden className="absolute rounded-full bg-[radial-gradient(closest-side,rgb(255_255_255/.9),transparent)]" style={{ left: end.x - castle, top: end.y - castle * 1.5, width: castle * 2, height: castle * 2 }} />
      <Castle className={cn("pointer-events-none absolute", won && "board-sway")} style={{ left: end.x - castle / 2, top: end.y + 8 - castle * 0.9, width: castle, height: castle * 0.9 }} />
      <Prop art="cloud" x={end.x - castle * 0.62} y={end.y - 2} size={castle * 0.56} />
      <Prop art="cloud" x={end.x + castle * 0.62} y={end.y + 4} size={castle * 0.62} />
      <p className="absolute left-1/2 w-max max-w-[min(78%,420px)] -translate-x-1/2 rounded-2xl border-2 border-line bg-white px-4 py-1.5 text-center leading-tight text-[#3b1d33] shadow-brut-sm" style={{ bottom: b.height - (end.y - castle * 1.02) }}>
        <span className="block text-xs font-bold text-[#b83266]">{won ? "Bạn đã tới đích!" : "Đích đến"}</span>
        <span className="line-clamp-2 font-display text-sm font-extrabold">{goal}</span>
      </p>
    </>
  );
}

function StartMark({ x, y }: { x: number; y: number }) {
  return (
    <span className="absolute grid h-9 -translate-y-1/2 place-items-center rounded-full border-2 border-line bg-[#2f9e6d] px-3 font-display text-xs font-extrabold text-white" style={{ left: Math.max(8, x - 40), top: y }}>
      Xuất phát
    </span>
  );
}

function Square({ stop: s, point: p, wide, here, today, gift, onOpen }: { stop: Stop; point: { x: number; y: number }; wide: boolean; here: boolean; today: boolean; gift: boolean; onOpen: () => void }) {
  const done = s.left === 0;
  const [weekday, date] = shortDate(s.day).split(", ");
  const w = wide ? 72 : 58;
  const h = w * 0.8;
  return (
    <li className="absolute" style={{ left: p.x - w / 2, top: p.y - h / 2, width: w, height: h }}>
      {here && <span aria-hidden className="board-pulse absolute -inset-2 rounded-[50%] border-4 border-white" />}
      <button
        type="button"
        onClick={() => {
          sfx.pop();
          onOpen();
        }}
        aria-label={`${weekday} ${date}${today ? ", hôm nay" : ""}: ${done ? "đã xong" : `còn ${s.left} trên ${s.tasks.length} việc`}${here ? ". Miu đang ở đây" : ""}`}
        className={cn(
          "relative grid h-full w-full place-content-center rounded-[50%] border-2 text-center font-display leading-none outline-none transition-[translate,box-shadow] duration-100 hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-white active:translate-y-1.5 active:shadow-[0_2px_0_var(--side)]",
          "shadow-[0_8px_0_var(--side),0_12px_10px_rgb(60_20_60/.25)]",
          done
            ? "border-[#b9791a] bg-[radial-gradient(circle_at_50%_25%,#ffe79a,#ffc53d)] text-[#6b3f05] [--side:#d18f1f]"
            : here
              ? "border-[#b0215c] bg-[radial-gradient(circle_at_50%_25%,#ff8db7,#f0377c)] text-white [--side:#b0215c]"
              : "border-[#b9a3b4] bg-[radial-gradient(circle_at_50%_25%,#ffffff,#f3e8f0)] text-[#5c4155] [--side:#c9b4c3]",
        )}
      >
        <span className="text-[11px] font-bold sm:text-xs">{weekday}</span>
        <span className="tabular mt-0.5 text-sm font-extrabold sm:text-lg">{date}</span>
      </button>
      {done && (
        <span aria-hidden className="pointer-events-none absolute -right-1 -top-2 grid h-6 w-6 place-items-center rounded-full border-2 border-white bg-[#1f9d68] text-white">
          <Check className="h-3.5 w-3.5" strokeWidth={4} />
        </span>
      )}
      {gift && !here && <Prop art={done ? "trophy" : "gift"} x={w / 2} y={-h * 0.28} size={wide ? 46 : 36} className={done ? undefined : "board-float"} />}
      {today && <span className="pointer-events-none absolute left-1/2 top-full mt-3 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#3b1d33] px-2 py-0.5 text-[11px] font-extrabold text-white">Hôm nay</span>}
    </li>
  );
}

/** Miu itself: slides to its square while it springs up and lands. */
function Pawn({ point: p, hop, wide, won, left }: { point: { x: number; y: number }; hop: number; wide: boolean; won: boolean; left: number }) {
  const config = useUser()?.mascot;
  const size = wide ? 108 : 80;
  const secs = HOP_MS / 1000;
  return (
    <motion.div className="pointer-events-none absolute left-0 top-0 z-10" initial={false} animate={{ x: p.x - size / 2, y: p.y - size * 1.1 - (wide ? 6 : 4) }} transition={{ duration: secs, ease: "easeInOut" }}>
      <motion.div key={hop} initial={{ y: 0 }} animate={{ y: [0, wide ? -58 : -42, 0], scaleY: [1, 1.08, 0.9, 1], scaleX: [1, 0.95, 1.08, 1] }} transition={{ y: { duration: secs, times: [0, 0.45, 1] }, scaleY: { duration: secs + 0.16, times: [0, 0.4, 0.8, 1] }, scaleX: { duration: secs + 0.16, times: [0, 0.4, 0.8, 1] } }} className="origin-bottom">
        <Mascot mood={won ? "happy" : "idle"} config={config} size={size} />
      </motion.div>
      {left > 0 && (
        <motion.span initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 22 }} className="absolute bottom-full left-1/2 mb-1 w-max -translate-x-1/2 rounded-full border-2 border-line bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#3b1d33]">
          Còn {left} việc
        </motion.span>
      )}
    </motion.div>
  );
}

function RoundButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="grid h-11 w-11 place-items-center rounded-full border-2 border-line bg-surface-solid shadow-brut-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none">
      {children}
    </button>
  );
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
