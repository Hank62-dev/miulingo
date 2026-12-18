"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Flower,
  Flower2,
  GraduationCap,
  Ghost,
  Heart,
  Leaf,
  type LucideIcon,
  Moon,
  Palette,
  PartyPopper,
  Snowflake,
  Star,
  TreePine,
  Volume2,
} from "lucide-react";
import { SEASONS, resolveSeason, seasonForDate, todayVN, type Season, type SeasonId, type SeasonPref } from "@/features/seasons/lib/seasons";
import { speak } from "@/shared/lib/speech";
import { cn } from "@/shared/lib/utils";

export const SEASON_ICONS: Record<SeasonId, LucideIcon> = {
  newyear: PartyPopper,
  tet: Flower2,
  valentine: Heart,
  women: Flower,
  midautumn: Moon,
  halloween: Ghost,
  teacher: GraduationCap,
  christmas: TreePine,
};

// ---------- state: <html data-season> + localStorage('pl-season') ----------

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-season"] });
  window.addEventListener("storage", cb);
  return () => {
    obs.disconnect();
    window.removeEventListener("storage", cb);
  };
}

/** The season currently shown, or null. */
export function useSeason(): Season | null {
  const id = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.season ?? "",
    () => "",
  );
  return id && id in SEASONS ? SEASONS[id as SeasonId] : null;
}

function readPref(): SeasonPref {
  try {
    return (localStorage.getItem("pl-season") as SeasonPref) || "auto";
  } catch {
    return "auto";
  }
}

export function useSeasonPref(): SeasonPref {
  return useSyncExternalStore(subscribe, readPref, () => "auto");
}

export function setSeasonPref(pref: SeasonPref) {
  try {
    localStorage.setItem("pl-season", pref);
  } catch {}
  const s = resolveSeason(pref);
  if (s) document.documentElement.dataset.season = s;
  else delete document.documentElement.dataset.season;
}

// ---------- falling / floating particles ----------

const COUNT = 18;
// Deterministic pseudo-random so server and client agree and renders stay pure.
const rand = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

function Particle({ kind, i }: { kind: Season["particle"]; i: number }) {
  const alt = i % 2 === 0;
  switch (kind) {
    case "snow":
      return alt ? (
        <Snowflake className="h-full w-full text-[#8cc6ff] drop-shadow-[0_0_2px_#fff] dark:text-[#ffd9e8] dark:opacity-80 dark:drop-shadow-none" strokeWidth={2.4} />
      ) : (
        <span className="block h-1/2 w-1/2 rounded-full bg-white shadow-[0_0_0_1.5px_#bcdcff] dark:opacity-70 dark:shadow-none" />
      );
    case "heart":
      return <Heart className={cn("h-full w-full", alt ? "fill-[#ff4d6d] text-[#ff4d6d]" : "fill-[#ffb3c7] text-[#ff7fa0]")} />;
    case "star":
      return <Star className={cn("h-full w-full", alt ? "fill-[#ffd23f] text-[#e8a800]" : "fill-[#ffe9a3] text-[#ffc83d]")} />;
    case "flower":
      return <Flower2 className={cn("h-full w-full", alt ? "fill-[#ffc2dc] text-[#ff5c9a]" : "fill-[#e5d8ff] text-[#8b6cff]")} />;
    case "leaf":
      return i % 3 === 0 ? (
        <Ghost className="h-full w-full fill-white text-[#6f4fd0]" />
      ) : (
        <Leaf className={cn("h-full w-full", alt ? "fill-[#ffb257] text-[#e07f0b]" : "fill-[#ff8a5c] text-[#c2410c]")} />
      );
    case "confetti":
      return (
        <span
          className="block h-full w-1/2 rounded-sm"
          style={{ background: ["#ff5c9a", "#ffd23f", "#8b6cff", "#22b07d", "#3a9bff"][i % 5] }}
        />
      );
    case "petal":
      return (
        <svg viewBox="-20 -20 40 40" className="h-full w-full">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-9" rx="6.5" ry="9.5" transform={`rotate(${a})`} fill={alt ? "#ffd23f" : "#ffadc9"} stroke={alt ? "#e8a800" : "#ff5c9a"} strokeWidth="1.5" />
          ))}
          <circle r="4" fill={alt ? "#ff8a00" : "#ff5c9a"} />
        </svg>
      );
    case "lantern":
      return (
        <svg viewBox="0 0 30 44" className="h-full w-full drop-shadow-[0_0_6px_rgba(255,170,60,0.8)]">
          <path d="M15 0 V6" stroke="#7a3b00" strokeWidth="2" />
          <rect x="9" y="5" width="12" height="4" rx="1" fill="#e8a800" />
          <ellipse cx="15" cy="21" rx="12" ry="13" fill={alt ? "#ff4d4d" : "#ff9f2e"} stroke="#7a1d00" strokeWidth="1.5" />
          <path d="M15 8 C 9 14, 9 28, 15 34 M15 8 C 21 14, 21 28, 15 34" stroke="#7a1d00" strokeWidth="1" fill="none" opacity="0.5" />
          <rect x="9" y="33" width="12" height="4" rx="1" fill="#e8a800" />
          <path d="M15 37 V44" stroke="#e8a800" strokeWidth="2" />
        </svg>
      );
  }
}

