"use client";

import { useState } from "react";
import { Volume2 } from "lucide-react";
import { speak } from "@/shared/lib/speech";
import { cn } from "@/shared/lib/utils";

export function SpeakButton({
  text,
  audioUrl,
  rate,
  className,
  size = "md",
  label,
}: {
  text: string;
  audioUrl?: string | null;
  rate?: number;
  className?: string;
  size?: "sm" | "md" | "lg";
  label?: string;
}) {
  const [playing, setPlaying] = useState(false);
  const dims = size === "sm" ? "h-8 w-8" : size === "lg" ? "h-14 w-14" : "h-10 w-10";
  return (
    <button
      type="button"
      onClick={async (e) => {
        e.stopPropagation();
        setPlaying(true);
        await speak(text, { audioUrl, rate });
        setPlaying(false);
      }}
      className={cn(
        // The ring around it widens the tap area to 44px without changing the look.
        "relative inline-flex shrink-0 items-center after:absolute after:-inset-1.5 after:content-[''] justify-center rounded-xl border-2 border-line bg-surface shadow-brut-sm transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
        playing && "bg-pink text-white",
        dims,
        className,
      )}
      aria-label={label ?? `Nghe phát âm "${text}"`}
    >
      <Volume2 className={cn(size === "lg" ? "h-7 w-7" : "h-5 w-5", playing && "animate-pulse")} />
    </button>
  );
}
