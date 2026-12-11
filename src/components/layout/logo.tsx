import { cn } from "@/lib/utils";

export function Logo({ invert, compact, className }: { invert?: boolean; compact?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight", className)}>
      <span
        className={cn(
          "grid h-9 w-9 place-items-center rounded-xl border-2 border-obsidian text-lg shadow-[2px_2px_0_#111]",
          invert ? "bg-white" : "bg-pink",
        )}
        aria-hidden
      >
        🐾
      </span>
      {!compact && (
        <span className={invert ? "text-white" : "text-ink"}>
          Pink<span className={invert ? "text-obsidian" : "text-pink"}>Lingo</span>
        </span>
      )}
    </span>
  );
}
