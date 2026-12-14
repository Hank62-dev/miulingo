import Image from "next/image";
import { cn } from "@/shared/lib/utils";

export function Logo({ invert, compact, className }: { invert?: boolean; compact?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight", className)}>
      <span
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl shadow-[0_3px_10px_-3px_rgba(255,77,141,0.5)]",
          invert ? "bg-white" : "bg-[#ffd6e6]",
        )}
        aria-hidden
      >
        <Image src="/images/mascot/miu-face.webp" alt="" width={96} height={96} className="mt-1 h-9 w-9 object-contain" priority />
      </span>
      {!compact && (
        <span className={invert ? "text-white" : "text-ink"}>
          Miu<span className={invert ? "text-obsidian" : "text-pink"}>Lingo</span>
        </span>
      )}
    </span>
  );
}
