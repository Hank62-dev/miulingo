// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { SpeakHero } from "@/features/shell/components/page-heroes";
import { Bone, HeadingSkeleton, PillsSkeleton, SkeletonPage } from "@/shared/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <SpeakHero>
        <PillsSkeleton widths={["w-32", "w-28"]} />
      </SpeakHero>
      <HeadingSkeleton />
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="card flex items-center gap-3 p-3 sm:block sm:space-y-3 sm:p-6">
            <Bone className="h-12 w-12 shrink-0 rounded-2xl sm:h-14 sm:w-14" />
            <div className="flex-1 space-y-2 sm:space-y-3">
              <Bone className="h-5 w-3/4 sm:h-6" />
              <Bone className="h-5 w-24 rounded-full" />
              <Bone className="h-3.5 w-full max-sm:hidden" />
              <Bone className="h-3.5 w-4/5 max-sm:hidden" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
