"use client";

import { motion } from "framer-motion";
import { Mic } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { BEAT } from "@/features/landing/lib/beat";
import { Performer } from "./performer";
import { StepTitle } from "./pulse";

/** An example call. Each line comes in a set number of beats after the first, like turns in a real talk. */
const TALK = [
  { at: 1, side: "miu", text: "Hi! What can I get for you?" },
  { at: 3, side: "me", text: "I want one coffee." },
  { at: 4, side: "tip", text: "I'd like a coffee, please." },
  { at: 6, side: "miu", text: "Great choice! Hot or iced?" },
];

export function SpeakScene() {
  return (
    <section className="bg-[var(--berry)] text-white">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 md:grid-cols-[1fr_1.1fr] md:gap-16 md:pb-24 md:pt-16">
        <div className="relative order-2 mx-auto grid h-72 w-72 place-items-center sm:h-96 sm:w-96 md:order-1">
          {[0, 1].map((i) => (
            <span key={i} className="lp-ring absolute inset-8 rounded-full border-4 border-pink" style={{ animationDelay: `calc(var(--beat) * ${-2 * i})` }} aria-hidden />
          ))}
          <span className="absolute inset-8 rounded-full bg-pink" aria-hidden />
          <Performer who="miu" lift={12} className="h-64 sm:h-[21rem]" />
          <span className="absolute -bottom-2 grid h-16 w-16 place-items-center rounded-full bg-white text-[#e8306f] shadow-[0_5px_0_0_#ffb3cd]" aria-hidden>
            <Mic className="h-8 w-8" />
          </span>
        </div>

        <div className="order-1 md:order-2">
          <StepTitle text="Mở miệng nói, Miu trả lời ngay" className="text-center md:text-left" />
          <p className="mx-auto mt-5 max-w-lg text-balance text-center text-lg font-semibold text-white/85 md:mx-0 md:text-left">
            Gọi cà phê, hỏi đường, phỏng vấn xin việc. AI đóng vai người đối diện, nghe giọng bạn và chỉ cách nói tự nhiên hơn.
          </p>
          <motion.ol className="mt-8 flex flex-col gap-3" initial="off" whileInView="on" viewport={{ once: true, amount: 0.4 }}>
            {TALK.map((t) => (
              <motion.li
                key={t.text}
                variants={{
                  off: { opacity: 0, y: 24, scale: 0.8 },
                  on: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", visualDuration: BEAT * 0.75, bounce: 0.45, delay: t.at * BEAT } },
                }}
                className={cn(
                  "w-fit max-w-[85%] rounded-3xl px-5 py-3 font-display text-lg font-bold sm:text-xl",
                  t.side === "miu" && "origin-bottom-left self-start rounded-bl-md bg-white text-[#111]",
                  t.side === "me" && "origin-bottom-right self-end rounded-br-md bg-[#ffc9dc] text-[#111]",
                  t.side === "tip" && "origin-top-right self-end border-2 border-dashed border-[#ff9dc0]",
                )}
              >
                {t.side === "tip" && <span className="block font-sans text-sm font-bold text-[#ffc9dc]">Nói tự nhiên hơn</span>}
                <span lang="en">{t.text}</span>
              </motion.li>
            ))}
          </motion.ol>
        </div>
      </div>
    </section>
  );
}
