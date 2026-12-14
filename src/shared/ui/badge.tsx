import { cn } from "@/shared/lib/utils";

const LEVEL_STYLE: Record<string, string> = {
  Beginner: "bg-success-soft text-ink",
  Intermediate: "bg-gold-soft text-ink",
  Advanced: "bg-pink-soft text-ink",
};

const LEVEL_VI: Record<string, string> = {
  Beginner: "Cơ bản",
  Intermediate: "Trung cấp",
  Advanced: "Nâng cao",
};

export function LevelBadge({ level, className }: { level: string | null; className?: string }) {
  if (!level) return null;
  return <span className={cn("chip", LEVEL_STYLE[level] ?? "bg-surface", className)}>{LEVEL_VI[level] ?? level}</span>;
}
