"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Shuffle, SkipForward, Turtle, Volume2, X } from "lucide-react";
import { ComboBadge, GameHeader, GameResult, useGameFinish } from "@/features/progress/components/game-shell";
import { Button } from "@/shared/ui/button";
import { SpeakButton } from "@/shared/components/speak-button";
import { ModeIcon } from "@/shared/ui/icons";
import { GAME_MODES, POS_VI, vocabImage, type Vocab } from "@/features/vocab/lib/vocab";
import { buildMix, type MixKind, type MixStep } from "@/features/vocab/lib/mix";
import { compareSpelling, normalizeSpelling } from "@/features/vocab/lib/spelling";
import { shuffle, cn } from "@/shared/lib/utils";
import { speak } from "@/shared/lib/speech";
import { sfx } from "@/shared/lib/sfx";
import { useUserStore } from "@/features/profile/store/useUserStore";

const mode = (k: MixKind) => GAME_MODES.find((m) => m.id === k)!;
const HOW: Record<MixKind, string> = {
  flashcard: "Nhìn từ, đoán nghĩa rồi lật thẻ",
  "speed-match": "Nối từ với nghĩa đúng",
  "audio-sniper": "Nghe rồi chọn nghĩa trong 6 giây",
  cloze: "Xếp chữ cho đủ câu",
  dictation: "Nghe rồi gõ lại từ",
};

type Mark = (id: string, ok: boolean) => void;

