"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useUser } from "./store-hydrator";

import { Mascot } from "@/features/mascot/components/mascot";
import type { MascotMood } from "@/features/mascot/lib/mascot-data";
import { useUserStore } from "@/features/profile/store/useUserStore";
import { cn } from "@/shared/lib/utils";
import { TINTS, type TintName } from "@/shared/lib/tints";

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

/** The open header shared by every tab: title on the page, a tinted glow and Miu peeking in. */
export function PageHero({ tint = "pink", eyebrow, title, subtitle, children, mascot, mascotMessage, art, className }: Props) {
  const t = TINTS[tint];
  return (
    <section className={cn("relative", className)}>
      {/* A soft tinted glow instead of a boxed card: the header sits on the page itself */}
      <span className={cn("pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-70 blur-3xl", t.blob)} aria-hidden />

      <div className="relative flex items-start gap-3 md:items-center md:gap-8">
        <div className="min-w-0 flex-1">
          {eyebrow && <p className={cn("inline-flex items-center gap-1.5 font-display text-sm font-bold", t.text)}>{eyebrow}</p>}
          <h1 className="mt-1.5 font-display text-[1.9rem] font-extrabold leading-[1.08] tracking-tight sm:text-[2.6rem]">{title}</h1>
          {subtitle && <p className="mt-2 max-w-xl font-semibold text-ink-soft">{subtitle}</p>}
        </div>
        {art ? <div className="shrink-0 max-md:hidden">{art}</div> : mascot && <HeroMascot mood={mascot} message={mascotMessage} />}
      </div>
      {children && <div className="relative mt-4 flex flex-wrap items-center gap-2">{children}</div>}
    </section>
  );
}

function HeroMascot({ mood, message }: { mood: MascotMood; message?: string }) {
  const config = useUser()?.mascot;
  const storeMood = useUserStore((s) => s.mood);
  const storeMessage = useUserStore((s) => s.message);
  return (
    <div className="relative -mr-2 flex shrink-0 flex-col items-center max-md:mt-12 md:mr-0">
      <Mascot
        mood={storeMood !== "idle" ? storeMood : mood}
        config={config}
        size={170}
        message={storeMessage ?? message ?? null}
        bubbleSide="left"
        className="max-md:!h-[96px] max-md:!w-[87px]"
      />
      <div className="-mt-5 h-7 w-40 max-md:hidden rounded-[50%] bg-white shadow-[0_5px_0_rgba(0,0,0,0.06)] dark:bg-white/10" aria-hidden />
    </div>
  );
}

/** A number under a page title. Plain text on purpose: only what can be pressed looks like a button. */
export function HeroStat({ children }: { children: React.ReactNode }) {
  return <span className="tabular mr-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-bold text-ink-soft">{children}</span>;
}

/** A button under a page title that leads to another page. */
export function HeroLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="tabular inline-flex h-11 items-center gap-1.5 rounded-full border-2 border-line bg-surface pl-4 pr-2.5 text-sm font-extrabold shadow-brut-sm transition-transform hover:-translate-y-0.5 active:translate-y-0"
    >
      {children}
      <ChevronRight className="h-4 w-4 text-ink-soft" aria-hidden />
    </Link>
  );
}
