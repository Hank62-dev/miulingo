"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { speak } from "@/shared/lib/speech";
import { cn } from "@/shared/lib/utils";
import { BEAT, useBar } from "@/features/landing/lib/beat";
import { Performer } from "./performer";
import { StepTitle } from "./pulse";

type Word = [en: string, vi: string];
/** Each line takes 8 beats: one word a beat, and what is left is a breath. */
const LINE_BEATS = 8;
const LINES: { who: "bunny" | "penguin"; vi: string; words: Word[] }[] = [
  {
    who: "bunny",
    vi: "Cho mình một ly cà phê đá nhé?",
    words: [["Could", "có thể"], ["I", "mình, tôi"], ["have", "có, dùng"], ["an", "một"], ["iced", "có đá"], ["coffee,", "cà phê"], ["please?", "làm ơn"]],
  },
  {
    who: "penguin",
    vi: "Được chứ! Sẽ xong ngay thôi.",
    words: [["Sure!", "được chứ"], ["It", "nó"], ["will", "sẽ"], ["be", "thì, là"], ["ready", "sẵn sàng"], ["soon.", "sớm, sắp"]],
  },
];
const bare = (w: string) => w.replace(/[^\w']/g, "");

export function WatchScene() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.3 });
  // Tapping a word holds the talk still while its meaning is open.
  const [word, setWord] = useState<{ line: number; i: number } | null>(null);
  const beat = useBar(1, seen && !word);
  const line = word ? word.line : Math.floor(beat / LINE_BEATS) % LINES.length;
  const at = word ? word.i : beat % LINE_BEATS;
  const l = LINES[line];
  const talking = !word && at < l.words.length;

  return (
    <section className="mx-auto max-w-5xl px-5 pb-20 pt-12 text-center md:pb-28 md:pt-16">
      <StepTitle text="Nghe đến đâu, sáng chữ đến đó" />
      <p className="mx-auto mt-5 max-w-xl text-lg font-semibold text-ink-soft">
        Video và hội thoại có phụ đề Anh Việt chạy theo từng câu. Chạm vào từ lạ là thấy nghĩa, lưu luôn vào sổ tay.
      </p>

      <motion.div
        ref={ref}
        initial={{ opacity: 0, scale: 0.92, y: 50 }}
        whileInView={{ opacity: 1, scale: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ type: "spring", visualDuration: BEAT * 1.5, bounce: 0.25 }}
        className="relative mx-auto mt-10 flex h-64 items-end justify-between overflow-hidden rounded-[2rem] bg-[#ffc9dc] px-[6%] sm:h-96 sm:px-[16%]"
      >
        {/* A café: striped awning, counter, and the coffee they are talking about. */}
        <div className="absolute inset-x-0 top-0 h-10 rounded-b-3xl bg-[repeating-linear-gradient(90deg,#ff4d8d_0_44px,#fff_44px_88px)] sm:h-14" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 h-14 bg-[var(--berry)] sm:h-16" aria-hidden />
        {(["bunny", "penguin"] as const).map((who) => {
          const mine = talking && l.who === who;
          return (
            <motion.div key={who} className="relative z-10 mb-6" animate={{ scale: mine ? 1.12 : 1 }} transition={{ type: "spring", visualDuration: BEAT / 2, bounce: 0.4 }} style={{ originY: 1 }}>
              <Performer who={who} off={who === "penguin"} lift={mine ? 16 : 5} className="h-36 sm:h-60" />
            </motion.div>
          );
        })}
        <span className="absolute inset-x-0 bottom-11 z-10 mx-auto h-20 w-20 sm:bottom-12 sm:h-32 sm:w-32" aria-hidden>
          <span className="lp-sway absolute inset-0">
            <Image src="/images/vocab-art/coffee.webp" alt="" fill sizes="192px" className="object-contain" />
          </span>
        </span>
      </motion.div>

      <div className={cn("mt-6 flex h-8 justify-center gap-1.5 transition-opacity", !talking && "opacity-30")} aria-hidden>
        {Array.from({ length: 17 }, (_, i) => (
          <span key={i} className={cn("h-full w-1.5 rounded-full bg-pink", talking ? "lp-bar" : "origin-bottom scale-y-25")} style={{ animationDelay: `calc(var(--beat) * ${-((i * 5) % 8) / 8})` }} />
        ))}
      </div>

      <div className="mt-5 min-h-[10.5rem] sm:min-h-[7rem]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={line} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: BEAT / 3 }}>
            <p className="flex flex-wrap justify-center gap-1 font-display text-3xl font-extrabold sm:text-4xl" lang="en">
              {l.words.map(([en, vi], i) => (
                <button
                  key={en}
                  type="button"
                  onClick={() => {
                    const same = word?.i === i;
                    setWord(same ? null : { line, i });
                    if (!same) void speak(bare(en));
                  }}
                  aria-label={`${bare(en)}, xem nghĩa`}
                  aria-pressed={word?.i === i}
                  title={vi}
                  className={cn("relative rounded-xl px-2 py-0.5 transition-colors duration-150", i === at ? "text-white" : i < at ? "text-ink" : "text-muted")}
                >
                  {i === at && <motion.span layoutId="lp-word" className="absolute inset-0 rounded-xl bg-pink" transition={{ type: "spring", visualDuration: BEAT / 3, bounce: 0.3 }} />}
                  <span className="relative">{en}</span>
                </button>
              ))}
            </p>
            <p className="mt-3 text-lg font-semibold text-ink-soft" aria-live={word ? "polite" : "off"}>
              {word ? (
                <>
                  <b className="text-ink" lang="en">
                    {bare(l.words[word.i][0])}
                  </b>{" "}
                  nghĩa là <b className="text-ink">{l.words[word.i][1]}</b>. Chạm lần nữa để nghe tiếp.
                </>
              ) : (
                l.vi
              )}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
