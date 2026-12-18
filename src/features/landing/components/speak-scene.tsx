"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { MessagesSquare, Mic, Phone, PhoneOff, Video } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { BEAT, useBar } from "@/features/landing/lib/beat";
import { Performer } from "./performer";
import { StepTitle } from "./pulse";

/** One talk, played on both phones at once. `at` is the beat a line starts on; words follow two a beat. */
type Line = { at: number; who: "miu" | "me"; en: string; mark?: { at: number; score: number; better?: string } };
const PICK_UP = 3;
const TALK: Line[] = [
  { at: 4, who: "miu", en: "Hi! What can I get for you?" },
  { at: 9, who: "me", en: "I want one coffee.", mark: { at: 12, score: 72, better: "I'd like a coffee, please." } },
  { at: 15, who: "miu", en: "Great choice! Hot or iced?" },
  { at: 19, who: "me", en: "Iced, please!", mark: { at: 21, score: 98 } },
  { at: 23, who: "miu", en: "Perfect. One iced coffee!" },
];
const LOOP = 30;
const words = (l: Line) => l.en.split(" ");
const speaking = (l: Line, t: number) => t >= l.at && t < l.at + Math.ceil(words(l).length / 2) + 1;

const MODES = [
  { id: "call", icon: Video, name: "Gọi video", line: "Miu nói, bạn trả lời, như gọi cho một người bạn. Chữ chạy theo từng lời." },
  { id: "chat", icon: MessagesSquare, name: "Nhắn tin", line: "Ngại nói thì gõ. Câu nào cũng được chấm điểm và gợi ý cách nói hay hơn." },
] as const;

