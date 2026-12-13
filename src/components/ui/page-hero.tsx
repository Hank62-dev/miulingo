"use client";

import { useUser } from "@/components/layout/store-hydrator";

import { motion } from "framer-motion";
import { Mascot } from "@/components/mascot/mascot";
import type { MascotMood } from "@/components/mascot/mascot-data";
import { useUserStore } from "@/store/useUserStore";
import { cn } from "@/lib/utils";
import { TINTS, type TintName } from "@/lib/tints";

type Props = {
  tint?: TintName;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Pills / buttons under the subtitle. */
  children?: React.ReactNode;
  /** Shows the user's Miu on the right in this mood. */
  mascot?: MascotMood;
  mascotMessage?: string;
  /** Custom art instead of the mascot. */
  art?: React.ReactNode;
  className?: string;
};

/** The big pastel header shared by every tab: gradient, blobs, twinkles and Miu. */
export function PageHero({ tint = "pink", eyebrow, title, subtitle, children, mascot, mascotMessage, art, className }: Props) {
  const t = TINTS[tint];
  return (
    <section className={cn("card relative overflow-hidden bg-gradient-to-br p-6 sm:p-8", t.hero, className)}>
      <span className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/60 dark:bg-white/5" aria-hidden />
      <span className={cn("pointer-events-none absolute -bottom-24 left-1/3 h-52 w-52 rounded-full", t.blob)} aria-hidden />
      <Twinkles />

      <div className="relative flex flex-col items-center gap-5 md:flex-row md:gap-8">
        <div className="min-w-0 flex-1 text-center md:text-left">
          {eyebrow && (
            <p className="inline-flex items-center gap-1.5 rounded-full border-2 border-line bg-surface px-3 py-1 font-display text-sm font-bold shadow-brut-sm">
              <span className={cn("inline-flex items-center gap-1.5", t.text)}>{eyebrow}</span>
            </p>
          )}
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-[2.6rem]">{title}</h1>
          {subtitle && <p className="mx-auto mt-2 max-w-xl font-semibold text-ink-soft md:mx-0">{subtitle}</p>}
          {children && <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 md:justify-start">{children}</div>}
        </div>
        {art ?? (mascot && <HeroMascot mood={mascot} message={mascotMessage} />)}
      </div>
    </section>
  );
}

function HeroMascot({ mood, message }: { mood: MascotMood; message?: string }) {
  const config = useUser()?.mascot;
  const storeMood = useUserStore((s) => s.mood);
  const storeMessage = useUserStore((s) => s.message);
  return (
    <div className="relative hidden shrink-0 flex-col items-center sm:flex">
      <Mascot
        mood={storeMood !== "idle" ? storeMood : mood}
        config={config}
        size={170}
        message={storeMessage ?? message ?? null}
        bubbleSide="left"
      />
      <div className="-mt-5 h-7 w-40 rounded-[50%] bg-white shadow-[0_5px_0_rgba(0,0,0,0.06)] dark:bg-white/10" aria-hidden />
    </div>
  );
}

function Twinkles() {
  const items = [
    { x: "6%", y: "16%", d: 0 },
    { x: "44%", y: "9%", d: 0.6 },
    { x: "60%", y: "80%", d: 1.2 },
    { x: "93%", y: "58%", d: 0.3 },
  ];
  return (
    <>
      {items.map((p, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="pointer-events-none absolute text-lg text-[#ffcf33]"
          style={{ left: p.x, top: p.y }}
          animate={{ scale: [0.6, 1.1, 0.6], opacity: [0.4, 1, 0.4], rotate: [0, 20, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, delay: p.d }}
        >
          ✦
        </motion.span>
      ))}
    </>
  );
}

/** Rounded stat pill used in hero headers. */
export function HeroPill({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("tabular inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-line bg-surface px-3 text-sm font-extrabold", className)}>
      {children}
    </span>
  );
}
