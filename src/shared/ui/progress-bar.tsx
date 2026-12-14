"use client";

import { motion } from "framer-motion";
import { cn } from "@/shared/lib/utils";

export function ProgressBar({
  value,
  className,
  barClassName,
  label,
}: {
  value: number;
  className?: string;
  barClassName?: string;
  label?: string;
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div
      className={cn("relative h-4 overflow-hidden rounded-full border-2 border-line bg-surface", className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
    >
      <motion.div
        className={cn("h-full rounded-full bg-pink", barClassName)}
        initial={false}
        animate={{ width: `${pct}%` }}
        transition={{ type: "spring", stiffness: 120, damping: 20 }}
      />
      <div className="pointer-events-none absolute inset-x-2 top-[3px] h-[3px] rounded-full bg-white/40" />
    </div>
  );
}
