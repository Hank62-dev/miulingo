"use client";

import { useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useInView } from "framer-motion";
import { BookOpen, Check, Clapperboard, Flag, GraduationCap, MessageCircleHeart, RotateCcw, type LucideIcon } from "lucide-react";
import { rollOver } from "@/features/plan/lib/rollover";
import type { PlanTask } from "@/features/plan/lib/tasks";
import { cn } from "@/shared/lib/utils";
import { BEAT, useBar } from "@/features/landing/lib/beat";
import { Performer } from "./performer";
import { StepTitle } from "./pulse";

type Kind = "deck" | "lesson" | "video" | "speak" | "review";
type Task = Pick<PlanTask, "id" | "day" | "week" | "position" | "minutes" | "title" | "moved_from" | "done_at"> & { kind: Kind };

const KIND: Record<Kind, { icon: LucideIcon; color: string; label: string }> = {
  deck: { icon: BookOpen, color: "#ff4d8d", label: "Từ vựng" },
  lesson: { icon: GraduationCap, color: "#7a5cf0", label: "Bài giảng" },
  video: { icon: Clapperboard, color: "#2f7fd8", label: "Nghe" },
  speak: { icon: MessageCircleHeart, color: "#16855b", label: "Nói" },
  review: { icon: RotateCcw, color: "#c2600a", label: "Ôn tập" },
};

/** An example week: six study days from a Monday, then Sunday to look back. */
const DATES = ["2026-01-05", "2026-01-06", "2026-01-07", "2026-01-08", "2026-01-09", "2026-01-10"];
const DAYS = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"];
const SHORT = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
type Row = [day: number, kind: Kind, title: string, minutes: number];
const GOALS: { name: string; week: Row[] }[] = [
  {
    name: "đi du lịch",
    week: [
      [0, "deck", "Từ vựng ở sân bay", 6], [0, "speak", "Làm thủ tục sân bay", 8],
      [1, "review", "Ôn từ hôm qua", 4], [1, "video", "Nghe: ở quầy lễ tân", 7],
      [2, "deck", "Từ vựng khách sạn", 6], [2, "speak", "Nhận phòng khách sạn", 8],
      [3, "lesson", "Nhờ vả và đề nghị lịch sự", 8],
      [4, "deck", "Từ vựng món ăn", 6], [4, "video", "Nghe: gọi món", 5],
      [5, "speak", "Hỏi đường ở thành phố lạ", 8],
    ],
  },
  {
    name: "phỏng vấn xin việc",
    week: [
      [0, "lesson", "Viết CV bằng tiếng Anh", 8], [0, "deck", "Từ vựng công việc", 6],
      [1, "lesson", "Thì quá khứ đơn", 8],
      [2, "review", "Ôn từ công việc", 4], [2, "video", "Nghe: ngày đầu đi làm", 7], [2, "deck", "Từ vựng kỹ năng", 5],
      [3, "speak", "Phỏng vấn xin việc", 10],
      [4, "deck", "Từ vựng văn phòng", 6], [4, "video", "Nghe: một cuộc họp", 6],
      [5, "speak", "Thương lượng lương", 9],
    ],
  },
  {
    name: "nói chuyện với bạn bè",
    week: [
      [0, "deck", "Từ vựng sở thích", 6], [0, "speak", "Làm quen bạn mới", 8],
      [1, "lesson", "Thì hiện tại đơn", 8],
      [2, "video", "Nghe: hẹn đi cà phê", 6], [2, "deck", "Từ vựng cảm xúc", 6],
      [3, "review", "Ôn từ hay quên", 4], [3, "speak", "Đặt bàn và gọi món", 8],
      [4, "video", "Nghe: kể chuyện cuối tuần", 7],
      [5, "speak", "Tranh luận nhẹ nhàng", 9],
    ],
  },
];

/** The example week after the given days were missed. The app's own rule does the moving. */
function planOf(goal: number, missed: number[]): Task[] {
  let tasks: Task[] = GOALS[goal].week.map(([d, kind, title, minutes], i) => ({ id: `${goal}-${i}`, day: DATES[d], week: 1, position: i, kind, title, minutes, moved_from: null, done_at: null }));
  for (const d of missed) {
    const today = DATES[d + 1];
    const past = tasks.map((t) => (t.day < DATES[d] ? { ...t, done_at: t.day } : t));
    const { moves, drops } = rollOver({ tasks: past as unknown as PlanTask[], today, upcoming: DATES.slice(d + 1), start: DATES[0], weeks: 1 });
    tasks = tasks.filter((t) => !drops.includes(t.id)).map((t) => ({ ...t, ...moves.find((m) => m.id === t.id) }));
  }
  return tasks;
}

