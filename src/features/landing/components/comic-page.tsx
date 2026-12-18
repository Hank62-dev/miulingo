"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { cn } from "@/shared/lib/utils";
import { BEAT } from "@/features/landing/lib/beat";
import { Performer } from "./performer";
import { StepTitle } from "./pulse";

/** The rest of the app, told as one comic page about the cast. */
export function ComicPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-5 md:pb-28 md:pt-16">
      <StepTitle text="Chuyện ở lớp Miu" className="text-center" />
      <div className="mt-10 grid gap-3 text-[#111] md:grid-cols-12 md:gap-x-0 md:gap-y-4">
        <Panel n={0} cut="right" bg="#ffd45e" className="md:col-span-7" caption="Từ nào sắp quên, Miu cho gặp lại đúng lúc đó.">
          <Say className="left-[5%] top-[7%]">Quả này là… e… ê…</Say>
          <Say className="right-[9%] top-[23%]" tail="right" at={1}>
            <b lang="en">Egg!</b> Biết ngay Mochi sắp quên mà.
          </Say>
          <Performer who="bunny" lift={10} className="absolute bottom-[15%] left-[5%] h-[36%] sm:left-[9%] sm:h-[46%]" />
          <Image src="/images/vocab-art/egg.webp" alt="" width={160} height={160} className="lp-sway absolute bottom-[17%] left-[38%] h-[18%] sm:left-[36%] sm:h-[24%] w-auto" />
          <Performer who="miu" off lift={8} className="absolute bottom-[15%] right-[5%] h-[36%] sm:right-[14%] sm:h-[43%]" />
        </Panel>

        <Panel n={1} cut="left" bg="#b9efd8" className="md:col-span-5 md:-ml-6" caption="Nói sai thì được sửa liền. Lỗi vào sổ để luyện lại.">
          <Say className="left-[12%] top-[7%]">
            <span lang="en">
              I <s className="decoration-[#e8306f] decoration-[3px]">go</s> home yesterday.
            </span>
          </Say>
          <motion.span
            lang="en"
            className="absolute right-[8%] top-[28%] font-display text-5xl font-extrabold text-[#e8306f] [-webkit-text-stroke:8px_#fff] [paint-order:stroke_fill] sm:text-6xl"
            initial={{ scale: 0, rotate: -30 }}
            whileInView={{ scale: 1, rotate: -8 }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{ type: "spring", visualDuration: BEAT / 2, bounce: 0.6, delay: BEAT * 1.5 }}
          >
            went!
          </motion.span>
          <Performer who="dragon" lift={12} className="absolute bottom-[14%] left-[20%] h-[52%]" />
        </Panel>

        <Panel n={0} cut="right" bg="#ff8fb5" className="md:col-span-5" caption="Dán link YouTube kèm phụ đề là thành bài nghe.">
          <Say className="left-[7%] top-[7%]">Video này tui tự chọn nha. Câu nào khó thì tua lại, rồi chép chính tả.</Say>
          <Performer who="penguin" off lift={14} className="absolute bottom-[17%] left-1/2 h-[43%] -translate-x-1/2" />
        </Panel>

        <Panel n={1} cut="left" bg="#3b0f26" className="md:col-span-7 md:-ml-6" caption="Phỏng vấn, sân bay, quán cà phê… Chọn một cảnh rồi nhập vai.">
          <Say className="right-[7%] top-[7%]" tail="right">
            <span lang="en">So, why should we hire you?</span>
          </Say>
          <Say className="left-[10%] top-[24%]" at={1}>
            <span lang="en">I am small, but I am very loud.</span>
          </Say>
          <Performer who="chick" lift={16} className="absolute bottom-[26%] left-[17%] h-[32%]" />
          <Performer who="miu" off lift={4} className="absolute bottom-[14%] right-[6%] h-[40%] sm:right-[13%] sm:h-[52%]" />
          <span className="absolute bottom-[12%] left-[9%] h-[15%] w-[34%] rounded-t-xl bg-[#8a4a2f]" />
        </Panel>

        <Panel n={0} cut="right" bg="#cfc4ff" className="md:col-span-7" caption="Có ngày nghỉ phép, lỡ một hôm chuỗi vẫn còn.">
          <Say className="left-[6%] top-[7%]">Chết, hôm qua quên học! Chuỗi 12 ngày của tui…</Say>
          <Say className="right-[9%] top-[27%]" tail="right" at={1}>
            Còn nguyên. Hôm qua tính là nghỉ phép.
          </Say>
          <Performer who="dragon" off lift={26} lean={-8} className="absolute bottom-[14%] left-[12%] h-[42%]" />
          <Performer who="bunny" lift={6} className="absolute bottom-[14%] right-[18%] h-[37%]" />
        </Panel>

        <Panel n={1} cut="left" bg="#ffc9dc" className="md:col-span-5 md:-ml-6" caption="Gặp từ lạ thì bấm vào, nghĩa hiện ra, lưu luôn vào sổ tay.">
          <Say className="left-[12%] top-[7%]">
            <b lang="en">Noodles</b> là mì. Lưu! Đói quá…
          </Say>
          <Performer who="chick" lift={10} className="absolute bottom-[14%] left-[16%] h-[42%]" />
          <Image src="/images/vocab-art/noodles.webp" alt="" width={260} height={260} className="lp-hop lp-off absolute bottom-[15%] right-[12%] h-[38%] w-auto" />
        </Panel>
      </div>
    </section>
  );
}

