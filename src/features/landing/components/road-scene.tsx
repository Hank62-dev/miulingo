"use client";

import { useRef, useState } from "react";
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { CalendarCheck, Flag, Map as MapIcon, PencilLine } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { BEAT } from "@/features/landing/lib/beat";
import { Performer } from "./performer";
import { StepTitle } from "./pulse";

const STOPS = [
  { icon: PencilLine, title: "Làm bài kiểm tra ngắn", body: "Câu hỏi khó dễ tự chỉnh theo bạn, để biết mình đang ở đâu." },
  { icon: MapIcon, title: "Nhận lộ trình của riêng bạn", body: "Miu chọn bài theo mục tiêu và số phút bạn rảnh mỗi ngày." },
  { icon: CalendarCheck, title: "Học một chút mỗi ngày", body: "Từ vựng, ngữ pháp, nghe hay nói, mở app là thấy hôm nay học gì. Lỡ một ngày thì bài tự dời sang hôm sau." },
  { icon: Flag, title: "Cuối tuần nhìn lại", body: "Xem đã tiến bộ ra sao, rồi tuần sau được xếp lại cho vừa sức." },
];
const STEP = 230;
const W = 120;
const stopX = (i: number) => (i % 2 ? 92 : 28);
const stopY = (i: number) => STEP * i + 110;
const H = stopY(STOPS.length - 1) + 90;
/** A ribbon through every stop. It leaves and arrives vertically, so the bends stay round. */
const PATH = STOPS.slice(1).reduce(
  (d, _, i) => `${d} C${stopX(i)} ${stopY(i) + STEP / 2} ${stopX(i + 1)} ${stopY(i + 1) - STEP / 2} ${stopX(i + 1)} ${stopY(i + 1)}`,
  `M${stopX(0)} ${stopY(0)}`,
);

export function RoadScene() {
  const box = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: box, offset: ["start 0.5", "end 0.75"] });
  // The spring gives Miu a little weight: it trails the scroll and settles.
  const spring = useSpring(scrollYProgress, { stiffness: 90, damping: 22, mass: 0.6 });
  const walk = still ? scrollYProgress : spring;
  const x = useMotionValue(stopX(0));
  const y = useMotionValue(stopY(0));
  const [reached, setReached] = useState(0);

  useMotionValueEvent(walk, "change", (p) => {
    const el = path.current;
    if (!el) return;
    const at = el.getPointAtLength(Math.min(1, Math.max(0, p)) * el.getTotalLength());
    x.set(at.x);
    y.set(at.y);
    setReached(STOPS.filter((_, i) => at.y >= stopY(i) - 12).length - 1);
  });

  return (
    <section className="mx-auto max-w-5xl px-5 pb-16 pt-12 md:pb-24 md:pt-16">
      <StepTitle text="Đi từng bước, có Miu dẫn đường" className="text-center" />
      <div ref={box} className="relative mt-8" style={{ height: H }}>
        <div className="absolute left-0 top-0 md:left-1/2 md:-ml-[60px]" style={{ width: W, height: H }} aria-hidden>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="overflow-visible">
            <path ref={path} d={PATH} fill="none" stroke="var(--pink-soft)" strokeWidth={22} strokeLinecap="round" />
            <motion.path d={PATH} fill="none" stroke="var(--pink)" strokeWidth={22} strokeLinecap="round" style={{ pathLength: walk }} />
            <path d={PATH} fill="none" stroke="#fff" strokeOpacity={0.75} strokeWidth={3} strokeLinecap="round" strokeDasharray="2 14" />
          </svg>
          <motion.div className="absolute left-0 top-0 z-10" style={{ x, y }}>
            <div className="w-max -translate-x-1/2 -translate-y-[88%]">
              <Performer who="miu" lift={10} className="h-24 sm:h-28" />
            </div>
          </motion.div>
        </div>
        <ol>
          {STOPS.map((s, i) => {
            const on = i <= reached;
            const right = i % 2 === 1;
            return (
              <li
                key={s.title}
                className={cn("absolute left-[8.75rem] right-0 md:right-auto md:w-[calc(50%-7rem)]", right ? "md:left-[calc(50%+7rem)]" : "md:left-0 md:text-right")}
                style={{ top: stopY(i) - 60 }}
              >
                <motion.div animate={{ opacity: on ? 1 : 0.5, x: on ? 0 : right ? 16 : -16 }} initial={false} transition={{ type: "spring", visualDuration: BEAT, bounce: 0.35 }}>
                  <s.icon className={cn("h-8 w-8 transition-colors", on ? "text-pink" : "text-muted", !right && "md:ml-auto")} strokeWidth={2.5} />
                  <h3 className="mt-2 font-display text-xl font-extrabold sm:text-2xl">{s.title}</h3>
                  <p className="mt-1 text-balance font-semibold text-ink-soft sm:text-lg">{s.body}</p>
                </motion.div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
