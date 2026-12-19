"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { BookOpen, Clapperboard, Flag, GraduationCap, LocateFixed, MessageCircleHeart, RotateCcw, type LucideIcon } from "lucide-react";
import { Ground, Land, Pawn, RoundButton, Sky, Square, StartMark } from "@/features/plan/components/board-scene";
import { boardStops, layoutBoard } from "@/features/plan/lib/board";
import { rollOver } from "@/features/plan/lib/rollover";
import { shortDate, type PlanTask } from "@/features/plan/lib/tasks";
import { cn } from "@/shared/lib/utils";
import { BEAT, useBar } from "@/features/landing/lib/beat";
import { StepTitle } from "./pulse";

type Kind = "deck" | "lesson" | "video" | "speak" | "review";

const KIND: Record<Kind, { icon: LucideIcon; color: string; label: string }> = {
  deck: { icon: BookOpen, color: "#ff4d8d", label: "Từ vựng" },
  lesson: { icon: GraduationCap, color: "#7a5cf0", label: "Bài giảng" },
  video: { icon: Clapperboard, color: "#2f7fd8", label: "Nghe" },
  speak: { icon: MessageCircleHeart, color: "#16855b", label: "Nói" },
  review: { icon: RotateCcw, color: "#c2600a", label: "Ôn tập" },
};

