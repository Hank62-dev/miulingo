"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import YouTube from "react-youtube";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Captions, Headphones, Keyboard, Loader2, MicVocal, PartyPopper, Pause, PenLine, Play, Repeat, Repeat1, SkipBack, SkipForward, Trash2 } from "lucide-react";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { ArtIcon } from "@/shared/ui/art-icon";
import { deleteVideo, saveVideoProgress } from "@/features/watch/actions";
import { LevelBadge } from "@/shared/ui/badge";
import { buttonClass } from "@/shared/ui/button";
import { useGameFinish } from "@/features/progress/components/game-shell";
import type { SubtitleLine } from "@/features/watch/lib/subtitles";
import { cn } from "@/shared/lib/utils";
import { useLinePlayer, type PlayerSource } from "./use-line-player";
import { ClickableSentence, WordLookup, lookupFromEvent, type LookupTarget } from "./word-lookup";
import { Dictation } from "./dictation";
import { Shadowing } from "./shadowing";

export type StudioVideo = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  level: string | null;
  source: PlayerSource;
  youtubeId: string | null;
  coverEmoji: string | null;
  lines: SubtitleLine[];
  completed: boolean;
  own: boolean;
};

type SubMode = "both" | "en" | "none";
const SUB_LABEL: Record<SubMode, string> = { both: "Song ngữ", en: "Chỉ tiếng Anh", none: "Ẩn phụ đề" };
const NEXT_SUB: Record<SubMode, SubMode> = { both: "en", en: "none", none: "both" };

// The subtitle level is remembered on this device, so a learner who moved to English-only stays there.
const SUBS_KEY = "pl-subs";
const subsListeners = new Set<() => void>();
const readSubs = (): SubMode => {
  try {
    const v = localStorage.getItem(SUBS_KEY);
    return v === "en" || v === "none" ? v : "both";
  } catch {
    return "both";
  }
};
function useSubMode() {
  const subs = useSyncExternalStore(
    (cb) => (subsListeners.add(cb), () => subsListeners.delete(cb)),
    readSubs,
    () => "both" as SubMode,
  );
  const cycle = useCallback(() => {
    try {
      localStorage.setItem(SUBS_KEY, NEXT_SUB[readSubs()]);
    } catch {}
    subsListeners.forEach((l) => l());
  }, []);
  return [subs, cycle] as const;
}
const RATES = [0.5, 0.75, 1, 1.25];
const SPEAKER_COLORS = ["bg-pink text-white", "bg-ink text-surface-solid", "bg-gold text-obsidian", "bg-success text-white"];