const CUT = {
  right: "md:[clip-path:polygon(0_0,100%_0,calc(100%-3rem)_100%,0_100%)]",
  left: "md:[clip-path:polygon(3rem_0,100%_0,100%_100%,0_100%)]",
};

/** A framed panel. Neighbours share a slanted gutter; the pair slams in half a beat apart. */
function Panel({ n, cut, bg, caption, className, children }: { n: number; cut: keyof typeof CUT; bg: string; caption: string; className?: string; children: React.ReactNode }) {
  return (
    <motion.figure
      className={cn("relative h-[25rem] bg-[#111]", CUT[cut], className)}
      initial={{ opacity: 0, scale: 1.12, rotate: n ? 2 : -2 }}
      whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ type: "spring", visualDuration: BEAT / 2, bounce: 0.3, delay: (n * BEAT) / 2 }}
    >
      <div className={cn("absolute inset-1 overflow-hidden", CUT[cut])} style={{ backgroundColor: bg }}>
        <span className="absolute inset-0 opacity-[0.13] [background-image:radial-gradient(#fff_32%,transparent_34%)] [background-size:14px_14px]" aria-hidden />
        {children}
        <figcaption className={cn("absolute inset-x-0 bottom-0 border-t-4 border-[#111] bg-white px-4 py-2.5 font-display text-base font-extrabold leading-snug sm:text-lg", cut === "right" ? "md:pr-16" : "md:pl-8")}>{caption}</figcaption>
      </div>
    </motion.figure>
  );
}

function Say({ children, className, tail = "left", at = 0 }: { children: React.ReactNode; className?: string; tail?: "left" | "right"; at?: number }) {
  return (
    <motion.p
      className={cn("absolute z-10 max-w-[80%] sm:max-w-[62%] rounded-[1.6rem] border-[3px] border-[#111] bg-white px-4 py-2 text-[0.95rem] font-bold leading-snug sm:text-lg", className)}
      style={{ originX: tail === "left" ? 0.2 : 0.8, originY: 1 }}
      initial={{ scale: 0 }}
      whileInView={{ scale: 1 }}
      viewport={{ once: true, amount: 0.8 }}
      transition={{ type: "spring", visualDuration: BEAT / 2, bounce: 0.5, delay: BEAT * (0.75 + at) }}
    >
      {children}
      <svg viewBox="0 0 24 20" className={cn("absolute -bottom-[17px] h-5 w-6", tail === "left" ? "left-7" : "right-7 -scale-x-100")} aria-hidden>
        <path d="M2 0 L4 17 L20 0" fill="#fff" stroke="#111" strokeWidth={3} strokeLinejoin="round" />
        <path d="M3.6 0H18" stroke="#fff" strokeWidth={4} />
      </svg>
    </motion.p>
  );
}
