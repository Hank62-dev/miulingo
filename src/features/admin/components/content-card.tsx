"use client";

import Image from "next/image";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { EmojiImg } from "./emoji-picker";
import { LEVEL_VI, Toggle } from "./ui";

/** Columns shared by every content grid in the admin area. */
export const CARD_GRID = "grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4";

// Level is also written out, so the tint is never the only sign of it.
const LEVEL_TINT: Record<string, string> = {
  Beginner: "bg-success-soft dark:bg-[#143d2d]",
  Intermediate: "bg-gold-soft dark:bg-[#4a3812]",
  Advanced: "bg-[#efe6ff] dark:bg-[#33255a]",
};

/** One deck, lesson, dialogue or scenario: the whole card opens its editor; the switch and the grip stay their own controls. */
export function ContentCard({
  href,
  title,
  level,
  meta = [],
  emoji,
  youtubeId,
  isPublic,
  onToggle,
  grip,
}: {
  href: string;
  title: string;
  level: string;
  meta?: string[];
  /** Left out for lessons, which have no picture of their own. */
  emoji?: string | null;
  youtubeId?: string | null;
  isPublic: boolean;
  onToggle: (on: boolean) => void;
  grip?: React.ReactNode;
}) {
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border-2 bg-surface transition-[border-color,translate] duration-200 hover:-translate-y-0.5 hover:border-pink has-[a:focus-visible]:border-pink",
        isPublic ? "border-line" : "border-dashed border-line/50",
      )}
    >
      <div className={cn("relative grid h-20 place-items-center overflow-hidden sm:h-24", LEVEL_TINT[level] ?? "bg-surface-2", !isPublic && "opacity-60 grayscale-[.5]")} aria-hidden>
        {youtubeId ? (
          <Image src={`https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`} alt="" fill sizes="280px" className="object-cover" />
        ) : emoji === undefined ? (
          <GraduationCap className="h-10 w-10 text-ink/60 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" strokeWidth={2} />
        ) : (
          <EmojiImg emoji={emoji || "📚"} className="h-12 w-12 text-4xl transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" />
        )}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 font-display font-extrabold leading-tight">
          <Link href={href} className="outline-none after:absolute after:inset-0 after:content-[''] group-hover:text-pink">
            {title}
          </Link>
        </h3>
        <p className="mt-1 text-xs font-semibold text-muted">{[LEVEL_VI[level] ?? level, ...meta].filter(Boolean).join(", ")}</p>
        <div className="relative z-[1] mt-auto flex items-center gap-2 self-stretch pt-2.5">
          <Toggle checked={isPublic} onChange={onToggle} label="" ariaLabel={`Hiện “${title}” cho học viên`} />
          <span className="pointer-events-none whitespace-nowrap text-xs font-bold text-ink-soft max-sm:-ml-0.5">{isPublic ? "Đang hiện" : "Bản nháp"}</span>
          <span className="-my-2 -mr-1.5 ml-auto">{grip}</span>
        </div>
      </div>
    </article>
  );
}