// Where the seven squares lie, in percent of the board: a wave on wide screens, a folded snake on phones.
const WIDE = [[7, 66], [21, 34], [36, 62], [51, 32], [65, 64], [79, 34], [93, 60]];
const TALL = [[17, 17], [50, 17], [83, 17], [83, 51], [50, 51], [17, 51], [50, 86]];
const widePath = WIDE.slice(1).reduce((d, [x, y], i) => `${d} C${(WIDE[i][0] + x) / 2} ${WIDE[i][1]} ${(WIDE[i][0] + x) / 2} ${y} ${x} ${y}`, `M-4 40 C0 40 2 66 ${WIDE[0].join(" ")}`);
const TALL_PATH = "M17 17 H83 C104 17 104 51 83 51 H17 C-6 51 -2 86 22 86 H50";

export function RoadScene() {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { amount: 0.35 });
  const [goal, setGoal] = useState(0);
  const [missed, setMissed] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const step = useBar(4, seen && picked === null, true);
  const day = picked ?? step % 7;
  const tasks = planOf(goal, missed);
  const todays = tasks.filter((t) => t.day === DATES[day]);

  function miss() {
    setMissed((m) => [...m, day]);
    setPicked(day + 1);
  }

  return (
    <section className="overflow-hidden bg-[#b9efd8] text-[#3b0f26]">
      <div className="mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-5 md:pb-20 md:pt-16">
        <StepTitle text="Bạn học tiếng Anh để…" className="text-center" />
        <div className="mt-6 flex flex-col items-center justify-center gap-3 md:flex-row md:gap-4" role="group" aria-label="Chọn mục tiêu học">
          {GOALS.map((g, i) => (
            <button
              key={g.name}
              type="button"
              aria-pressed={goal === i}
              onClick={() => {
                setGoal(i);
                setMissed([]);
                setPicked(null);
              }}
              className={cn(
                "key-3d rounded-2xl px-6 py-3 font-display text-xl font-extrabold sm:text-2xl",
                goal === i ? "bg-[#e8306f] text-white [--key-edge:#8f1743]" : "bg-white text-[#3b0f26] [--key-edge:#7cc9aa]",
              )}
            >
              {g.name}
            </button>
          ))}
        </div>
        <p className="mx-auto mt-6 max-w-2xl text-balance text-center text-lg font-bold sm:text-xl">
          Miu kiểm tra trình độ của bạn, rồi bày sẵn từng ngày học. Bạn chỉ việc đi tiếp.
        </p>

        <LayoutGroup id="lp-road">
          <div ref={box} className="relative mt-8 h-[26rem] md:mt-4 md:h-[27rem]">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {[
                { d: widePath, show: "max-md:hidden" },
                { d: TALL_PATH, show: "md:hidden" },
              ].map((p) => (
                <g key={p.show} className={p.show}>
                  <path d={p.d} stroke="#86d3b3" strokeWidth={56} vectorEffect="non-scaling-stroke" transform="translate(0 2.4)" />
                  <path d={p.d} stroke="#fff" strokeWidth={56} vectorEffect="non-scaling-stroke" />
                  <path d={p.d} stroke="#ffb3cd" strokeWidth={5} strokeDasharray="1 18" vectorEffect="non-scaling-stroke" />
                </g>
              ))}
            </svg>
            <Performer who="penguin" off lift={10} className="!absolute left-[27%] top-[74%] h-24 max-md:hidden" />
            <Performer who="bunny" lift={10} className="!absolute left-[56.5%] top-[76%] h-24 max-md:hidden" />
            <Performer who="dragon" off lift={10} className="!absolute left-[84%] top-[84%] h-24 max-md:hidden" />

            <ol>
              {SHORT.map((s, i) => {
                const here = day === i;
                const lost = missed.includes(i);
                const done = i < day && !lost;
                return (
                  <li
                    key={s}
                    className="absolute left-[var(--tx)] top-[var(--ty)] md:left-[var(--wx)] md:top-[var(--wy)]"
                    style={{ "--wx": `${WIDE[i][0]}%`, "--wy": `${WIDE[i][1]}%`, "--tx": `${TALL[i][0]}%`, "--ty": `${TALL[i][1]}%` } as React.CSSProperties}
                  >
                    <button
                      type="button"
                      onClick={() => setPicked(i)}
                      aria-current={here ? "date" : undefined}
                      aria-label={`${DAYS[i]}${lost ? ", đã lỡ" : ""}`}
                      className={cn(
                        "absolute grid h-[4.6rem] w-[4.6rem] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-display text-2xl font-extrabold transition-colors duration-200 sm:h-[5.4rem] sm:w-[5.4rem]",
                        done && "bg-[#ff4d8d] text-white shadow-[0_8px_0_0_#b81f55]",
                        here && "bg-[#ffd45e] shadow-[0_8px_0_0_#c9962a]",
                        lost && !here && "bg-[#d9d3d6] text-[#6b5a62] shadow-[0_8px_0_0_#a89da2]",
                        !done && !here && !lost && "bg-[#ffe3ec] shadow-[0_8px_0_0_#f0a5bf]",
                      )}
                    >
                      {done ? <Check className="h-9 w-9" strokeWidth={4} /> : i === 6 ? <Flag className="h-8 w-8" strokeWidth={2.8} /> : s}
                    </button>
                    {/* What is waiting on that day. Today's has already moved down to the list. */}
                    {!here && !done && (
                      <span className="pointer-events-none absolute bottom-7 left-0 flex -translate-x-1/2 gap-0.5 sm:bottom-8" aria-hidden>
                        {tasks.filter((t) => t.day === DATES[i]).map((t) => <Token key={t.id} task={t} small />)}
                      </span>
                    )}
                    {here && (
                      <motion.span layoutId="miu" className="pointer-events-none absolute -bottom-1 left-0 z-20 -ml-10 block w-20 sm:-ml-[3.25rem] sm:w-[6.5rem]" transition={{ type: "spring", visualDuration: BEAT, bounce: 0.3 }}>
                        <motion.span className="block" initial={{ y: 0 }} animate={{ y: [0, -70, 0] }} transition={{ duration: BEAT, ease: ["easeOut", "easeIn"] }}>
                          <Performer who="miu" lift={8} className="w-full" />
                        </motion.span>
                      </motion.span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Today's list, the way the app shows it. */}
          <div className="relative mx-auto mt-6 grid max-w-3xl gap-5 rounded-[2rem] bg-white p-5 sm:p-7 md:grid-cols-[auto_1fr] md:gap-9" aria-live={picked === null ? "off" : "polite"}>
            <div className="flex items-end justify-between gap-4 md:w-44 md:flex-col md:items-start md:justify-between">
              <div>
                <p className="font-display text-3xl font-extrabold leading-none sm:text-4xl">{DAYS[day]}</p>
                <p className="mt-2 text-lg font-bold text-[#7a4a60]">{day === 6 ? "Nhìn lại cả tuần" : todays.length ? `${todays.reduce((n, t) => n + t.minutes, 0)} phút là xong` : "Nghỉ xả hơi"}</p>
              </div>
              {day < 5 && todays.length > 0 && (
                <button type="button" onClick={miss} className="key-3d shrink-0 rounded-2xl bg-[#ffd45e] px-4 py-2.5 font-display text-base font-extrabold [--key-edge:#c9962a]">
                  Lỡ mất hôm nay
                </button>
              )}
            </div>
            <div className="min-h-[11.5rem]">
              {day === 6 ? (
                <p className="text-balance font-display text-xl font-extrabold leading-snug sm:text-2xl">
                  Miu đọc lại kết quả, chỉ ra chỗ bạn làm tốt và chỗ còn yếu, rồi xếp tuần sau cho vừa sức.
                </p>
              ) : (
                <ul className="space-y-3">
                  {todays.map((t) => (
                    <li key={t.id} className="flex items-center gap-4">
                      <Token task={t} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-lg font-extrabold leading-tight sm:text-xl">{t.title}</span>
                        <span className="block font-bold text-[#7a4a60]">
                          {t.moved_from ? <span className="text-[#b3540a]">Dời từ {SHORT[DATES.indexOf(t.moved_from)]}</span> : KIND[t.kind].label}
                        </span>
                      </span>
                      <span className="font-display font-extrabold tabular">{t.minutes}′</span>
                    </li>
                  ))}
                </ul>
              )}
              <AnimatePresence>
                {missed.length > 0 && (
                  <motion.p key={missed.length} className="mt-4 font-bold" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                    Không sao, Miu đã chia bài lỡ vào mấy ngày nhẹ nhất sau đó.{" "}
                    <button type="button" onClick={() => { setMissed([]); setPicked(0); }} className="font-extrabold text-[#c41f5b] underline underline-offset-4">
                      Chơi lại từ đầu
                    </button>
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>
        </LayoutGroup>
      </div>
    </section>
  );
}

/** One task as a game piece. It keeps its identity, so it flies between the days and the list. */
function Token({ task, small }: { task: Task; small?: boolean }) {
  const k = KIND[task.kind];
  return (
    <motion.span
      layoutId={task.id}
      className={cn("relative z-10 grid shrink-0 place-items-center text-white", small ? "h-9 w-9" : "h-12 w-12")}
      style={{ backgroundColor: k.color, borderRadius: 14, boxShadow: "0 0 0 3px #fff" }}
      transition={{ type: "spring", visualDuration: BEAT, bounce: 0.35 }}
    >
      <k.icon className={small ? "h-5 w-5" : "h-6 w-6"} strokeWidth={2.5} aria-hidden />
    </motion.span>
  );
}
