"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowLeft, Brain, Captions, ChevronDown, Columns2, Flag, Languages, Lightbulb, MessagesSquare, Mic, PhoneOff, PictureInPicture2, Video } from "lucide-react";
import type { FaceState } from "@/features/mascot/components/live-face";
import { Mascot } from "@/features/mascot/components/mascot";
import { AiMessage, MyMessage, Typing } from "@/features/speak/components/chat-items";
import { Feedback } from "@/features/speak/components/feedback";
import { MiuFace } from "@/features/speak/components/miu-face";
import type { TurnFeedback } from "@/features/speak/lib/scenarios";
import { clock, type MsgItem } from "@/features/speak/lib/thread";
import { cn } from "@/shared/lib/utils";
import { BEAT, useBar } from "@/features/landing/lib/beat";
import { Performer } from "./performer";
import { StepTitle } from "./pulse";

/** One talk, played as a call and as a chat at once. `at` is the beat a line starts on; words follow two a beat. */
type Line = { at: number; who: "miu" | "me"; en: string; vi: string; spoken?: boolean; markAt?: number; feedback?: TurnFeedback };
const PICK_UP = 3;
const TALK: Line[] = [
  { at: 4, who: "miu", en: "Hi! What can I get for you?", vi: "Chào bạn! Bạn dùng gì nhỉ?" },
  {
    at: 9,
    who: "me",
    en: "I want one coffee.",
    vi: "",
    spoken: true,
    markAt: 12,
    feedback: { score: 72, corrections: [{ wrong: "I want", right: "I'd like", explain_vi: "Gọi món thì nói vậy lịch sự hơn." }], better: "I'd like a coffee, please.", tip_vi: "" },
  },
  { at: 15, who: "miu", en: "Great choice! Hot or iced?", vi: "Chọn chuẩn đó! Nóng hay đá?" },
  { at: 19, who: "me", en: "Iced, please!", vi: "", markAt: 21, feedback: { score: 98, corrections: [], better: "", tip_vi: "" } },
  { at: 23, who: "miu", en: "Perfect. One iced coffee!", vi: "Tuyệt. Một cà phê đá nhé!" },
];
const LOOP = 30;
/** The call shows its tricks along the way: the screen splits, and Miu's line turns Vietnamese. */
const SPLIT = [14, 26];
const TRANSLATE = [17, 23];
const REMEMBERED = 22;
const during = ([from, to]: number[], t: number) => t >= from && t < to;
const speaking = (l: Line, t: number) => t >= l.at && t < l.at + Math.ceil(l.en.split(" ").length / 2) + 1;
/** A fixed wave for the voice message. Rounded, so server and browser write the same number. */
const BARS = Array.from({ length: 22 }, (_, i) => Math.round((0.25 + 0.7 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45))) * 100) / 100);

const MODES = [
  { id: "call", icon: Video, name: "Gọi video", line: "Thấy mặt nhau, chia đôi màn hình, bấm một cái là câu của Miu ra tiếng Việt. Bí thì xin gợi ý." },
  { id: "chat", icon: MessagesSquare, name: "Nhắn tin", line: "Gõ hoặc gửi tin thoại. Câu nào cũng được chấm điểm, sửa lỗi và gợi ý cách nói hay hơn." },
] as const;