export function MixGame({ words, exitHref, refId }: { words: Vocab[]; exitHref: string; refId?: string }) {
  const [seed, setSeed] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const segments = useMemo(() => buildMix(words), [words, seed]);
  const total = segments.reduce((n, g) => n + g.steps.length, 0);
  const [started, setStarted] = useState(false);
  const [seg, setSeg] = useState(0);
  const [step, setStep] = useState(0);
  const [banner, setBanner] = useState(true);
  const [answered, setAnswered] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [done, setDone] = useState(false);
  const say = useUserStore((s) => s.say);
  const { result, finish, reset, mark, missed } = useGameFinish("mix", refId);
  const scoreRef = useRef(0);

  const current = segments[seg];

  // The game-change card stays a moment, then the questions start.
  useEffect(() => {
    if (!started || !banner || done) return;
    const t = setTimeout(() => setBanner(false), 1400);
    return () => clearTimeout(t);
  }, [started, banner, done, seg]);

  const onDone = useCallback(
    (ok: boolean) => {
      if (ok) {
        scoreRef.current += 1;
        setScore(scoreRef.current);
        setCombo((c) => {
          const n = c + 1;
          setMaxCombo((m) => Math.max(m, n));
          if (n >= 2) sfx.combo(n);
          return n;
        });
      } else setCombo(0);
      setAnswered((a) => a + 1);
      const lastStep = step + 1 >= current.steps.length;
      if (!lastStep) return setStep((s) => s + 1);
      if (seg + 1 >= segments.length) {
        setDone(true);
        void finish(scoreRef.current, total);
        return;
      }
      setSeg((s) => s + 1);
      setStep(0);
      setBanner(true);
      sfx.pop();
    },
    [step, current, seg, segments.length, finish, total],
  );

  if (!segments.length) return null;

  if (done) {
    return (
      <GameResult
        missed={missed}
        score={score}
        total={total}
        result={result}
        backHref={exitHref}
        stats={[
          { label: "Câu đúng", value: `${score}/${total}` },
          { label: "Đổi game", value: `${segments.length - 1} lần` },
          { label: "Combo cao nhất", value: `x${maxCombo}` },
        ]}
        onReplay={() => {
          setSeed((s) => s + 1);
          setSeg(0);
          setStep(0);
          setBanner(true);
          setAnswered(0);
          scoreRef.current = 0;
          setScore(0);
          setCombo(0);
          setMaxCombo(0);
          setDone(false);
          reset();
        }}
      />
    );
  }

  if (!started) {
    return (
      <div className="mx-auto max-w-lg text-center">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl border-2 border-line bg-pink text-white shadow-brut-lg">
          <Shuffle className="h-10 w-10" />
        </span>
        <h1 className="mt-5 font-display text-3xl font-extrabold">Kết hợp</h1>
        <p className="mt-2 text-ink-soft">
          {total} câu, cứ 2–3 câu lại đổi game: nhìn, nghe, ghép, xếp chữ và gõ. Một từ sẽ gặp lại ở nhiều game để nhớ sâu hơn. Bật loa lên nhé! 🔊
        </p>
        <Playlist segments={segments.map((g) => g.kind)} at={-1} className="mt-6 justify-center" />
        <button
          type="button"
          onClick={() => setStarted(true)}
          className="mt-8 h-14 w-full rounded-2xl border-2 border-line bg-pink font-display text-lg font-bold text-white shadow-brut active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          Bắt đầu
        </button>
      </div>
    );
  }

  const m = mode(current.kind);
  const q = current.steps[step];

  return (
    <div className="mx-auto max-w-2xl">
      <GameHeader
        exitHref={exitHref}
        progress={answered / total}
        right={
          <div className="flex items-center gap-2">
            <ComboBadge combo={combo} />
            <span className="chip bg-surface tabular">
              <Check className="h-4 w-4 text-success" /> {score}
            </span>
          </div>
        }
      />
      <Playlist segments={segments.map((g) => g.kind)} at={seg} className="mb-6" />

      <AnimatePresence mode="wait">
        {banner ? (
          <motion.button
            type="button"
            key={`banner-${seed}-${seg}`}
            onClick={() => setBanner(false)}
            initial={{ opacity: 0, rotateX: -70, y: 20 }}
            animate={{ opacity: 1, rotateX: 0, y: 0 }}
            exit={{ opacity: 0, rotateX: 70, y: -20 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="mx-auto flex w-full max-w-md flex-col items-center gap-3 py-10 [transform-origin:center_bottom]"
          >
            <span className={cn("grid h-20 w-20 place-items-center rounded-3xl border-2 border-line shadow-brut-lg", m.color)}>
              <ModeIcon id={m.id} className="h-10 w-10" />
            </span>
            <p className="font-display text-sm font-bold text-pink">{seg === 0 ? "Game đầu tiên" : "Đổi game!"}</p>
            <p className="font-display text-3xl font-extrabold">{m.title}</p>
            <p className="font-semibold text-ink-soft">
              {HOW[current.kind]} · {current.steps.length === 1 && current.kind === "speed-match" ? "1 bảng" : `${current.steps.length} câu`}
            </p>
          </motion.button>
        ) : (
          <motion.div key={`q-${seed}-${seg}-${step}`} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
            <Step q={q} words={words} onDone={onDone} mark={mark} say={say} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The row of games this session goes through; the one being played is raised. */
function Playlist({ segments, at, className }: { segments: MixKind[]; at: number; className?: string }) {
  return (
    <ol className={cn("flex flex-wrap items-center gap-1.5", className)} aria-label="Thứ tự các game">
      {segments.map((k, i) => {
        const m = mode(k);
        const state = i < at ? "past" : i === at ? "now" : "next";
        return (
          <li key={i} aria-current={state === "now" ? "step" : undefined} title={m.title}>
            <motion.span
              animate={{ y: state === "now" ? -3 : 0, scale: state === "now" ? 1.12 : 1 }}
              className={cn(
                "grid h-8 w-8 place-items-center rounded-xl border-2 border-line",
                state === "now" ? cn(m.color, "shadow-brut-sm") : state === "past" ? "bg-surface-2 opacity-50" : "bg-surface",
              )}
            >
              <ModeIcon id={k} className="h-4 w-4" />
              <span className="sr-only">{m.title}</span>
            </motion.span>
          </li>
        );
      })}
    </ol>
  );
}

type StepProps = { q: MixStep; words: Vocab[]; onDone: (ok: boolean) => void; mark: Mark; say: ReturnType<typeof useUserStore.getState>["say"] };

function Step(props: StepProps) {
  const { q } = props;
  switch (q.kind) {
    case "flashcard":
      return <FlashStep {...props} word={q.word} />;
    case "audio-sniper":
      return <SniperStep {...props} word={q.word} options={q.options} />;
    case "cloze":
      return <ClozeStep {...props} q={q} />;
    case "dictation":
      return <DictationStep {...props} word={q.word} />;
    case "speed-match":
      return <MatchStep {...props} pairs={q.pairs} />;
  }
}

/* ── Flashcard: see the word, recall, flip, say honestly ── */
function FlashStep({ word, onDone, mark, say }: StepProps & { word: Vocab }) {
  const [flipped, setFlipped] = useState(false);
  useEffect(() => void speak(word.word, { audioUrl: word.audio_url }), [word]);
  const rate = (ok: boolean) => {
    mark(word.id, ok);
    if (ok) {
      sfx.correct();
      say("happy", "Nhớ lâu ghê, {ten}!", 900);
    } else {
      sfx.wrong();
      say("thinking", "Lát nữa gặp lại từ này nhé {ten}!", 1200);
    }
    onDone(ok);
  };
  return (
    <div className="[perspective:1400px]">
      <motion.div
        className="relative h-[330px] w-full cursor-pointer [transform-style:preserve-3d]"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: "spring", stiffness: 180, damping: 20 }}
        onClick={() => {
          sfx.flip();
          setFlipped((f) => !f);
        }}
        role="button"
        tabIndex={0}
        aria-label={flipped ? "Mặt sau thẻ" : "Mặt trước thẻ, bấm để lật"}
      >
        <div className="card absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 [backface-visibility:hidden]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={vocabImage(word)} alt="" className="h-28 w-28" />
          <p className="font-display text-4xl font-extrabold">{word.word}</p>
          <div className="flex items-center gap-3">
            <span className="text-lg text-ink-soft">{word.phonetic}</span>
            <SpeakButton text={word.word} audioUrl={word.audio_url} size="sm" />
          </div>
          <p className="absolute bottom-4 text-xs font-bold text-muted">Nghĩa là gì nhỉ? Chạm để lật</p>
        </div>
        <div className="card absolute inset-0 flex flex-col items-center justify-center gap-2 bg-pink-faint p-6 text-center [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <p className="text-sm font-bold italic text-ink-soft">{word.part_of_speech ? POS_VI[word.part_of_speech] ?? word.part_of_speech : ""}</p>
          <p className="font-display text-3xl font-extrabold text-pink">{word.meaning_vi}</p>
          <p className="font-display text-lg font-bold">{word.word}</p>
          {word.example_en && (
            <p className="mt-2 font-semibold">
              “{word.example_en}”<span className="mt-1 block text-sm font-normal text-ink-soft">{word.example_vi}</span>
            </p>
          )}
        </div>
      </motion.div>
      <div className="mt-5 min-h-14">
        {flipped ? (
          <div className="grid grid-cols-2 gap-3">
            <Button size="lg" variant="secondary" onClick={() => rate(false)}>
              Chưa nhớ
            </Button>
            <Button size="lg" onClick={() => rate(true)} autoFocus>
              Nhớ rồi
            </Button>
          </div>
        ) : (
          <Button size="lg" className="w-full" onClick={() => setFlipped(true)}>
            Lật thẻ xem nghĩa
          </Button>
        )}
      </div>
    </div>
  );
}

/* ── Audio sniper: hear, pick the meaning before time runs out ── */
const SNIPER_SECONDS = 6;
function SniperStep({ word, options, onDone, mark, say }: StepProps & { word: Vocab; options: Vocab[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [left, setLeft] = useState(SNIPER_SECONDS);
  const play = useCallback(() => void speak(word.word, { audioUrl: word.audio_url, rate: 0.85 }), [word]);
  useEffect(() => play(), [play]);

  const answer = useCallback(
    (id: string) => {
      if (picked) return;
      setPicked(id);
      const ok = id === word.id;
      mark(word.id, ok);
      if (ok) {
        sfx.correct();
        say("happy", "Trúng phóc! 🎯", 900);
      } else {
        sfx.wrong();
        say("sad", id === "timeout" ? "Hết giờ mất rồi!" : `Là “${word.word}” cơ!`, 1200);
      }
      setTimeout(() => onDone(ok), 1000);
    },
    [picked, word, mark, say, onDone],
  );

  useEffect(() => {
    if (picked) return;
    const t = setTimeout(() => (left <= 0.1 ? answer("timeout") : setLeft((x) => Math.round((x - 0.1) * 10) / 10)), 100);
    return () => clearTimeout(t);
  }, [left, picked, answer]);

  const ratio = left / SNIPER_SECONDS;
  return (
    <div>
      <div className="flex flex-col items-center">
        <motion.button
          type="button"
          onClick={play}
          whileTap={{ scale: 0.9 }}
          className="grid h-24 w-24 place-items-center rounded-full border-2 border-line bg-pink text-white shadow-brut-lg"
          aria-label="Nghe lại"
        >
          <Volume2 className="h-10 w-10" />
        </motion.button>
        <div className="mt-5 h-4 w-full max-w-md overflow-hidden rounded-full border-2 border-line bg-surface" role="timer" aria-label={`Còn ${Math.ceil(left)} giây`}>
          <div
            className={cn("h-full transition-[width] duration-100 ease-linear", ratio > 0.5 ? "bg-success" : ratio > 0.25 ? "bg-gold" : "bg-danger")}
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {options.map((o) => {
          const state = !picked ? "idle" : o.id === word.id ? "right" : picked === o.id ? "wrong" : "dim";
          return (
            <motion.button
              key={o.id}
              type="button"
              disabled={Boolean(picked)}
              onClick={() => answer(o.id)}
              animate={state === "wrong" ? { x: [0, -8, 8, -6, 6, 0] } : state === "right" ? { scale: [1, 1.06, 1] } : {}}
              className={cn(
                "relative flex flex-col items-center gap-2 rounded-2xl border-2 border-line p-4 font-display font-bold shadow-brut",
                state === "idle" && "bg-surface hover:bg-pink-faint",
                state === "right" && "bg-success-soft",
                state === "wrong" && "bg-danger-soft",
                state === "dim" && "bg-surface opacity-50",
              )}
            >
              <ResultMark state={state} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vocabImage(o)} alt="" className="h-14 w-14" />
              <span className="text-center leading-tight">{o.meaning_vi}</span>
              {picked && (o.id === word.id || picked === o.id) && <span className="text-sm text-ink-soft">{o.word}</span>}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

/* ── Cloze: rebuild the missing word from its letters ── */
function ClozeStep({ q, onDone, mark, say }: StepProps & { q: Extract<MixStep, { kind: "cloze" }> }) {
  const target = q.answer.toLowerCase();
  const tiles = useMemo(() => {
    const letters = target.split("");
    let out = shuffle(letters);
    for (let i = 0; i < 5 && out.join("") === target && letters.length > 1; i++) out = shuffle(letters);
    return out.map((ch, id) => ({ id, ch }));
  }, [target]);
  const [slots, setSlots] = useState<number[]>([]);
  const [status, setStatus] = useState<"playing" | "wrong" | "right" | "revealed">("playing");
  const tries = useRef(0);

  const finishWith = useCallback(
    (ok: boolean, revealed = false) => {
      mark(q.word.id, ok);
      setStatus(revealed ? "revealed" : "right");
      void speak(q.word.example_en ?? q.answer, { rate: 0.95 });
      if (ok) {
        sfx.correct();
        say("happy", "Chuẩn không cần chỉnh! 👑", 900);
      }
      setTimeout(() => onDone(ok), revealed ? 2000 : 1300);
    },
    [q, mark, say, onDone],
  );

  const place = useCallback(
    (next: number[]) => {
      setSlots(next);
      if (next.length < tiles.length) return;
      if (next.map((id) => tiles[id].ch).join("") === target) return finishWith(tries.current === 0);
      tries.current += 1;
      sfx.wrong();
      setStatus("wrong");
      say("thinking", "Gần đúng rồi, thử lại xem!", 1000);
      setTimeout(() => {
        setStatus("playing");
        setSlots([]);
      }, 600);
    },
    [tiles, target, finishWith, say],
  );

  // Typing works too: a letter takes the first free tile with that letter, Backspace undoes.
  useEffect(() => {
    if (status !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Backspace") return setSlots((s) => s.slice(0, -1));
      const ch = e.key.toLowerCase();
      if (ch.length !== 1) return;
      const tile = tiles.find((t) => t.ch === ch && !slots.includes(t.id));
      if (tile) {
        sfx.pop();
        place([...slots, tile.id]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, tiles, slots, place]);

  const finished = status === "right" || status === "revealed";
  return (
    <div>
      <div className="card p-6">
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={vocabImage(q.word)} alt="" className="h-16 w-16 shrink-0 rounded-2xl border-2 border-line bg-pink-faint p-2" />
          <div>
            <p className="text-sm font-bold text-pink">Gợi ý nghĩa</p>
            <p className="font-display text-xl font-extrabold">{q.word.meaning_vi}</p>
          </div>
        </div>
        <p className="mt-5 text-xl font-semibold leading-relaxed">
          {q.before}
          <motion.span
            animate={status === "wrong" ? { x: [0, -8, 8, -6, 6, 0] } : status === "right" ? { scale: [1, 1.1, 1] } : {}}
            className={cn(
              "mx-1 inline-flex min-w-[3ch] justify-center rounded-lg border-b-4 px-2 font-display font-extrabold",
              finished ? "border-success bg-success-soft" : status === "wrong" ? "border-danger bg-danger-soft" : "border-pink bg-pink-faint text-pink",
            )}
          >
            {finished ? q.answer : slots.length ? slots.map((id) => tiles[id].ch).join("") : "_ ".repeat(q.answer.length).trim()}
          </motion.span>
          {q.after}
        </p>
        {q.word.example_vi && finished && <p className="mt-2 text-sm text-ink-soft">{q.word.example_vi}</p>}
      </div>
      {!finished && (
        <>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {tiles.map((t) => {
              const used = slots.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={used}
                  onClick={() => {
                    sfx.pop();
                    place([...slots, t.id]);
                  }}
                  className={cn(
                    "grid h-12 w-11 place-items-center rounded-xl border-2 border-line font-display text-xl font-extrabold shadow-brut-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
                    used ? "opacity-20" : "bg-surface hover:bg-pink-faint",
                  )}
                >
                  {t.ch}
                </button>
              );
            })}
          </div>
          <div className="mt-5 flex justify-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setSlots((s) => s.slice(0, -1))} disabled={!slots.length}>
              Xoá chữ
            </Button>
            <Button variant="ghost" size="sm" onClick={() => finishWith(false, true)}>
              <SkipForward className="h-4 w-4" /> Xem đáp án
            </Button>
          </div>
          <p className="mt-3 hidden text-center text-xs font-semibold text-muted sm:block">Gõ phím cũng được · Backspace để xoá</p>
        </>
      )}
    </div>
  );
}

/* ── Dictation: hear the word, type it ── */
function DictationStep({ word, onDone, mark, say }: StepProps & { word: Vocab }) {
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState<null | boolean>(null);
  const play = useCallback((slow = false) => void speak(word.word, { audioUrl: slow ? null : word.audio_url, rate: slow ? 0.6 : 0.9 }), [word]);
  useEffect(() => play(), [play]);

  const check = () => {
    if (checked !== null || !typed.trim()) return;
    const ok = normalizeSpelling(typed) === normalizeSpelling(word.word);
    setChecked(ok);
    mark(word.id, ok);
    if (ok) {
      sfx.correct();
      say("happy", "Chính tả chuẩn luôn! ✍️", 900);
      setTimeout(() => onDone(true), 1100);
    } else {
      sfx.wrong();
      say("thinking", "Xem lại chữ sai nhé!", 1200);
    }
  };

  return (
    <div className="text-center">
      <div className="flex justify-center gap-3">
        <motion.button
          type="button"
          onClick={() => play()}
          whileTap={{ scale: 0.9 }}
          className="grid h-24 w-24 place-items-center rounded-full border-2 border-line bg-pink text-white shadow-brut-lg"
          aria-label="Nghe lại"
        >
          <Volume2 className="h-10 w-10" />
        </motion.button>
        <button
          type="button"
          onClick={() => play(true)}
          className="grid h-14 w-14 self-end place-items-center rounded-full border-2 border-line bg-surface shadow-brut-sm"
          aria-label="Nghe chậm"
        >
          <Turtle className="h-6 w-6" />
        </button>
      </div>
      <p className="mt-3 font-semibold text-ink-soft">Gợi ý: {word.meaning_vi}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          check();
        }}
        className="mt-5 flex gap-3"
      >
        <input
          autoFocus
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          readOnly={checked !== null}
          className={cn(
            "h-14 min-w-0 flex-1 rounded-2xl border-2 border-line bg-surface px-4 text-center font-display text-xl font-bold outline-none focus:shadow-brut-pink",
            checked === true && "bg-success-soft",
            checked === false && "bg-danger-soft",
          )}
          placeholder="Gõ từ bạn nghe được…"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Từ bạn nghe được"
        />
        {checked === null && (
          <Button type="submit" size="lg" disabled={!typed.trim()}>
            Kiểm tra
          </Button>
        )}
      </form>
      {checked === false && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
          <p className="text-sm font-bold text-ink-soft">Từ đúng (chữ đỏ là chỗ bạn gõ sai)</p>
          <p className="mt-1 font-display text-3xl font-extrabold tracking-wide">
            {compareSpelling(typed, word.word).map((m, i) => (
              <span key={i} className={m.ok ? "text-success" : "text-danger underline decoration-4"}>
                {m.ch}
              </span>
            ))}
          </p>
          <Button size="lg" className="mt-5 w-full" onClick={() => onDone(false)} autoFocus>
            Câu tiếp theo
          </Button>
        </motion.div>
      )}
    </div>
  );
}

/* ── Speed match: one board of word and meaning pairs ── */
function MatchStep({ pairs, onDone, mark, say }: StepProps & { pairs: Vocab[] }) {
  const left = useMemo(() => shuffle(pairs), [pairs]);
  const right = useMemo(() => shuffle(pairs), [pairs]);
  const [l, setL] = useState<string | null>(null);
  const [r, setR] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<[string, string] | null>(null);
  const missed = useRef(false);

  const tryMatch = (a: string | null, b: string | null) => {
    setL(a);
    setR(b);
    if (!a || !b) return;
    if (a === b) {
      mark(a, true);
      sfx.correct();
      const next = new Set(matched).add(a);
      setMatched(next);
      setL(null);
      setR(null);
      if (next.size === pairs.length) {
        if (!missed.current) say("happy", "Không sai cặp nào! ⚡", 1000);
        setTimeout(() => onDone(!missed.current), 500);
      }
    } else {
      missed.current = true;
      mark(a, false);
      sfx.wrong();
      setWrong([a, b]);
      setTimeout(() => {
        setWrong(null);
        setL(null);
        setR(null);
      }, 500);
    }
  };

  const tile = "flex min-h-16 w-full items-center gap-2 rounded-2xl border-2 border-line px-3 py-2 text-left font-display font-bold shadow-brut-sm";
  return (
    <div className="grid grid-cols-2 gap-3">
      <ul className="space-y-3">
        {left.map((w) => (
          <li key={w.id}>
            <motion.button
              type="button"
              disabled={matched.has(w.id)}
              onClick={() => {
                sfx.pop();
                void speak(w.word);
                if (!wrong) tryMatch(w.id, r);
              }}
              animate={matched.has(w.id) ? { opacity: 0.35, scale: 0.97 } : wrong?.[0] === w.id ? { x: [0, -8, 8, -6, 6, 0] } : { opacity: 1, scale: 1 }}
              className={cn(
                tile,
                "justify-center text-lg",
                matched.has(w.id) ? "border-success bg-success-soft shadow-none" : l === w.id ? "bg-pink text-white" : "bg-surface hover:bg-pink-faint",
                wrong?.[0] === w.id && "bg-danger text-white",
              )}
              aria-pressed={l === w.id}
            >
              {w.word}
            </motion.button>
          </li>
        ))}
      </ul>
      <ul className="space-y-3">
        {right.map((w) => (
          <li key={w.id}>
            <motion.button
              type="button"
              disabled={matched.has(w.id)}
              onClick={() => {
                sfx.pop();
                if (!wrong) tryMatch(l, w.id);
              }}
              animate={matched.has(w.id) ? { opacity: 0.35, scale: 0.97 } : wrong?.[1] === w.id ? { x: [0, 8, -8, 6, -6, 0] } : { opacity: 1, scale: 1 }}
              className={cn(
                tile,
                "text-sm",
                matched.has(w.id) ? "border-success bg-success-soft shadow-none" : r === w.id ? "bg-obsidian text-white dark:bg-white dark:text-obsidian" : "bg-surface hover:bg-pink-faint",
                wrong?.[1] === w.id && "bg-danger text-white",
              )}
              aria-pressed={r === w.id}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vocabImage(w)} alt="" className="h-9 w-9 shrink-0" />
              <span className="leading-tight">{w.meaning_vi}</span>
            </motion.button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Right and wrong are told by an icon too, not by colour alone. */
function ResultMark({ state }: { state: string }) {
  if (state !== "right" && state !== "wrong") return null;
  const Icon = state === "right" ? Check : X;
  return (
    <span className={cn("absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full border-2 border-line text-white", state === "right" ? "bg-success" : "bg-danger")} aria-label={state === "right" ? "Đúng" : "Sai"}>
      <Icon className="h-3.5 w-3.5" strokeWidth={3.5} />
    </span>
  );
}
