import { cn } from "@/shared/lib/utils";

/**
 * Loading placeholders shaped like the real pages, so a tapped tab answers at once
 * and nothing jumps when the data lands. Used by the route loading.tsx files.
 */
export function Bone({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-ink/[0.07]", className)} />;
}

/** Wraps a page placeholder; screen readers hear one "Đang tải". */
export function SkeletonPage({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("space-y-8", className)} aria-busy="true" aria-label="Đang tải">
      {children}
    </div>
  );
}

/** Stat pills under a page header. */
export function PillsSkeleton({ widths = ["w-24", "w-32"] }: { widths?: string[] }) {
  return (
    <>
      {widths.map((w, i) => (
        <Bone key={i} className={cn("h-9 rounded-full", w)} />
      ))}
    </>
  );
}

/** Header for pages whose title comes from the data (profile, shop, notebook). */
export function HeroSkeleton({ mascot = true, children }: { mascot?: boolean; children?: React.ReactNode }) {
  return (
    <section>
      <div className="flex items-start gap-3 md:items-center md:gap-8">
        <div className="min-w-0 flex-1 space-y-3">
          <Bone className="h-5 w-28 rounded-full" />
          <Bone className="h-9 w-3/4 sm:h-11" />
          <Bone className="h-4 w-full max-w-md" />
          <Bone className="h-4 w-2/3 max-w-sm" />
        </div>
        {mascot && <Bone className="h-[112px] w-[100px] shrink-0 rounded-[45%] max-md:mt-7 md:h-[170px] md:w-[150px]" />}
      </div>
      {children && <div className="mt-4 flex flex-wrap items-center gap-2">{children}</div>}
    </section>
  );
}

/** Grid of picture cards (videos, scenarios, shop items). */
export function CardGridSkeleton({ count = 6, media = "aspect-video", className }: { count?: number; media?: string; className?: string }) {
  return (
    <div className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card overflow-hidden p-0">
          <Bone className={cn("w-full rounded-none", media)} />
          <div className="space-y-2.5 p-5">
            <Bone className="h-5 w-3/4" />
            <Bone className="h-4 w-1/3 rounded-full" />
            <Bone className="h-3.5 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Rows of a list (lessons, notebook words, leaderboard). */
export function ListSkeleton({ count = 5, lead = false, className }: { count?: number; lead?: boolean; className?: string }) {
  return (
    <div className={cn("divide-y divide-line/60", className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3 py-4">
          {lead && <Bone className="h-11 w-11 shrink-0 rounded-full" />}
          <div className="min-w-0 flex-1 space-y-2">
            <Bone className="h-5 w-1/2" />
            <Bone className="h-3.5 w-4/5" />
          </div>
          <Bone className="h-7 w-16 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function HeadingSkeleton({ className }: { className?: string }) {
  return <Bone className={cn("h-7 w-44", className)} />;
}
