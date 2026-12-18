"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Captions, CaptionsOff, Columns2, Languages, Lightbulb, Loader2, Mic, MicOff, PhoneOff, PictureInPicture2, RotateCcw, Video, VideoOff, X } from "lucide-react";
import { Mascot } from "@/features/mascot/components/mascot";
import type { FaceState } from "@/features/mascot/components/live-face";
import type { MascotConfig } from "@/features/mascot/lib/mascot-data";
import type { Hint } from "@/features/speak/lib/scenarios";
import { clock } from "@/features/speak/lib/thread";
import { cn } from "@/shared/lib/utils";
import { CallRoomScene } from "./call-room-scene";
import { MiuFace } from "./miu-face";
import type { Floor, VideoCallState } from "./use-video-call";

/** How Miu holds itself: it sways while talking and nods while listening. */
const BODY: Record<Floor, { rotate: number[]; y: number[]; secs: number }> = {
  miu: { rotate: [0, 1.6, -1.2, 0], y: [0, -5, 0, 0], secs: 1.5 },
  learner: { rotate: [3, 4, 3, 3], y: [0, 9, 0, 0], secs: 1.9 },
  thinking: { rotate: [-4, -5, -4, -4], y: [0, 0, 0, 0], secs: 3.4 },
  quiet: { rotate: [0, 0.8, 0, 0], y: [0, -4, 0, 0], secs: 3.4 },
};