/** Decorative particles for the active season. Hidden for reduced-motion users. */
export function SeasonLayer() {
  const season = useSeason();
  if (!season) return null;
  const rise = season.particle === "lantern";
  return (
    <div className="season-layer pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden>
      {Array.from({ length: COUNT }, (_, i) => {
        const size = 14 + rand(i, 1) * (season.particle === "lantern" ? 22 : 14);
        return (
          <span
            key={`${season.id}-${i}`}
            className={cn("absolute grid place-items-center opacity-80", rise ? "season-rise" : "season-fall")}
            style={
              {
                left: `${rand(i, 2) * 100}%`,
                width: size,
                height: size,
                animationDuration: `${(rise ? 16 : 11) + rand(i, 3) * 10}s`,
                animationDelay: `${-rand(i, 4) * 20}s`,
                "--drift": `${(rand(i, 5) - 0.5) * 160}px`,
                "--spin": `${(rand(i, 6) - 0.5) * 720}deg`,
              } as React.CSSProperties
            }
          >
            <Particle kind={season.particle} i={i} />
          </span>
        );
      })}
    </div>
  );
}

// ---------- picker ----------

export function SeasonPicker({ className, align = "right" }: { className?: string; align?: "left" | "right" }) {
  const season = useSeason();
  const pref = useSeasonPref();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const today = seasonForDate(todayVN());

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const Icon = season ? SEASON_ICONS[season.id] : Palette;
  const options: { pref: SeasonPref; label: string; hint?: string; icon: LucideIcon }[] = [
    { pref: "auto", label: "Tự động theo ngày lễ", hint: today ? `Hôm nay: ${SEASONS[today].name}` : "Hôm nay không có lễ", icon: Palette },
    { pref: "off", label: "Tắt chủ đề", icon: Check },
    ...(Object.values(SEASONS) as Season[]).map((s) => ({ pref: s.id as SeasonPref, label: s.name, icon: SEASON_ICONS[s.id] })),
  ];

  const choose = (p: SeasonPref) => {
    setSeasonPref(p);
    setOpen(false);
  };

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Chủ đề mùa lễ"
        title={season ? `Chủ đề: ${season.name}` : "Chủ đề mùa lễ"}
        className={cn(
          "inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-line shadow-brut-sm transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
          season ? "bg-pink-soft text-pink" : "bg-surface",
        )}
      >
        <Icon className="h-5 w-5" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className={cn(
              "card absolute z-50 w-64 p-2",
              align === "right" ? "right-0 top-12" : "bottom-12 left-0",
            )}
          >
            <p className="px-2 pb-1 pt-1 font-display text-sm font-extrabold">Chủ đề mùa lễ</p>
            {options.map((o, i) => {
              const active = pref === o.pref;
              return (
                <div key={o.pref}>
                  {i === 2 && <p className="px-2 pb-1 pt-2 text-xs font-bold text-muted">Xem thử</p>}
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => choose(o.pref)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-sm font-bold transition-colors hover:bg-pink-faint",
                      active && "bg-pink-soft",
                    )}
                  >
                    <o.icon className="h-4 w-4 shrink-0 text-pink" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{o.label}</span>
                      {o.hint && <span className="block text-xs font-semibold text-muted">{o.hint}</span>}
                    </span>
                    {active && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---------- learning tie-in ----------

/** Greeting and 4 holiday words to hear and learn, shown on the home page. */
export function SeasonCard() {
  const season = useSeason();
  if (!season) return null;
  const Icon = SEASON_ICONS[season.id];
  return (
    <section>
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-line bg-pink-faint text-pink">
          <Icon className="h-5 w-5" strokeWidth={2.4} />
        </span>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => speak(season.greetingEn)}
            className="inline-flex items-center gap-1.5 font-display text-xl font-extrabold tracking-tight active:text-pink"
            title="Nghe phát âm"
          >
            {season.greetingEn} <Volume2 className="h-4 w-4 text-muted" />
          </button>
          <p className="text-sm font-semibold text-ink-soft">{season.greetingVi}</p>
        </div>
      </div>
      {/* Holiday words as a swipeable strip of chips */}
      <div className="-mx-4 mt-3 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
        {season.words.map((w) => (
          <button
            key={w.en}
            type="button"
            onClick={() => speak(w.en)}
            className="key-3d group flex shrink-0 snap-start items-center gap-2 rounded-full bg-surface py-1.5 pl-4 pr-3 text-left [--key-depth:3px]"
          >
            <span>
              <span className="block font-display text-[15px] font-extrabold leading-tight">{w.en}</span>
              <span className="block text-xs font-semibold leading-tight text-ink-soft">{w.vi}</span>
            </span>
            <Volume2 className="h-4 w-4 shrink-0 text-muted group-hover:text-pink" />
          </button>
        ))}
      </div>
    </section>
  );
}
