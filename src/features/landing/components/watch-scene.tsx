"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { BookmarkPlus, Captions, Pause, Play, Repeat, SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import { Art } from "@/features/plan/components/journey-art";
import { clock } from "@/features/speak/lib/thread";
import { speak, stopSpeaking } from "@/shared/lib/speech";
import { cn } from "@/shared/lib/utils";
import { BEAT, BEAT_MS } from "@/features/landing/lib/beat";
import { Performer, type Who } from "./performer";
import { StepTitle } from "./pulse";

type Actor = Extract<Who, "bunny" | "penguin" | "dragon">;
const CAST: Record<Actor, { name: string; voice: number; pitch: number }> = {
  bunny: { name: "Mochi", voice: 0, pitch: 1.15 },
  penguin: { name: "Pin", voice: 1, pitch: 1 },
  dragon: { name: "Ngọc", voice: 2, pitch: 0.95 },
};

/** A film in three scenes, two lines each: the case of the missing coffee. */
const FILM: { who: Actor; scene: "cafe" | "garden" | "night"; en: string; vi: string }[] = [
  { who: "bunny", scene: "cafe", en: "Could I have an iced coffee, please?", vi: "Cho mình một ly cà phê đá nhé?" },
  { who: "penguin", scene: "cafe", en: "Sure! It will be ready soon.", vi: "Được chứ! Sắp xong rồi đây." },
  { who: "bunny", scene: "garden", en: "Where is my coffee? I'm so sleepy.", vi: "Cà phê của mình đâu? Buồn ngủ quá." },
  { who: "penguin", scene: "garden", en: "Oh no! I think the dragon drank it.", vi: "Thôi chết! Chắc bé rồng uống mất rồi." },
  { who: "dragon", scene: "night", en: "So yummy! Now I can fly all night.", vi: "Ngon quá! Giờ tui bay được cả đêm." },
  { who: "bunny", scene: "night", en: "Two more coffees, please! And hide them.", vi: "Cho hai ly nữa! Rồi giấu đi giùm." },
];
/** What each word means here, and how it sounds. */
const WORDS: Record<string, [vi: string, ipa: string]> = {
  could: ["có thể (lịch sự)", "kʊd"], i: ["mình, tôi", "aɪ"], have: ["có, dùng", "hæv"], an: ["một", "ən"], iced: ["có đá", "aɪst"], coffee: ["cà phê", "ˈkɒfi"], please: ["làm ơn", "pliːz"],
  sure: ["được chứ", "ʃʊə"], it: ["nó", "ɪt"], will: ["sẽ", "wɪl"], be: ["thì, là", "biː"], ready: ["sẵn sàng", "ˈredi"], soon: ["sớm", "suːn"],
  where: ["ở đâu", "weə"], is: ["thì, là, ở", "ɪz"], my: ["của mình", "maɪ"], "i'm": ["mình thì", "aɪm"], so: ["rất, quá", "səʊ"], sleepy: ["buồn ngủ", "ˈsliːpi"],
  oh: ["ôi", "əʊ"], no: ["không", "nəʊ"], think: ["nghĩ", "θɪŋk"], the: ["(chỉ vật đã biết)", "ðə"], dragon: ["con rồng", "ˈdræɡən"], drank: ["đã uống (drink)", "dræŋk"],
  yummy: ["ngon tuyệt", "ˈjʌmi"], now: ["bây giờ", "naʊ"], can: ["có thể", "kæn"], fly: ["bay", "flaɪ"], all: ["cả, tất cả", "ɔːl"], night: ["đêm", "naɪt"],
  two: ["hai", "tuː"], more: ["nữa, thêm", "mɔː"], coffees: ["ly cà phê", "ˈkɒfiz"], and: ["và", "ænd"], hide: ["giấu", "haɪd"], them: ["chúng", "ðem"],
};
const bare = (w: string) => w.replace(/[^\w']/g, "");
const wordsOf = (i: number) => FILM[i].en.split(" ");
/** Silent, a line takes one beat a word and two to breathe. */
const beatsOf = (i: number) => wordsOf(i).length + 2;
const STARTS = FILM.map((_, i) => FILM.slice(0, i).reduce((n, _l, k) => n + beatsOf(k), 0));
const SUBS = ["Song ngữ", "Tiếng Anh", "Ẩn phụ đề"];

/** A voice may take this long to start; until then the first word waits for it. */
const VOICE_MS = 1500;

type Pos = { line: number; word: number; /** Goes up when a line starts over, so it is spoken again. */ take: number };

export function WatchScene() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.3 });
  const still = useReducedMotion();
  const [pos, setPos] = useState<Pos>({ line: 0, word: 0, take: 0 });
  const [wanted, setWanted] = useState<boolean | null>(null);
  const [sound, setSound] = useState(false);
  const [loop, setLoop] = useState(false);
  const [subs, setSubs] = useState(0);
  // Tapping a word holds the film still while its meaning is open.
  const [word, setWord] = useState<number | null>(null);
  const on = wanted ?? !still;
  const running = on && seen && word === null;

  // Silent: the words light up on the page's beat.
  useEffect(() => {
    if (!running || sound) return;
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => BEAT_MS - ((performance.now() + 8) % BEAT_MS) + 8;
    const tick = () => {
      setPos((p) => (p.word + 1 < beatsOf(p.line) ? { ...p, word: p.word + 1 } : after(p, loop)));
      timer = setTimeout(tick, wait());
    };
    timer = setTimeout(tick, wait());
    return () => clearTimeout(timer);
  }, [running, sound, loop]);

  // With sound: the voice leads. It tells which word it is on; a voice that does not is followed at a steady pace.
  useEffect(() => {
    if (!running || !sound) return;
    const { who, en } = FILM[pos.line];
    const n = wordsOf(pos.line).length;
    const began = performance.now();
    let gone = false;
    let told = false;
    let next: ReturnType<typeof setTimeout> | undefined;
    const late = () => performance.now() - began > VOICE_MS;
    const pace = setInterval(() => !told && late() && setPos((p) => ({ ...p, word: Math.min(n - 1, p.word + 1) })), 400);
    void speak(en, {
      rate: 0.85,
      voiceIndex: CAST[who].voice,
      pitch: CAST[who].pitch,
      onWord: (at) => {
        if (gone) return;
        told = true;
        setPos((p) => ({ ...p, word: en.slice(0, at + 1).split(" ").length - 1 }));
      },
    }).then(() => {
      if (gone) return;
      // Without any voice this comes back at once; then the words just walk on at their steady pace.
      const left = VOICE_MS + n * 400 - (performance.now() - began);
      const spoken = told || late();
      if (spoken) {
        clearInterval(pace);
        setPos((p) => ({ ...p, word: n }));
      }
      next = setTimeout(() => setPos((p) => after(p, loop)), spoken ? 600 : left + 600);
    });
    return () => {
      gone = true;
      clearInterval(pace);
      clearTimeout(next);
      stopSpeaking();
    };
  }, [running, sound, loop, pos.line, pos.take]);

  const l = FILM[pos.line];
  const words = wordsOf(pos.line);
  const at = word ?? pos.word;
  const talking = running && at < words.length;
  function go(line: number) {
    setWord(null);
    setPos((p) => ({ line: (line + FILM.length) % FILM.length, word: 0, take: p.take + 1 }));
  }
  const opened = word === null ? null : bare(words[word]);
  const meaning = opened ? WORDS[opened.toLowerCase()] : null;

  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-5 md:pb-28 md:pt-16">
      <StepTitle text="Nghe đến đâu, sáng chữ đến đó" className="text-center" />
      <p className="mx-auto mt-5 max-w-xl text-balance text-center text-lg font-semibold text-ink-soft">
        Xem video, nghe hội thoại với phụ đề Anh Việt. Chạm vào từ lạ là thấy nghĩa. Thử với phim ngắn của lớp Miu nhé.
      </p>

      <div ref={ref} className="mt-10 grid gap-x-5 gap-y-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_1fr]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] bg-[#3b0f26] shadow-[0_10px_0_0_#3b0f26] [container-type:size] sm:aspect-video">
          <AnimatePresence initial={false}>
            <motion.div key={l.scene} className="absolute inset-0" initial={{ clipPath: "circle(0% at 50% 60%)" }} animate={{ clipPath: "circle(120% at 50% 60%)" }} exit={{ opacity: 0.99 }} transition={{ duration: BEAT, ease: [0.3, 0, 0.2, 1] }}>
              <Scene scene={l.scene} line={pos.line} speaker={talking ? l.who : null} />
            </motion.div>
          </AnimatePresence>

          <AnimatePresence>
            {opened && meaning && (
              <motion.div
                key={opened}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                transition={{ type: "spring", visualDuration: BEAT / 2, bounce: 0.3 }}
                className="absolute inset-x-3 bottom-3 z-20 mx-auto max-w-md rounded-2xl bg-white p-3 text-[#3b0f26] shadow-[0_8px_24px_rgb(0_0_0/.3)] sm:p-4"
                aria-live="polite"
              >
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => void speak(opened)} aria-label={`Nghe từ ${opened}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#e8306f] text-white">
                    <Volume2 className="h-5 w-5" />
                  </button>
                  <p className="min-w-0 flex-1 leading-tight">
                    <span lang="en" className="font-display text-xl font-extrabold">{opened}</span> <span className="text-sm text-[#7a4a60]">/{meaning[1]}/</span>
                    <span className="block font-bold">{meaning[0]}</span>
                  </p>
                  <button type="button" onClick={() => setWord(null)} aria-label="Đóng và xem tiếp" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-black/5">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <Link href="/login?mode=signup" className="mt-2 flex h-11 items-center justify-center gap-2 rounded-xl bg-[#ffe3ec] text-sm font-extrabold text-[#a81c4e]">
                  <BookmarkPlus className="h-4 w-4" aria-hidden /> Tạo tài khoản để lưu từ này
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* The transcript beside the film: tap a line to jump there. */}
        <ol className="card flex flex-col justify-between overflow-hidden p-2 max-lg:order-last lg:row-span-2 lg:self-start">
          {FILM.map((f, i) => {
            const active = i === pos.line;
            return (
              <li key={f.en} className="flex flex-1">
                <button
                  type="button"
                  onClick={() => {
                    setWanted(true);
                    go(i);
                  }}
                  aria-current={active || undefined}
                  className={cn("flex w-full items-center gap-3 rounded-2xl px-2.5 py-1.5 text-left transition-colors", active ? "bg-pink-soft" : "hover:bg-surface-2")}
                >
                  <span className={cn("relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-[#ffc9dc] transition-shadow", active && "shadow-[0_0_0_3px_var(--pink)]")} aria-hidden>
                    <Image src={`/images/companions/${f.who}.webp`} alt="" width={96} height={130} className="absolute left-1/2 top-[4%] w-[112%] max-w-none -translate-x-1/2" />
                  </span>
                  <span className="min-w-0 flex-1 text-[0.95rem] leading-snug">
                    <span lang="en" className={cn("block font-bold transition-[filter]", subs === 2 && "select-none blur-[5px]")}>{f.en}</span>
                    {subs === 0 && <span className="block text-sm text-ink-soft max-sm:hidden">{f.vi}</span>}
                  </span>
                  <span className="tabular shrink-0 self-start pt-0.5 text-xs font-bold text-ink-soft">{clock(STARTS[i] * BEAT)}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="pt-3 text-center">
          <div className="flex gap-1.5" aria-hidden>
            {FILM.map((f, i) => (
              <span key={f.en} className="h-2 flex-1 overflow-hidden rounded-full bg-pink/20">
                <span
                  className="block h-full origin-left rounded-full bg-pink transition-transform duration-300 ease-linear"
                  style={{ transform: `scaleX(${i < pos.line ? 1 : i > pos.line ? 0 : Math.min(1, (at + 1) / words.length)})` }}
                />
              </span>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            <Tool label="Câu trước" onClick={() => go(pos.line - 1)}>
              <SkipBack className="h-5 w-5" />
            </Tool>
            <button
              type="button"
              onClick={() => {
                setWanted(!(on && word === null));
                setWord(null);
              }}
              aria-label={on && word === null ? "Tạm dừng" : "Phát"}
              className="grid h-14 w-14 place-items-center rounded-full bg-pink text-white shadow-brut-sm"
            >
              {on && word === null ? <Pause className="h-7 w-7" fill="currentColor" /> : <Play className="ml-0.5 h-7 w-7" fill="currentColor" />}
            </button>
            <Tool label="Câu tiếp" onClick={() => go(pos.line + 1)}>
              <SkipForward className="h-5 w-5" />
            </Tool>
            <Tool label="Lặp lại câu này" on={loop} onClick={() => setLoop(!loop)}>
              <Repeat className="h-5 w-5" />
            </Tool>
            <span className="basis-full sm:hidden" aria-hidden />
            <Tool
              label={sound ? "Tắt tiếng" : "Bật tiếng"}
              on={sound}
              onClick={() => {
                setSound(!sound);
                setWanted(true);
                go(pos.line);
              }}
              text={sound ? "Đang có tiếng" : "Bật tiếng"}
            >
              {sound ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </Tool>
            <Tool
              label={`Phụ đề: ${SUBS[subs]}. Bấm để đổi`}
              onClick={() => {
                setSubs((subs + 1) % SUBS.length);
                setWord(null);
              }}
              text={SUBS[subs]}
            >
              <Captions className="h-5 w-5" />
            </Tool>
          </div>

          <div className="mt-5 min-h-[8.5rem] sm:min-h-[6.5rem]">
            {subs === 2 ? (
              <p className="pt-2 font-display text-2xl font-extrabold text-muted sm:text-3xl">Nghe thật kỹ nhé…</p>
            ) : (
              <motion.div key={pos.line} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: BEAT / 3 }}>
                <p className="isolate flex flex-wrap justify-center gap-x-0.5 gap-y-1 font-display text-2xl font-extrabold sm:text-4xl" lang="en">
                  {words.map((w, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        const same = word === i;
                        setWord(same ? null : i);
                        if (!same) void speak(bare(w));
                      }}
                      aria-label={`${bare(w)}, xem nghĩa`}
                      aria-pressed={word === i}
                      className={cn("relative rounded-xl px-1.5 py-0.5 transition-colors duration-150 sm:px-2", i === at ? "text-white" : i < at ? "text-ink" : "text-muted")}
                    >
                      {i === at && <motion.span layoutId="lp-word" className="absolute inset-0 -z-10 rounded-xl bg-pink" transition={{ type: "spring", visualDuration: BEAT / 3, bounce: 0.3 }} />}
                      {w}
                    </button>
                  ))}
                </p>
                {subs === 0 && <p className="mt-2 text-lg font-semibold text-ink-soft">{l.vi}</p>}
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** The line after this one, or the same one again when it is on repeat. */
const after = (p: Pos, loop: boolean): Pos => ({ line: loop ? p.line : (p.line + 1) % FILM.length, word: 0, take: p.take + 1 });

function Tool({ label, text, on, onClick, children }: { label: string; text?: string; on?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={on}
      className={cn("inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full text-sm font-bold transition-colors", text && "px-4", on ? "bg-ink text-surface-solid" : "bg-surface-2 hover:bg-pink-soft")}
    >
      {children}
      {text}
    </button>
  );
}

/** One set of the film. Whoever speaks steps forward and hops higher. */
function Scene({ scene, line, speaker }: { scene: (typeof FILM)[number]["scene"]; line: number; speaker: Actor | null }) {
  const star = (who: Actor, className: string) => (
    <motion.div className={cn("absolute", className)} animate={{ scale: speaker === who ? 1.1 : 1 }} transition={{ type: "spring", visualDuration: BEAT / 2, bounce: 0.4 }} style={{ originY: 1 }}>
      <Performer who={who} off={who === "penguin"} lift={speaker === who ? 16 : 5} className="h-full" />
    </motion.div>
  );
  if (scene === "cafe")
    return (
      <div className="absolute inset-0 bg-[#ffc9dc]">
        <div className="absolute inset-x-0 top-0 h-[13%] bg-[repeating-linear-gradient(90deg,#ff4d8d_0_8cqw,#fff_8cqw_16cqw)] shadow-[0_0.8cqh_0_0_#e79ab5]" />
        <div className="absolute left-[34%] top-[25%] flex w-[32%] items-end justify-between border-b-[1.6cqh] border-[#b56a4b] px-[2%]">
          {["cupcake", "donut", "icecream"].map((a) => (
            <Art key={a} name={a} className="h-[17cqh] w-[17cqh]" />
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[20%] border-t-[1.6cqh] border-[#8f4a3a] bg-[#6e2f3a]" />
        {star("bunny", "bottom-[10%] left-[10%] h-[62%]")}
        {star("penguin", "bottom-[12%] right-[10%] h-[64%]")}
        {line === 1 && (
          <motion.span className="absolute bottom-[17%] left-1/2 h-[30%] w-[30cqh] -translate-x-1/2" initial={{ y: "-60%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", visualDuration: BEAT, bounce: 0.5 }}>
            <Image src="/images/vocab-art/coffee.webp" alt="" fill sizes="200px" className="object-contain" />
          </motion.span>
        )}
      </div>
    );
  if (scene === "garden")
    return (
      <div className="absolute inset-0 bg-gradient-to-b from-[#a9dcff] to-[#eaf8ff]">
        <Art name="cloud" className="board-drift absolute left-[12%] top-[8%] h-[24cqh] w-[24cqh]" />
        <Art name="cloud" className="board-drift absolute right-[16%] top-[14%] h-[18cqh] w-[18cqh] [animation-delay:-5s]" />
        <div className="absolute -inset-x-[10%] bottom-0 h-[36%] rounded-t-[50%_40%] bg-[#9bdb84] shadow-[inset_0_1.6cqh_0_0_#d3f3ae]" />
        <Art name="tree" className="board-sway absolute bottom-[26%] left-[1%] h-[46cqh] w-[46cqh]" />
        <Art name="house" className="absolute bottom-[29%] right-[3%] h-[34cqh] w-[34cqh]" />
        <Art name="tulips" className="board-sway absolute bottom-[4%] left-[42%] h-[20cqh] w-[20cqh]" />
        {star("bunny", "bottom-[9%] left-[22%] h-[60%]")}
        {star("penguin", "bottom-[9%] right-[20%] h-[62%]")}
      </div>
    );
  return (
    <div className="absolute inset-0 bg-gradient-to-b from-[#241552] to-[#7a4aa8]">
      <Art name="moon" className="board-float absolute right-[7%] top-[7%] h-[26cqh] w-[26cqh]" />
      {[[8, 12, 9], [24, 30, 6], [70, 9, 7], [88, 44, 8], [14, 48, 6]].map(([x, y, s]) => (
        <Art key={x} name="star" className="board-float absolute" style={{ left: `${x}%`, top: `${y}%`, width: `${s}cqh`, height: `${s}cqh`, animationDelay: `${-x / 20}s` }} />
      ))}
      <div className="absolute -inset-x-[10%] bottom-0 h-[24%] rounded-t-[50%_40%] bg-[#4b2f86] shadow-[inset_0_1.6cqh_0_0_#8a6bd0]" />
      {/* The thief, on a coffee-powered loop across the sky */}
      <motion.div className="absolute left-[36%] top-[7%] h-[58%]" animate={{ x: ["-12cqw", "12cqw", "-12cqw"], rotate: [-9, 9, -9] }} transition={{ duration: BEAT * 8, repeat: Infinity, ease: "easeInOut" }}>
        {star("dragon", "relative h-full")}
        <span className="lp-sway absolute -right-[34%] top-[34%] h-[46%] w-[26cqh]">
          <Image src="/images/vocab-art/coffee.webp" alt="" fill sizes="180px" className="object-contain" />
        </span>
      </motion.div>
      {star("bunny", "bottom-[5%] left-[7%] h-[40%]")}
      {star("penguin", "bottom-[5%] right-[8%] h-[41%]")}
    </div>
  );
}