export function SpeakScene() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.35 });
  const still = useReducedMotion();
  const beat = useBar(1, seen, true);
  const t = still ? LOOP - 3 : beat % LOOP;
  const [mode, setMode] = useState<"call" | "chat">("call");

  return (
    <section className="overflow-hidden bg-[var(--berry)] text-white">
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-12 md:pb-28 md:pt-16">
        <StepTitle text="Gọi cho Miu, hoặc nhắn tin" className="text-center" />
        <p className="mx-auto mt-5 max-w-xl text-balance text-center text-lg font-semibold text-white/85 sm:text-xl">
          Cùng một cuộc trò chuyện, đang gọi vẫn đổi sang nhắn được. Chọn cảnh quán cà phê, sân bay hay phỏng vấn rồi nói thôi.
        </p>

        {/* Phones show one at a time; wide screens have room for both. */}
        <div className="mx-auto mt-8 grid max-w-sm grid-cols-2 gap-3 md:hidden" role="group" aria-label="Chọn cách nói chuyện">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className={cn("key-3d inline-flex h-14 items-center justify-center gap-2 rounded-2xl font-display text-lg font-extrabold", mode === m.id ? "bg-[#ff4d8d] text-white [--key-edge:#a11a4a]" : "bg-white text-[#3b0f26] [--key-edge:#c8a3b3]")}
            >
              <m.icon className="h-5 w-5" aria-hidden /> {m.name}
            </button>
          ))}
        </div>

        <div ref={ref} className="mt-10 grid items-center justify-items-center gap-6 md:mt-14 md:grid-cols-[1fr_auto_auto_1fr] md:gap-8">
          {MODES.map((m) => (
            <div key={m.id} className={cn("contents", mode !== m.id && "max-md:hidden")}>
              <div className={cn("max-w-sm text-center max-md:order-2", m.id === "call" ? "md:order-1 md:text-right" : "md:order-4 md:text-left")}>
                <h3 className="font-display text-3xl font-extrabold max-md:sr-only lg:text-4xl">{m.name}</h3>
                <p className="text-balance text-lg font-semibold text-white/85 md:mt-3">{m.line}</p>
              </div>
              <motion.div
                className={cn("max-md:order-1", m.id === "call" ? "md:order-2" : "md:order-3 md:mt-16")}
                initial={{ opacity: 0, y: 120, rotate: 0 }}
                whileInView={{ opacity: 1, y: 0, rotate: m.id === "call" ? -3 : 3 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ type: "spring", visualDuration: BEAT * 1.5, bounce: 0.35, delay: m.id === "chat" ? BEAT / 2 : 0 }}
              >
                <div className={cn("relative h-[35rem] w-[17.5rem] rounded-[2.9rem] bg-[#111] p-2.5 shadow-[0_0_0_3px_#6d3a50,0_22px_0_0_#24070f]", m.id === "call" && t < PICK_UP && "lp-ringing")} aria-hidden>
                  <div className="relative h-full overflow-hidden rounded-[2.3rem]">{m.id === "call" ? <Call t={t} /> : <Chat t={t} />}</div>
                  <span className="absolute left-1/2 top-5 h-5 w-20 -translate-x-1/2 rounded-full bg-[#111]" />
                </div>
              </motion.div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Call({ t }: { t: number }) {
  const on = t >= PICK_UP;
  const line = TALK.findLast((l) => t >= l.at);
  const miuTalks = !!line && line.who === "miu" && speaking(line, t);
  const iTalk = !!line && line.who === "me" && speaking(line, t);
  const secs = Math.max(0, Math.round((t - PICK_UP) * BEAT));
  const sub = TALK.findLast((l) => l.who === "miu" && t >= l.at);
  return (
    <div className="flex h-full flex-col items-center bg-[#ff4d8d] pb-6 pt-14 text-center text-white">
      <p className="font-display text-2xl font-extrabold">Miu</p>
      <p className="font-bold tabular">{on ? `00:${String(secs).padStart(2, "0")}` : "đang gọi video…"}</p>
      <div className="relative mt-3 grid w-full flex-1 place-items-center">
        {(miuTalks || !on) &&
          [0, 1].map((i) => <span key={i} className="lp-ring absolute h-40 w-40 rounded-full border-4 border-white" style={{ animationDelay: `calc(var(--beat) * ${-2 * i})` }} />)}
        <span className="absolute h-44 w-44 rounded-full bg-white/25" />
        <Performer who="miu" lift={miuTalks ? 14 : 4} className="h-52" />
        {on && (
          <span className={cn("absolute bottom-0 right-4 flex h-14 w-20 items-center justify-center gap-1 rounded-2xl bg-[#3b0f26] transition-shadow", iTalk && "shadow-[0_0_0_4px_#fff]")}>
            {iTalk ? (
              Array.from({ length: 6 }, (_, i) => <span key={i} className="lp-bar h-7 w-1.5 rounded-full bg-[#ff9dc0]" style={{ animationDelay: `calc(var(--beat) * ${-((i * 3) % 8) / 8})` }} />)
            ) : (
              <span className="font-display text-sm font-extrabold">Bạn</span>
            )}
          </span>
        )}
      </div>
      <p className="flex min-h-[5.5rem] items-center px-5 font-display text-xl font-extrabold leading-snug" lang="en">
        {on && sub && !iTalk && (
          <span>
            {words(sub).map((w, i) => (
              <span key={i} className={cn("transition-opacity duration-150", t - sub.at < Math.floor(i / 2) && "opacity-45")}>
                {w}{" "}
              </span>
            ))}
          </span>
        )}
        {iTalk && line && <span className="w-full text-[#3b0f26]">{line.en}</span>}
      </p>
      <div className="flex gap-6">
        {on ? (
          <>
            <span className={cn("grid h-14 w-14 place-items-center rounded-full transition-colors", iTalk ? "bg-[#3b0f26] text-white" : "bg-white text-[#e8306f]")}>
              <Mic className="h-7 w-7" />
            </span>
            <span className="grid h-14 w-14 place-items-center rounded-full bg-[#c81e3c]">
              <PhoneOff className="h-6 w-6" />
            </span>
          </>
        ) : (
          <span className="lp-hop grid h-16 w-16 place-items-center rounded-full bg-[#16855b]" style={{ "--lift": "10px" } as React.CSSProperties}>
            <Phone className="h-8 w-8 fill-white" />
          </span>
        )}
      </div>
    </div>
  );
}

const pop = { initial: { opacity: 0, scale: 0.6, y: 16 }, animate: { opacity: 1, scale: 1, y: 0 }, transition: { type: "spring" as const, visualDuration: BEAT / 2, bounce: 0.45 } };

function Chat({ t }: { t: number }) {
  const next = TALK.find((l) => l.at > t);
  const typing = next && next.at - t <= 2 ? next.who : null;
  return (
    <div className="flex h-full flex-col bg-[#fff0f5] text-[#111]">
      <div className="flex items-center gap-3 bg-white px-4 pb-3 pt-12">
        <Image src="/images/mascot/miu-face.webp" alt="" width={88} height={88} className="h-11 w-11 rounded-full bg-[#ffc9dc] object-contain" />
        <div>
          <p className="font-display text-lg font-extrabold leading-tight">Miu</p>
          <p className="text-sm font-bold text-[#7a4a60]">Gọi đồ ở quán cà phê</p>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-2 overflow-hidden px-3 pb-3">
        {TALK.filter((l) => t >= l.at).map((l) => (
          <motion.div key={l.at} layout="position" {...pop} className={cn("flex shrink-0 flex-col gap-1.5", l.who === "me" ? "origin-bottom-right items-end" : "origin-bottom-left items-start")}>
            <p lang="en" className={cn("max-w-[85%] rounded-2xl px-3.5 py-2 text-[0.95rem] font-bold", l.who === "me" ? "rounded-br-sm bg-[#e8306f] text-white" : "rounded-bl-sm bg-white")}>
              {l.en}
            </p>
            {l.mark && t >= l.mark.at && (
              <motion.p {...pop} className="flex max-w-[95%] origin-top-right items-center gap-2 text-sm font-bold">
                <span className={cn("rounded-full px-2 py-0.5 font-extrabold tabular", l.mark.score >= 85 ? "bg-[#12764f] text-white" : "bg-[#ffd45e]")}>{l.mark.score}</span>
                {l.mark.better ? <span lang="en" className="text-[#12764f]">{l.mark.better}</span> : "Chuẩn rồi!"}
              </motion.p>
            )}
          </motion.div>
        ))}
        {typing === "miu" && (
          <motion.span {...pop} className="flex w-fit shrink-0 gap-1.5 rounded-2xl rounded-bl-sm bg-white px-4 py-3.5">
            {[0, 1, 2].map((i) => <span key={i} className="lp-bar h-2 w-2 rounded-full bg-[#e8306f]" style={{ animationDelay: `calc(var(--beat) * ${-i / 3})` }} />)}
          </motion.span>
        )}
      </div>
      <div className="flex items-center gap-2 bg-white px-3 pb-5 pt-3">
        <span className="flex h-11 min-w-0 flex-1 items-center truncate rounded-full bg-[#fff0f5] px-4 text-[0.95rem] font-bold" lang={typing === "me" ? "en" : undefined}>
          {typing === "me" && next ? next.en.slice(0, Math.ceil(next.en.length * (next.at - t === 2 ? 0.45 : 1))) : <span className="text-[#8a6576]">Gõ hoặc nói…</span>}
        </span>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#e8306f] text-white">
          <Mic className="h-5 w-5" />
        </span>
      </div>
    </div>
  );
}