/** The first week of an example plan: six study days from a Monday. */
const DATES = ["2026-01-05", "2026-01-06", "2026-01-07", "2026-01-08", "2026-01-09", "2026-01-10"];
const DAYS = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
/** Three study days in each week after that. */
const LATER = [
  ["2026-01-12", "2026-01-14", "2026-01-16"],
  ["2026-01-19", "2026-01-21", "2026-01-23"],
  ["2026-01-26", "2026-01-28", "2026-01-30"],
];
type Row = [day: number, kind: Kind, title: string, minutes: number];
type Later = [theme: string, ...days: [kind: Kind, title: string][]];
const GOALS: { name: string; castle: string; theme: string; week: Row[]; later: Later[] }[] = [
  {
    name: "đi du lịch",
    castle: "Tự tin đi du lịch một mình",
    theme: "Sân bay và khách sạn",
    later: [
      ["Ăn uống và mua sắm", ["deck", "Từ vựng nhà hàng"], ["speak", "Trả giá ở chợ"], ["video", "Nghe: món đặc sản"]],
      ["Xử lý rắc rối", ["lesson", "Thì hiện tại hoàn thành"], ["speak", "Báo mất hành lý"], ["deck", "Từ vựng sức khỏe"]],
      ["Kết bạn bốn phương", ["video", "Nghe: kể về quê mình"], ["deck", "Từ vựng văn hóa"], ["speak", "Làm quen ở nhà trọ"]],
    ],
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
    castle: "Phỏng vấn trôi chảy",
    theme: "Giới thiệu bản thân",
    later: [
      ["Kể về kinh nghiệm", ["lesson", "Thì hiện tại hoàn thành"], ["speak", "Kể một dự án cũ"], ["deck", "Từ vựng thành tích"]],
      ["Câu hỏi khó", ["video", "Nghe: buổi phỏng vấn"], ["speak", "Nói về điểm yếu"], ["lesson", "Câu điều kiện"]],
      ["Chốt lời mời", ["deck", "Từ vựng hợp đồng"], ["video", "Nghe: ngày ký hợp đồng"], ["speak", "Phỏng vấn thử trọn buổi"]],
    ],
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
    castle: "Tám chuyện không cần nghĩ",
    theme: "Làm quen và sở thích",
    later: [
      ["Rủ nhau đi chơi", ["deck", "Từ vựng giải trí"], ["speak", "Rủ bạn đi xem phim"], ["video", "Nghe: chọn chỗ ăn"]],
      ["Kể chuyện mình", ["lesson", "Thì quá khứ đơn"], ["speak", "Kể chuyến đi nhớ đời"], ["deck", "Từ vựng gia đình"]],
      ["Nói điều mình nghĩ", ["video", "Nghe: hai người tranh luận"], ["lesson", "Đưa ra ý kiến"], ["speak", "Tám tự do cùng Miu"]],
    ],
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

const task = (id: string, day: string, week: number, position: number, kind: Kind, title: string, minutes: number) =>
  ({ id, day, week, position, kind, title, minutes, note: null, moved_from: null, done_at: null }) as unknown as PlanTask;

/** The example plan after the given days of its first week were missed. The app's own rule does the moving. */
function planOf(goal: number, missed: number[]): PlanTask[] {
  let tasks = GOALS[goal].week.map(([d, kind, title, minutes], i) => task(`${goal}-${i}`, DATES[d], 1, i, kind, title, minutes));
  for (const d of missed) {
    const past = tasks.map((t) => (t.day < DATES[d] ? { ...t, done_at: t.day } : t));
    const { moves, drops } = rollOver({ tasks: past, today: DATES[d + 1], upcoming: DATES.slice(d + 1), start: DATES[0], weeks: 1 });
    tasks = tasks.filter((t) => !drops.includes(t.id)).map((t) => ({ ...t, ...moves.find((m) => m.id === t.id) }));
  }
  const later = GOALS[goal].later.flatMap(([, ...rows], w) => rows.map(([kind, title], i) => task(`${goal}-${w}-${i}`, LATER[w][i], w + 2, i, kind, title, 10)));
  return [...tasks, ...later];
}

export function RoadScene() {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { amount: 0.35 });
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [goal, setGoal] = useState(0);
  const [missed, setMissed] = useState<number[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [lookUp, setLookUp] = useState(false);
  // On its own, Miu walks the first week and then the view rises to the castle.
  const step = useBar(4, seen && picked === null && !lookUp, true) % 7;
  const atCastle = lookUp || (picked === null && step === 6);
  const day = picked ?? DATES[Math.min(step, 5)];

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const tasks = useMemo(() => planOf(goal, missed), [goal, missed]);
  const stops = useMemo(() => boardStops(tasks.map((t) => (t.day < day ? { ...t, done_at: t.day } : t))), [tasks, day]);
  const shape = stops.map((s) => s.week).join("");
  const board = useMemo(() => {
    if (!size.w) return null;
    return layoutBoard([1, 2, 3, 4].map((week) => ({ week, days: [...shape].filter((w) => w === String(week)).length })), size.w);
  }, [shape, size.w]);
  const at = stops.findIndex((s) => s.day >= day) + 1;
  const here = stops[at - 1];
  const week = DATES.indexOf(here.day);
  const themes = [GOALS[goal].theme, ...GOALS[goal].later.map((l) => l[0])];
  const wide = size.w >= 640;
  const top = !board || atCastle ? 0 : Math.max(0, Math.min(board.height - size.h, board.points[at].y - size.h * 0.6));

  function go(to: string | null) {
    setPicked(to);
    setLookUp(false);
  }
  function restart() {
    setMissed([]);
    go(null);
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
                restart();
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
          Miu kiểm tra trình độ của bạn rồi bày ra cả bàn cờ, mỗi ngày học một ô. Học xong ô nào, Miu nhảy tiếp ô đó, cho tới lâu đài.
        </p>

        <div className="mt-8 grid overflow-hidden rounded-[2rem] bg-white shadow-[0_10px_0_0_#7cc9aa] lg:grid-cols-[minmax(0,1fr)_21rem]">
          {/* The app's own board. The view follows Miu by itself, so the page keeps scrolling over it. */}
          <div ref={box} className="relative h-[25rem] overflow-hidden bg-gradient-to-b from-[#bfe3ff] via-[#ffd9ec] to-[#9bdb84] sm:h-[31rem]">
            {board && (
              <motion.div className="absolute inset-x-0 top-0" style={{ height: board.height }} initial={false} animate={{ y: -top }} transition={{ type: "spring", visualDuration: BEAT * 1.5, bounce: 0 }}>
                <Ground board={board} at={at} />
                <Sky board={board} goal={GOALS[goal].castle} won={false} />
                {board.lands.map((l) => (
                  <Land key={l.week} land={l} width={board.width} theme={themes[l.week - 1]} reached={here.week >= l.week} />
                ))}
                <StartMark x={board.points[0].x} y={board.points[0].y} />
                <ol>
                  {stops.map((s, i) => (
                    <Square key={s.day} stop={s} point={board.points[i + 1]} wide={wide} here={i + 1 === at} today={i + 1 === at} gift={stops[i + 1]?.week !== s.week} onOpen={() => go(s.day)} />
                  ))}
                </ol>
                <Pawn point={board.points[at]} hop={at} wide={wide} won={false} left={here.left} />
              </motion.div>
            )}
            <div className="absolute right-3 top-3 flex gap-2 text-ink">
              <RoundButton label="Xem đích" onClick={() => setLookUp(true)}>
                <Flag className="h-5 w-5" />
              </RoundButton>
              <RoundButton label="Về chỗ Miu" onClick={() => go(here.day)}>
                <LocateFixed className="h-5 w-5" />
              </RoundButton>
            </div>
          </div>

          {/* The day's tasks, the way the app lists them. */}
          <div className="flex min-h-[22rem] flex-col p-5 sm:p-6" aria-live={picked === null ? "off" : "polite"}>
            {atCastle ? (
              <>
                <p className="font-display text-2xl font-extrabold leading-tight">Cuối mỗi tuần</p>
                <p className="mt-3 text-lg font-bold leading-snug">Miu xem lại kết quả, chỉ ra chỗ bạn làm tốt và chỗ còn yếu, rồi xếp tuần sau cho vừa sức.</p>
              </>
            ) : (
              <>
                <p className="font-display text-2xl font-extrabold leading-tight">{week >= 0 ? DAYS[week] : shortDate(here.day)}</p>
                <p className="font-bold text-[#7a4a60]">
                  Còn {here.left} việc, khoảng {here.tasks.reduce((n, t) => n + t.minutes, 0)} phút
                </p>
                <ul className="mt-2 divide-y-2 divide-[#3b0f26]/5">
                  {here.tasks.map((t, i) => {
                    const k = KIND[t.kind as Kind];
                    return (
                      <motion.li key={t.id} className="flex items-center gap-3 py-3" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: BEAT / 2, delay: (i * BEAT) / 6 }}>
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white" style={{ backgroundColor: k.color }} aria-hidden>
                          <k.icon className="h-5 w-5" strokeWidth={2.5} />
                        </span>
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block font-display font-extrabold">{t.title}</span>
                          <span className={cn("block text-sm font-bold", t.moved_from ? "text-[#a34c08]" : "text-[#7a4a60]")}>{t.moved_from ? `Dời từ ${shortDate(t.moved_from)}` : k.label}</span>
                        </span>
                        <span className="tabular font-display font-extrabold">{t.minutes}′</span>
                      </motion.li>
                    );
                  })}
                </ul>
                <div className="mt-auto pt-4">
                  {missed.length > 0 && (
                    <p className="mb-3 text-sm font-bold">
                      Không sao, Miu đã chia bài lỡ vào mấy ngày nhẹ nhất sau đó.{" "}
                      <button type="button" onClick={restart} className="font-extrabold text-[#c41f5b] underline underline-offset-4">
                        Chơi lại từ đầu
                      </button>
                    </p>
                  )}
                  {week >= 0 && week < 5 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMissed((m) => [...m, week]);
                        go(DATES[week + 1]);
                      }}
                      className="key-3d w-full rounded-2xl bg-[#ffd45e] px-4 py-3 font-display font-extrabold [--key-edge:#c9962a]"
                    >
                      Lỡ mất hôm nay thì sao?
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
