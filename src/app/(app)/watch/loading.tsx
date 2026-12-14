// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { WatchHero } from "@/features/shell/components/page-heroes";
import { Bone, PillsSkeleton, SkeletonPage } from "@/shared/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <WatchHero>
        <PillsSkeleton widths={["w-32"]} />
        <Bone className="h-11 w-48 rounded-xl" />
      </WatchHero>
      {/* Rows on phones, cards from sm up, like the page */}
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="card flex overflow-hidden p-0 sm:flex-col">
            <Bone className="w-32 shrink-0 rounded-none max-sm:h-[88px] sm:aspect-video sm:w-full" />
            <div className="flex-1 space-y-2.5 p-3 sm:p-5">
              <Bone className="h-5 w-3/4" />
              <Bone className="h-4 w-1/3 rounded-full" />
              <Bone className="h-2 w-full" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