export function SpeakScene() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.2 });
  const near = useInView(ref, { once: true });
  const still = useReducedMotion();
  const beat = useBar(1, seen, true);
  const t = still ? 22 : beat % LOOP;
  const [mode, setMode] = useState<"call" | "chat">("call");

  return (
    <section className="overflow-hidden bg-[var(--berry)] text-white">
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-12 md:pb-28 md:pt-16">
        <StepTitle text="Gọi cho Miu, hoặc nhắn tin" className="text-center" />
        <p className="mx-auto mt-5 max-w-2xl text-balance text-center text-lg font-semibold text-white/85 sm:text-xl">
          Nhập vai ở quán cà phê, sân bay, buổi phỏng vấn, hoặc tám chuyện tự do như hai người bạn. Miu nhớ chuyện bạn kể để lần sau hỏi tiếp.
        </p>

        {/* Small screens show one at a time; wide ones have room for both. */}
        <div className="mx-auto mt-8 grid max-w-sm grid-cols-2 gap-3 lg:hidden" role="group" aria-label="Chọn cách nói chuyện">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className={cn(
                "key-3d inline-flex h-14 items-center justify-center gap-2 rounded-2xl font-display text-lg font-extrabold",
                mode === m.id ? "bg-[#ff4d8d] text-white [--key-edge:#a11a4a]" : "bg-white text-[#3b0f26] [--key-edge:#c8a3b3]",
              )}
            >
              <m.icon className="h-5 w-5" aria-hidden /> {m.name}
            </button>
          ))}
        </div>

        <div ref={ref} className="mt-10 grid items-end justify-items-center gap-10 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-12">
          {MODES.map((m) => (
            <div key={m.id} className={cn("flex w-full flex-col items-center gap-7", m.id === "chat" && "lg:w-[21rem]", mode !== m.id && "max-lg:hidden")}>
              <motion.div
                className={cn(m.id === "call" && "lg:w-full")}
                initial={{ opacity: 0, y: 120 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ type: "spring", visualDuration: BEAT * 1.5, bounce: 0.3, delay: m.id === "chat" ? BEAT / 2 : 0 }}
                inert
              >
                {m.id === "call" ? (
                  // A phone on small screens, a laptop on wide ones: the app's call changes shape the same way.
                  <div className={cn("relative", t < PICK_UP && "lp-ringing lg:[animation:none]")}>
                    <div className="relative h-[35rem] w-[17.5rem] rounded-[2.9rem] bg-[#111] p-2.5 shadow-[0_0_0_3px_#6d3a50,0_22px_0_0_#24070f] lg:aspect-[16/10] lg:h-auto lg:w-full lg:rounded-[1.6rem] lg:p-3 lg:shadow-[0_0_0_3px_#6d3a50]">
                      <div className="relative h-full overflow-hidden rounded-[2.3rem] bg-[#2a1830] lg:rounded-2xl">{near && <Call t={t} live={seen && !still} />}</div>
                      <Notch className="lg:hidden" />
                    </div>
                    <div className="relative -mx-[3.5%] hidden h-5 rounded-b-[1.4rem] rounded-t-md bg-[#e9d5de] shadow-[0_12px_0_0_#24070f] lg:block">
                      <span className="absolute left-1/2 top-0 h-2 w-28 -translate-x-1/2 rounded-b-lg bg-[#c9aebb]" />
                    </div>
                  </div>
                ) : (
                  <div className="relative h-[35rem] w-[17.5rem] rounded-[2.9rem] bg-[#111] p-2.5 shadow-[0_0_0_3px_#6d3a50,0_22px_0_0_#24070f]">
                    <div className="relative h-full overflow-hidden rounded-[2.3rem] bg-bg">
                      <Chat t={t} />
                    </div>
                    <Notch />
                  </div>
                )}
              </motion.div>
              <div className="max-w-md pt-4 text-center">
                <h3 className="font-display text-3xl font-extrabold max-lg:sr-only">{m.name}</h3>
                <p className="text-balance text-lg font-semibold text-white/85 lg:mt-2">{m.line}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const Notch = ({ className }: { className?: string }) => <span className={cn("absolute left-1/2 top-5 h-5 w-20 -translate-x-1/2 rounded-full bg-[#111]", className)} />;

/** The app's call screen in small (features/speak/components/video-call.tsx): upright on phones, wide on laptops. */
function Call({ t, live }: { t: number; live: boolean }) {
  const on = t >= PICK_UP;
  const split = on && during(SPLIT, t);
  const line = TALK.findLast((l) => t >= l.at);
  const miuTalks = line?.who === "miu" && speaking(line, t);
  const iTalk = line?.who === "me" && speaking(line, t);
  const miuLine = TALK.findLast((l) => l.who === "miu" && t >= l.at);
  const translating = during(TRANSLATE, t);

  // The mouth opens and shuts with the words.
  const face = useRef<FaceState>({ mouth: 0 });
  useEffect(() => {
    if (!live || !miuTalks) {
      face.current.mouth = 0;
      return;
    }
    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      face.current.mouth = Math.max(0, 0.45 + 0.6 * Math.sin(now / 62) + 0.25 * Math.sin(now / 143));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, miuTalks]);

  return (
    <div className="absolute inset-0 text-white">
      <div className={cn("absolute left-0 top-0 h-full w-full overflow-hidden transition-[width,height] duration-500 [container-type:size]", split && "h-[56%] lg:h-full lg:w-1/2")}>
        <picture>
          <source media="(min-width: 1024px)" srcSet="/images/background-talk/call-room-laptop.webp" />
          <img src="/images/background-talk/call-room-phone.webp" alt="" className="absolute inset-0 h-full w-full scale-[1.02] object-cover blur-[1px]" />
        </picture>
        {on && (
          <motion.div
            className="absolute inset-x-0 bottom-0 flex justify-center"
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", visualDuration: BEAT, bounce: 0.3 }}
          >
            <div className={cn("h-[min(92cqh,175cqw)] translate-y-[24%] transition-transform duration-500", split && "max-lg:translate-y-[12%]")}>
              <motion.div
                className="h-full origin-bottom"
                animate={miuTalks ? { rotate: [0, 1.6, -1.2, 0], y: [0, -5, 0, 0] } : { rotate: [3, 4, 3, 3], y: [0, 6, 0, 0] }}
                transition={{ duration: BEAT * (miuTalks ? 2 : 4), repeat: Infinity, ease: "easeInOut" }}
              >
                <Mascot size={420} face={live ? face : undefined} groundShadow={false} className="!h-full !w-auto" />
              </motion.div>
            </div>
          </motion.div>
        )}
      </div>

      {!on && (
        <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(90%_70%_at_50%_35%,#8d3a68,#2a1830)]">
          <div className="flex flex-col items-center text-center">
            <span className="relative grid place-items-center">
              {[0, 1].map((i) => (
                <span key={i} className="lp-ring absolute h-28 w-28 rounded-full bg-white/25" style={{ animationDelay: `calc(var(--beat) * ${-2 * i})` }} />
              ))}
              <MiuFace size={112} className="ring-4 ring-white/30" />
            </span>
            <p className="mt-5 font-display text-2xl font-extrabold">Miu</p>
            <p className="font-semibold text-white/80">Gọi đồ ở quán cà phê</p>
            <p className="mt-3 text-sm font-semibold">Đang đổ chuông…</p>
          </div>
        </div>
      )}

      {on && (
        <>
          {/* The learner's own picture: a small frame that grows into half of the screen. */}
          <div
            className={cn(
              "absolute overflow-hidden bg-[linear-gradient(#ffe9c7,#ffb9a0)] transition-[left,top,width,height,border-radius] duration-500",
              split
                ? "left-0 top-[56%] h-[44%] w-full rounded-none lg:left-1/2 lg:top-0 lg:h-full lg:w-1/2"
                : "left-[62%] top-[9%] h-[25%] w-[33%] rounded-2xl lg:left-[71%] lg:top-[5%] lg:h-[32%] lg:w-[26%]",
            )}
          >
            <Performer who="bunny" lift={iTalk ? 10 : 3} className={cn("!absolute left-1/2 h-[96%] -translate-x-1/2", split ? "-bottom-[4%] lg:bottom-[12%] lg:h-[66%]" : "-bottom-[14%]")} />
            <span className="absolute inset-0 rounded-[inherit] transition-shadow duration-200" style={{ boxShadow: `inset 0 0 0 ${iTalk ? 5 : 2}px rgb(255 122 168 / ${iTalk ? 1 : 0.35})` }} />
          </div>

          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent" />
          <div className={cn("absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-black/75 via-black/40 to-transparent", split && "max-lg:h-28")} />
          {split && <div className="absolute inset-x-0 bottom-[44%] h-36 bg-gradient-to-t from-black/75 to-transparent lg:hidden" />}

          <div className="absolute left-4 top-[9%] max-w-[55%] text-left leading-tight [text-shadow:0_1px_4px_rgb(0_0_0/.5)] lg:left-5 lg:top-[5%]">
            <p className="font-display text-base font-extrabold">Miu</p>
            <p className="truncate text-xs font-semibold text-white/90">Gọi đồ ở quán cà phê</p>
            <p className="tabular text-xs font-bold">{clock(Math.round((t - PICK_UP) * BEAT))}</p>
            <Pill icon={split ? PictureInPicture2 : Columns2} className="mt-2 bg-black/35">
              {split ? "Thu nhỏ" : "Chia đôi"}
            </Pill>
          </div>

          {/* On an upright split screen the words stay on Miu's half, clear of the learner's face. */}
          <div className={cn("absolute inset-x-0 bottom-[4.75rem] px-3 text-center lg:bottom-20", split && "max-lg:bottom-[45%]")}>
            {line && (
              <p className={cn("mx-auto max-w-md text-balance font-display text-lg font-extrabold leading-snug [text-shadow:0_1px_4px_rgb(0_0_0/.8)] lg:text-xl", line.who === "me" && "text-[#ffc2d9]")} lang="en">
                {line.who === "me" && "Bạn: "}
                {line.en.split(" ").map((w, i) => (
                  <span key={i} className={cn("transition-opacity duration-150", t - line.at < Math.floor(i / 2) && "opacity-0")}>
                    {w}{" "}
                  </span>
                ))}
              </p>
            )}
            {translating && miuLine && (
              <p className="text-sm font-semibold [text-shadow:0_1px_4px_rgb(0_0_0/.8)]">
                {line?.who === "me" && "Miu: "}
                {miuLine.vi}
              </p>
            )}
            <div className="mt-2 flex h-7 items-center justify-center gap-2 text-xs font-semibold">
              {miuLine && (
                <Pill icon={Languages} className={translating ? "bg-white text-[#2a1830]" : "bg-white/25"}>
                  {translating ? "Ẩn tiếng Việt" : "Dịch câu của Miu"}
                </Pill>
              )}
              {iTalk && "Miu đang nghe…"}
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-4 lg:bottom-5">
            <div className="flex items-center justify-center gap-2">
              {[Mic, Video, PhoneOff, Captions, Lightbulb].map((Icon, i) => (
                <span key={i} className={cn("grid place-items-center rounded-full", i === 2 ? "h-12 w-12 bg-[#f0304f]" : "h-10 w-10 bg-white/25 backdrop-blur-md")}>
                  <Icon className="h-5 w-5" />
                </span>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Pill({ icon: Icon, className, children }: { icon: typeof Mic; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-bold backdrop-blur-md", className)}>
      <Icon className="h-3.5 w-3.5" /> {children}
    </span>
  );
}

const nothing = () => {};

/** The app's chat, made of its own bubbles, shown at four fifths of their size. */
function Chat({ t }: { t: number }) {
  const said = TALK.filter((l) => t >= l.at);
  const next = TALK.find((l) => l.at > t);
  const typing = next?.who === "miu" && next.at - t <= 2;
  return (
    <div className="absolute left-0 top-0 flex h-[125%] w-[125%] origin-top-left scale-[.8] flex-col text-ink">
      <div className="flex items-center gap-2 px-3 pb-2 pt-14">
        <ArrowLeft className="h-6 w-6 shrink-0 text-pink" />
        <span className="relative shrink-0">
          <MiuFace size={44} />
          <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-bg bg-success" />
        </span>
        <span className="min-w-0 flex-1 text-left">
          <span className="flex items-center gap-1 font-display font-extrabold leading-tight">
            Miu <ChevronDown className="h-4 w-4 text-muted" />
          </span>
          <span className="block truncate text-sm font-semibold text-ink-soft">Gọi đồ ở quán cà phê</span>
        </span>
        <span className="tabular flex items-center gap-1 text-sm font-extrabold text-ink-soft">
          <Flag className="h-4 w-4" /> {said.filter((l) => l.who === "me").length}/3
        </span>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-pink text-white">
          <Video className="h-5 w-5" fill="currentColor" />
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-3 overflow-hidden px-3 pb-3 text-left">
        {said.map((l) => {
          const marked = l.markAt !== undefined && t >= l.markAt;
          const item: MsgItem = {
            kind: "msg",
            id: String(l.at),
            at: 0,
            role: l.who === "me" ? "user" : "ai",
            en: l.en,
            vi: l.vi,
            checking: l.who === "me" && !marked,
            ...(l.spoken && { voice: { secs: 2, bars: BARS } }),
          };
          return (
            <motion.div key={l.at} layout="position" className="shrink-0" transition={{ type: "spring", visualDuration: BEAT / 2, bounce: 0.2 }}>
              {l.who === "miu" ? (
                <AiMessage item={item} last playing={speaking(l, t)} onPlay={nothing} onTranslate={async () => {}} />
              ) : (
                <>
                  <MyMessage item={item} playing={speaking(l, t)} onPlay={nothing} />
                  {marked && l.feedback && (
                    <motion.div className="ml-auto mt-1.5 max-w-[88%]" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                      <Feedback f={l.feedback} startOpen={l.feedback.score < 85} />
                    </motion.div>
                  )}
                </>
              )}
            </motion.div>
          );
        })}
        {typing && <Typing voice={false} />}
      </div>
      <div className="px-3 pb-6">
        {t >= REMEMBERED && (
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-2 flex items-start gap-2 text-left text-sm font-semibold text-ink-soft">
            <Brain className="mt-0.5 h-4 w-4 shrink-0 text-pink" /> Miu đã nhớ: bạn thích cà phê đá.
          </motion.p>
        )}
        <div className="flex items-center gap-2">
          <Lightbulb className="mx-2 h-6 w-6 shrink-0 text-pink" />
          <span className="flex h-12 flex-1 items-center rounded-3xl bg-surface-2 px-4 font-semibold text-muted">Nhắn cho Miu…</span>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-pink text-white">
            <Mic className="h-6 w-6" />
          </span>
        </div>
      </div>
    </div>
  );
}