/** The whole screen while on a call with Miu. */
export function VideoCall({
  call,
  title,
  mascot,
  name,
  onHint,
  onTranslate,
  onRetry,
}: {
  call: VideoCallState;
  title: string;
  mascot?: MascotConfig;
  name: string;
  /** Asks for something to say next, given what was said so far. */
  onHint: () => Promise<Hint[]>;
  /** Vietnamese for one of Miu's lines; throws with a message to show. */
  onTranslate: (en: string) => Promise<string>;
  onRetry: () => void;
}) {
  const { phase, floor, turns, voiceLevel } = call;
  const room = useRef<HTMLDivElement>(null);
  const face = useRef<FaceState>({ mouth: 0 });
  const [captions, setCaptions] = useState(() => {
    try {
      return localStorage.getItem("pl-call-captions") !== "0";
    } catch {
      return true;
    }
  });
  const [split, setSplit] = useState(() => {
    try {
      return localStorage.getItem("pl-call-split") === "1";
    } catch {
      return false;
    }
  });
  const [hints, setHints] = useState<Hint[] | null>(null);
  const [hinting, setHinting] = useState(false);
  const live = phase === "live";

  // Miu's mouth follows its own voice.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const v = voiceLevel();
      face.current.mouth = v < 0.03 ? 0 : Math.min(1.25, 0.25 + v * 1.3);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [voiceLevel]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    room.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  function toggleCaptions() {
    setCaptions(!captions);
    try {
      localStorage.setItem("pl-call-captions", captions ? "0" : "1");
    } catch {}
  }
  function toggleSplit() {
    setSplit(!split);
    try {
      localStorage.setItem("pl-call-split", split ? "0" : "1");
    } catch {}
  }
  async function hint() {
    if (hints) return setHints(null);
    setHinting(true);
    setHints(await onHint());
    setHinting(false);
  }

  // Miu's latest line in Vietnamese, for as long as it is the latest. Remembered by how the line began, since more words may follow.
  const miuLine = turns.findLast((t) => t.role === "ai" && t.en.trim())?.en;
  const [asked, setAsked] = useState<string | null>(null);
  const [vi, setVi] = useState<{ of: string; text: string } | null>(null);
  const translating = asked !== null && Boolean(miuLine?.startsWith(asked));
  const translate = useRef(onTranslate);
  useEffect(() => {
    translate.current = onTranslate;
  });
  useEffect(() => {
    if (!translating || !miuLine) return;
    let gone = false;
    // Miu may still be speaking: wait until the line stops growing, so it is translated once and whole.
    const id = setTimeout(() => {
      translate.current(miuLine).then(
        (text) => !gone && setVi({ of: miuLine, text }),
        (e) => !gone && setVi({ of: miuLine, text: e instanceof Error ? e.message : "Chưa dịch được, bạn thử lại nhé." }),
      );
    }, 500);
    return () => {
      gone = true;
      clearTimeout(id);
    };
  }, [translating, miuLine]);
  const viReady = translating && vi !== null && vi.of === miuLine;

  const last = turns.at(-1);
  const before = turns.at(-2);
  const status =
    phase === "asking" ? "Đang xin quyền micro và camera…" : phase === "ringing" ? "Đang đổ chuông…" : phase === "failed" ? call.problem : clock(call.secs);

  return createPortal(
    <motion.div
      ref={room}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`Cuộc gọi video với Miu: ${title}`}
      className="fixed inset-0 z-[70] select-none overflow-hidden bg-[#2a1830] text-white outline-none"
      initial={{ opacity: 0, scale: 1.04 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
    >
      {/* Miu's side: the whole screen, or its half. Sized by its own box, so Miu fits either way. */}
      <div
        className={cn(
          "absolute inset-0 overflow-hidden [container-type:size]",
          live && split && "portrait:bottom-[44dvh] landscape:right-1/2",
        )}
      >
        {/* Already there under the ringing screen, so the room has loaded by the time Miu picks up */}
        <CallRoomScene />
        {live && (
          <motion.div
            className="absolute inset-x-0 bottom-0 flex justify-center"
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 160, damping: 20 }}
          >
            {/* Close to the camera: the head fills the picture and the feet are out of it. */}
            <div className={cn("h-[min(92cqh,175cqw)] translate-y-[24%]", split && "portrait:translate-y-[12%]")}>
              <motion.div
                className="h-full origin-bottom"
                animate={{ rotate: BODY[floor].rotate, y: BODY[floor].y }}
                transition={{ duration: BODY[floor].secs, repeat: Infinity, ease: "easeInOut" }}
              >
                <Mascot mood={floor === "thinking" ? "thinking" : "idle"} config={mascot} size={620} face={face} groundShadow={false} className="!h-full !w-auto" />
              </motion.div>
            </div>
          </motion.div>
        )}
        {live && split && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/75 to-transparent landscape:hidden" />}
      </div>
      {live ? (
        split && <SelfView split stream={call.camera} level={call.micLevel} muted={call.muted} name={name} bounds={room} />
      ) : (
        <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(90%_70%_at_50%_35%,#8d3a68,#2a1830)]">
          <div className="-mt-24 flex flex-col items-center px-8 text-center">
            <div className="relative grid place-items-center">
              {phase === "ringing" &&
                [0, 1].map((i) => (
                  <motion.span
                    key={i}
                    className="absolute h-32 w-32 rounded-full bg-white/25"
                    animate={{ scale: [1, 1.9], opacity: [0.6, 0] }}
                    transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.5, ease: "easeOut" }}
                  />
                ))}
              <MiuFace config={mascot} size={132} className="ring-4 ring-white/30" />
            </div>
            <p className="mt-6 font-display text-3xl font-extrabold">Miu</p>
            <p className="mt-1 font-semibold text-white/80">{title}</p>
            <p className="mt-4 max-w-xs font-semibold" role={phase === "failed" ? "alert" : "status"}>
              {status}
            </p>
          </div>
        </div>
      )}

      {/* Keeps white text readable over a bright room */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/45 to-transparent" />
      <div className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/75 via-black/40 to-transparent", live && split && "portrait:h-40")} />

      {live && (
        <>
          <div className="absolute left-4 top-[max(16px,env(safe-area-inset-top))] max-w-[55%] [text-shadow:0_1px_4px_rgb(0_0_0/.5)]">
            <p className="font-display text-lg font-extrabold leading-tight">Miu</p>
            <p className="truncate text-sm font-semibold text-white/90">{title}</p>
            <p className="tabular text-sm font-bold">{status}</p>
            <button
              type="button"
              onClick={toggleSplit}
              aria-label={split ? "Thu nhỏ khung của bạn" : "Chia đôi màn hình"}
              className="relative mt-2 inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full bg-black/35 px-3 text-sm font-bold backdrop-blur-md transition-colors after:absolute after:-inset-1.5 after:content-[''] hover:bg-black/50"
            >
              {split ? <PictureInPicture2 className="h-4 w-4" aria-hidden /> : <Columns2 className="h-4 w-4 portrait:rotate-90" aria-hidden />}
              {split ? "Thu nhỏ" : "Chia đôi"}
            </button>
          </div>
          {!split && <SelfView stream={call.camera} level={call.micLevel} muted={call.muted} name={name} bounds={room} />}
        </>
      )}

      <div className="absolute inset-x-0 bottom-0 px-4 pb-[max(20px,env(safe-area-inset-bottom))]">
        {live && (
          <div className={cn("mx-auto mb-5 max-w-xl text-center", split && "portrait:absolute portrait:inset-x-4 portrait:bottom-[44dvh] portrait:mb-2")}>
            <AnimatePresence>
              {hints && hints.length > 0 && (
                <motion.ul
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mb-3 space-y-1 rounded-2xl bg-black/65 p-3 text-left backdrop-blur-md"
                >
                  {hints.map((h) => (
                    <li key={h.en}>
                      <span className="block font-bold">{h.en}</span>
                      <span className="block text-sm text-white/75">{h.vi}</span>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
            {captions && last && (
              <div aria-live="polite" className="[text-shadow:0_1px_4px_rgb(0_0_0/.7)]">
                {before?.role === "user" && last.role === "ai" && <p className="line-clamp-1 text-sm font-semibold text-white/75">Bạn: {before.en}</p>}
                <p className={cn("line-clamp-3 text-balance font-display text-xl font-extrabold leading-snug sm:text-2xl", last.role === "user" && "text-[#ffc2d9]")}>
                  {last.role === "user" && "Bạn: "}
                  {last.en}
                </p>
              </div>
            )}
            {translating && (
              <p role="status" className="mt-1.5 text-balance font-semibold leading-snug [text-shadow:0_1px_4px_rgb(0_0_0/.7)]">
                {(last?.role === "user" || !captions) && "Miu: "}
                {viReady ? vi.text : "Đang dịch…"}
              </p>
            )}
            <div className="mt-2 flex min-h-8 flex-wrap items-center justify-center gap-x-3 gap-y-1">
            {miuLine && (
              <button
                type="button"
                onClick={() => setAsked(translating ? null : miuLine)}
                aria-pressed={translating}
                className={cn(
                  "relative inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-bold transition-colors after:absolute after:-inset-1.5 after:content-['']",
                  translating ? "bg-white text-[#2a1830]" : "bg-white/25 backdrop-blur-md hover:bg-white/35",
                )}
              >
                {translating && !viReady ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Languages className="h-4 w-4" aria-hidden />}
                {translating ? "Ẩn tiếng Việt" : "Dịch câu của Miu"}
              </button>
            )}
            <p className="text-sm font-semibold text-white/80">
              {call.muted ? "Bạn đang tắt mic" : { miu: "", learner: "Miu đang nghe…", thinking: "Miu đang nghĩ…", quiet: "Bạn cứ nói tự nhiên nhé" }[floor]}
            </p>
            </div>
          </div>
        )}
        <div className="mx-auto flex max-w-md items-center justify-center gap-3 sm:gap-4">
          {phase === "failed" ? (
            <>
              <Round label="Đóng" onClick={() => call.hangUp("hung-up")}>
                <X className="h-6 w-6" />
              </Round>
              <Round label="Gọi lại" onClick={onRetry} tone="go">
                <RotateCcw className="h-6 w-6" />
              </Round>
            </>
          ) : (
            <>
              {live && (
                <>
                  <Round label={call.muted ? "Bật mic" : "Tắt mic"} onClick={call.toggleMute} on={call.muted}>
                    {call.muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                  </Round>
                  <Round label={call.camera ? "Tắt camera" : "Bật camera"} onClick={() => void call.toggleCamera()} on={!call.camera}>
                    {call.camera ? <Video className="h-6 w-6" /> : <VideoOff className="h-6 w-6" />}
                  </Round>
                </>
              )}
              <Round label="Cúp máy" onClick={() => call.hangUp("hung-up")} tone="end">
                <PhoneOff className="h-7 w-7" />
              </Round>
              {live && (
                <>
                  <Round label={captions ? "Tắt phụ đề" : "Bật phụ đề"} onClick={toggleCaptions} on={!captions}>
                    {captions ? <Captions className="h-6 w-6" /> : <CaptionsOff className="h-6 w-6" />}
                  </Round>
                  <Round label={hints ? "Cất gợi ý" : "Gợi ý câu nói"} onClick={() => void hint()} on={Boolean(hints)} disabled={hinting}>
                    {hinting ? <Loader2 className="h-6 w-6 animate-spin" /> : <Lightbulb className="h-6 w-6" />}
                  </Round>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </motion.div>,
    document.body,
  );
}

function Round({ label, onClick, children, on, tone, disabled }: { label: string; onClick: () => void; children: ReactNode; on?: boolean; tone?: "end" | "go"; disabled?: boolean }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      whileTap={{ scale: 0.9 }}
      aria-label={label}
      title={label}
      className={cn(
        "grid shrink-0 place-items-center rounded-full transition-colors",
        tone === "end"
          ? "h-16 w-16 bg-[#f0304f]"
          : tone === "go"
            ? "h-16 w-16 bg-[#0e9f6e]"
            : on
              ? "h-[52px] w-[52px] bg-white text-[#2a1830]"
              : "h-[52px] w-[52px] bg-white/25 backdrop-blur-md hover:bg-white/35",
      )}
    >
      {children}
    </motion.button>
  );
}

/** The learner's own picture, mirrored and never sent anywhere. A small frame that can be dragged aside, or half of the screen. */
function SelfView({
  stream,
  level,
  muted,
  name,
  bounds,
  split = false,
}: {
  stream: MediaStream | null;
  level: RefObject<number>;
  muted: boolean;
  name: string;
  bounds: RefObject<HTMLDivElement | null>;
  split?: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);
  useEffect(() => {
    let raf = 0;
    let shown = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      shown += ((muted ? 0 : level.current) - shown) * 0.25;
      if (ring.current) ring.current.style.boxShadow = `${split ? "inset " : ""}0 0 0 ${(2 + shown * 7).toFixed(1)}px rgb(255 122 168 / ${(0.35 + shown * 0.65).toFixed(2)})`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [level, muted, split]);
  const picture = stream ? (
    <video ref={video} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
  ) : (
    <div className="grid h-full place-items-center">
      <span className={cn("grid place-items-center rounded-full bg-pink font-display font-extrabold", split ? "h-28 w-28 text-5xl" : "h-14 w-14 text-2xl")}>
        {name.trim().charAt(0).toUpperCase() || "B"}
      </span>
    </div>
  );
  const micOff = muted && (
    <span className={cn("absolute grid h-7 w-7 place-items-center rounded-full bg-black/60", split ? "right-4 top-4" : "bottom-2 left-2")}>
      <MicOff className="h-4 w-4" />
    </span>
  );
  if (split)
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute bottom-0 right-0 overflow-hidden bg-[#43284a] portrait:left-0 portrait:h-[44dvh] landscape:left-1/2 landscape:top-0"
      >
        {picture}
        <div ref={ring} className="pointer-events-none absolute inset-0" />
        {micOff}
      </motion.div>
    );
  return (
    <motion.div
      drag
      dragConstraints={bounds}
      dragElastic={0.08}
      dragMomentum={false}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.25, type: "spring", stiffness: 300, damping: 26 }}
      className="absolute right-4 top-[max(16px,env(safe-area-inset-top))] z-10 cursor-grab touch-none active:cursor-grabbing"
    >
      <div ref={ring} className="relative h-40 w-[112px] overflow-hidden rounded-3xl bg-[#43284a] portrait:sm:h-52 portrait:sm:w-[148px] landscape:h-[108px] landscape:w-36 landscape:lg:h-48 landscape:lg:w-64">
        {picture}
        {micOff}
      </div>
    </motion.div>
  );
}