function fmtTime(s: number) {
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

export function VideoStudio({ video }: { video: StudioVideo }) {
  const { lines } = video;
  const [tab, setTab] = useState<"watch" | "shadowing" | "dictation">("watch");
  const [subs, cycleSubs] = useSubMode();
  const [lookup, setLookup] = useState<LookupTarget | null>(null);
  const [done, setDone] = useState(video.completed);
  const { finish } = useGameFinish("video_watch", video.slug);

  const reachedRef = useRef(0);
  const onFinish = useCallback(() => {
    // Count the video as watched once most lines were actually heard.
    if (reachedRef.current < Math.ceil(lines.length * 0.8)) return;
    setDone(true);
    void finish(1, 1);
    void saveVideoProgress({ videoId: video.id, watchedLines: reachedRef.current, completed: true });
  }, [finish, lines.length, video.id]);

  const player = useLinePlayer({ lines, source: video.source, onFinish });
  const { index, playing, reached } = player;

  useEffect(() => {
    reachedRef.current = reached;
    if (reached === 0) return;
    const t = setTimeout(() => void saveVideoProgress({ videoId: video.id, watchedLines: reached }), 2000);
    return () => clearTimeout(t);
  }, [reached, video.id]);

  const openLookup = useCallback(
    (e: React.MouseEvent<HTMLElement>, word: string, context: string) => {
      player.pause();
      setLookup(lookupFromEvent(e, word, context));
    },
    [player],
  );

  // Keyboard shortcuts for the watch tab.
  useEffect(() => {
    if (tab !== "watch") return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === " ") {
        e.preventDefault();
        player.toggle();
      } else if (k === "arrowleft") player.prev();
      else if (k === "arrowright") player.next();
      else if (k === "r") player.repeat();
      else if (k === "l") player.setLoop(!player.loop);
      else if (k === "s") cycleSubs();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [player, tab, cycleSubs]);

  const current = index >= 0 ? lines[index] : null;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center gap-3">
        <Link
          href="/watch"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-line bg-surface shadow-brut-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          aria-label="Về thư viện"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="line-clamp-2 font-display text-2xl font-extrabold leading-tight sm:text-3xl">{video.title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            <LevelBadge level={video.level} />
            <span className="font-semibold">{lines.length} câu</span>
            {done && <span className="chip bg-success-soft text-xs">✓ Đã xem hết</span>}
            {video.own && <DeleteButton id={video.id} />}
          </div>
        </div>
        <div className="flex rounded-2xl border-2 border-line bg-surface p-1 shadow-brut-sm max-sm:w-full" role="tablist" aria-label="Chế độ học">
          {(
            [
              ["watch", "Xem & nghe", Headphones],
              ["shadowing", "Nói đuổi", MicVocal],
              ["dictation", "Chép chính tả", PenLine],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => {
                player.pause();
                setTab(key);
              }}
              className={cn(
                "relative flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-extrabold transition-colors max-sm:h-10 max-sm:flex-1 max-sm:gap-1.5 max-sm:px-1.5 max-sm:text-[13px]",
                tab === key ? "text-white" : "text-ink-soft hover:text-ink",
              )}
            >
              {tab === key && (
                <motion.span layoutId="studio-tab" className="absolute inset-0 rounded-xl bg-pink" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
              )}
              <Icon className="relative h-4 w-4" />
              <span className="relative">{label}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          {/* Stage: the video, or the illustrated story scene. */}
          {video.source === "youtube" && video.youtubeId ? (
            <div className="card overflow-hidden p-0">
              <YouTube
                videoId={video.youtubeId}
                className="aspect-video w-full"
                iframeClassName="h-full w-full"
                opts={{ playerVars: { rel: 0, modestbranding: 1, playsinline: 1, cc_load_policy: 0, iv_load_policy: 3 } }}
                {...player.youtubeProps}
              />
            </div>
          ) : (
            // While shadowing on a phone, the line and the microphone need the room more than the cast does.
            <div className={cn(tab === "shadowing" && "max-lg:hidden")}>
              <StoryStage
                video={video}
                player={player}
                hideText={tab !== "watch" || subs === "none"}
                showVi={subs === "both"}
                activeWord={lookup?.word}
                onWord={openLookup}
              />
            </div>
          )}

          {tab === "watch" && (
            <>
              {video.source === "youtube" && (
                <CaptionBox line={current} subs={subs} onWord={openLookup} activeWord={lookup?.word} />
              )}
              <Controls player={player} subs={subs} onSubs={cycleSubs} />
              <AnimatePresence>
                {done && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="card flex flex-wrap items-center gap-4 bg-pink-faint p-4"
                  >
                    <PartyPopper className="h-8 w-8 text-pink" aria-hidden />
                    <div className="flex-1">
                      <p className="font-display font-extrabold">Bạn đã nghe hết bài này!</p>
                      <p className="text-sm text-ink-soft">Giờ nói theo từng câu cho quen miệng, hoặc chép chính tả để luyện tai nhé.</p>
                    </div>
                    <button className={buttonClass("primary", "sm")} onClick={() => setTab("shadowing")}>
                      <MicVocal className="h-4 w-4" /> Nói đuổi
                    </button>
                    <button className={buttonClass("secondary", "sm")} onClick={() => setTab("dictation")}>
                      <PenLine className="h-4 w-4" /> Chép chính tả
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </div>

        {tab === "watch" ? (
          <Transcript
            lines={lines}
            index={index}
            playing={playing}
            subs={subs}
            source={video.source}
            cast={player.cast}
            onPlay={(i) => player.playLine(i)}
            onWord={openLookup}
            activeWord={lookup?.word}
          />
        ) : tab === "shadowing" ? (
          <Shadowing video={video} player={player} />
        ) : (
          <Dictation video={video} player={player} />
        )}
      </div>

      <WordLookup target={lookup} source={video.title} onClose={() => setLookup(null)} />
    </div>
  );
}

function StoryStage({
  video,
  player,
  hideText,
  showVi,
  activeWord,
  onWord,
}: {
  video: StudioVideo;
  player: ReturnType<typeof useLinePlayer>;
  hideText: boolean;
  showVi: boolean;
  activeWord?: string | null;
  onWord: (e: React.MouseEvent<HTMLElement>, word: string, context: string) => void;
}) {
  const line = player.index >= 0 ? video.lines[player.index] : null;
  const speakerIdx = line?.speaker ? player.cast.indexOf(line.speaker) : -1;
  return (
    <div className="card bg-dots relative flex min-h-[280px] flex-col items-center justify-center gap-4 overflow-hidden p-5 text-center sm:aspect-video sm:min-h-0 sm:p-6">
      <div className="flex items-end gap-4" aria-hidden>
        {player.cast.map((name, i) => {
          const talking = player.playing && name === line?.speaker;
          return (
            <motion.div
              key={name}
              animate={talking ? { y: [0, -8, 0], scale: 1.08 } : { y: 0, scale: 1 }}
              transition={talking ? { repeat: Infinity, duration: 0.6 } : { duration: 0.2 }}
              className="flex flex-col items-center gap-1"
            >
              <span
                className={cn(
                  "grid h-12 w-12 place-items-center rounded-full border-2 border-line font-display text-lg font-extrabold shadow-brut-sm sm:h-14 sm:w-14",
                  SPEAKER_COLORS[i % SPEAKER_COLORS.length],
                  !talking && player.playing && "opacity-50",
                )}
              >
                {name[0]}
              </span>
              <span className="text-xs font-bold text-ink-soft">{name}</span>
            </motion.div>
          );
        })}
      </div>

      {line ? (
        <motion.div key={player.index} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="max-w-xl">
          {hideText ? (
            <p className="inline-flex items-center gap-2 font-display text-xl font-extrabold text-muted"><Headphones className="h-6 w-6" /> Nghe thật kỹ nhé…</p>
          ) : (
            <>
              {line.speaker && (
                <div className="mb-2 flex justify-center">
                  <span className={cn("chip text-xs", SPEAKER_COLORS[speakerIdx % SPEAKER_COLORS.length])}>{line.speaker}</span>
                </div>
              )}
              <ClickableSentence
                text={line.en}
                onWord={(e, w) => onWord(e, w, line.en)}
                active={activeWord}
                className="block font-display text-xl font-extrabold leading-relaxed sm:text-2xl"
              />
              {showVi && line.vi && <p className="mt-2 font-semibold text-ink-soft">{line.vi}</p>}
            </>
          )}
        </motion.div>
      ) : (
        <div>
          <span className="mx-auto grid h-20 w-20 place-items-center rounded-full border-2 border-line bg-surface text-pink shadow-brut-sm" aria-hidden>
            <ArtIcon emoji={video.coverEmoji || "💬"} className="h-14 w-14 text-4xl" />
          </span>
          <button className={cn(buttonClass("primary", "lg"), "mt-4")} onClick={() => player.play()}>
            <Play className="h-5 w-5" fill="currentColor" /> Bắt đầu nghe
          </button>
        </div>
      )}
    </div>
  );
}

function CaptionBox({
  line,
  subs,
  onWord,
  activeWord,
}: {
  line: SubtitleLine | null;
  subs: SubMode;
  onWord: (e: React.MouseEvent<HTMLElement>, word: string, context: string) => void;
  activeWord?: string | null;
}) {
  return (
    <div className="card flex min-h-28 flex-col items-center justify-center gap-1 px-5 py-4 text-center">
      {subs === "none" ? (
        <p className="font-bold text-muted">Phụ đề đang ẩn · bấm S để hiện</p>
      ) : line ? (
        <>
          <ClickableSentence
            text={line.en}
            onWord={(e, w) => onWord(e, w, line.en)}
            active={activeWord}
            className="font-display text-lg font-extrabold leading-relaxed sm:text-xl"
          />
          {subs === "both" && line.vi && <p className="text-ink-soft">{line.vi}</p>}
        </>
      ) : (
        <p className="font-bold text-muted">Bấm phát video, phụ đề song ngữ sẽ hiện ở đây.</p>
      )}
    </div>
  );
}

function Controls({ player, subs, onSubs }: { player: ReturnType<typeof useLinePlayer>; subs: SubMode; onSubs: () => void }) {
  const icon = "grid h-11 w-11 place-items-center rounded-xl border-2 border-line bg-surface shadow-brut-sm transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-40";
  return (
    <div className="card flex flex-wrap items-center justify-between gap-3 p-3">
      <div className="flex items-center gap-2">
        <button className={icon} onClick={player.prev} disabled={!player.ready} aria-label="Câu trước (←)" title="Câu trước (←)">
          <SkipBack className="h-5 w-5" />
        </button>
        <button
          className={cn(icon, "h-12 w-12 bg-pink text-white")}
          onClick={player.toggle}
          disabled={!player.ready}
          aria-label={player.playing ? "Tạm dừng (Space)" : "Phát (Space)"}
          title="Phát / tạm dừng (Space)"
        >
          {player.playing ? <Pause className="h-6 w-6" fill="currentColor" /> : <Play className="h-6 w-6" fill="currentColor" />}
        </button>
        <button className={icon} onClick={player.next} disabled={!player.ready} aria-label="Câu tiếp (→)" title="Câu tiếp (→)">
          <SkipForward className="h-5 w-5" />
        </button>
        <button className={icon} onClick={player.repeat} disabled={!player.ready} aria-label="Nghe lại câu này (R)" title="Nghe lại câu này (R)">
          <Repeat1 className="h-5 w-5" />
        </button>
        <button
          className={cn(icon, player.loop && "bg-ink text-surface-solid")}
          onClick={() => player.setLoop(!player.loop)}
          aria-pressed={player.loop}
          aria-label="Lặp lại câu liên tục (L)"
          title="Lặp câu liên tục (L)"
        >
          <Repeat className="h-5 w-5" />
        </button>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex rounded-xl border-2 border-line bg-surface-2 p-0.5" role="group" aria-label="Tốc độ phát">
          {RATES.map((r) => (
            <button
              key={r}
              onClick={() => player.setRate(r)}
              aria-pressed={player.rate === r}
              className={cn(
                "tabular h-9 rounded-lg px-2.5 text-xs font-extrabold",
                player.rate === r ? "bg-ink text-surface-solid" : "text-ink-soft hover:text-ink",
              )}
            >
              {r}x
            </button>
          ))}
        </div>
        <button
          onClick={onSubs}
          className="chip h-11 bg-surface px-3 text-sm shadow-brut-sm"
          title="Đổi chế độ phụ đề (S)"
          aria-label={`Phụ đề: ${SUB_LABEL[subs]}. Bấm để đổi`}
        >
          <Captions className="h-4 w-4" /> {SUB_LABEL[subs]}
        </button>
      </div>
      <p className="hidden w-full items-center gap-2 text-xs font-semibold text-muted sm:flex">
        <Keyboard className="h-3.5 w-3.5" /> Space phát/dừng · ←/→ đổi câu · R nghe lại · L lặp câu · S phụ đề · bấm vào từ để tra nghĩa
      </p>
    </div>
  );
}

function Transcript({
  lines,
  index,
  playing,
  subs,
  source,
  cast,
  onPlay,
  onWord,
  activeWord,
}: {
  lines: SubtitleLine[];
  index: number;
  playing: boolean;
  subs: SubMode;
  source: PlayerSource;
  cast: string[];
  onPlay: (i: number) => void;
  onWord: (e: React.MouseEvent<HTMLElement>, word: string, context: string) => void;
  activeWord?: string | null;
}) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>(`[data-line="${index}"]`);
    if (!el || !box.current) return;
    box.current.scrollTo({ top: el.offsetTop - box.current.clientHeight / 3, behavior: "smooth" });
  }, [index]);

  return (
    <aside className="card flex max-h-[70vh] flex-col overflow-hidden p-0 lg:max-h-[calc(100dvh-10rem)]">
      <div className="flex items-center justify-between border-b-2 border-line px-4 py-3">
        <p className="font-display font-extrabold">Bản chép lời</p>
        <span className="text-xs font-bold text-muted">
          {Math.max(0, index + 1)}/{lines.length}
        </span>
      </div>
      <div ref={box} className="relative flex-1 space-y-1 overflow-y-auto p-2">
        {lines.map((l, i) => {
          const active = i === index;
          const speakerIdx = l.speaker ? cast.indexOf(l.speaker) : -1;
          return (
            <div
              key={i}
              data-line={i}
              onClick={() => onPlay(i)}
              className={cn(
                "group flex cursor-pointer gap-2 rounded-xl border-2 px-2.5 py-2 transition-colors",
                active ? "border-line bg-pink-soft" : "border-transparent hover:bg-surface-2",
              )}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPlay(i);
                }}
                className={cn(
                  "tabular mt-0.5 h-6 shrink-0 rounded-md px-1.5 text-xs font-extrabold",
                  active && playing ? "bg-pink text-white" : "bg-surface-2 text-ink-soft group-hover:bg-surface",
                )}
                aria-label={`Phát câu ${i + 1}`}
              >
                {source === "story" ? (l.speaker ?? i + 1) : fmtTime(l.start)}
              </button>
              <div className="min-w-0 text-sm leading-relaxed">
                {subs === "none" && !active ? (
                  <p className="select-none font-semibold text-muted blur-[5px]" aria-hidden>
                    {l.en}
                  </p>
                ) : (
                  <ClickableSentence
                    text={l.en}
                    onWord={(e, w) => onWord(e, w, l.en)}
                    active={active ? activeWord : null}
                    className={cn("font-semibold", speakerIdx >= 0 && active && "text-ink")}
                  />
                )}
                {subs === "both" && l.vi && <p className="text-ink-soft">{l.vi}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

function DeleteButton({ id }: { id: string }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        const ok = await confirm({ title: "Xoá video này?", description: "Phụ đề và tiến độ xem của video cũng bị xoá theo.", confirmLabel: "Xoá", tone: "danger" });
        if (!ok) return;
        setBusy(true);
        const r = await deleteVideo(id);
        if (r.ok) router.push("/watch");
        else setBusy(false);
      }}
      className={cn("chip text-xs transition-colors", busy ? "bg-danger text-white" : "bg-surface text-ink-soft hover:text-danger")}
    >
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
      {busy ? "Đang xoá…" : "Xoá video"}
    </button>
  );
}

