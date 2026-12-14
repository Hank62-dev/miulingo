// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { LearnHero } from "@/features/shell/components/page-heroes";
import { Bone, HeadingSkeleton, PillsSkeleton, SkeletonPage } from "@/shared/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <LearnHero>
        <PillsSkeleton widths={["w-24", "w-36", "w-28"]} />
      </LearnHero>
      <Bone className="h-[132px] w-full rounded-[1.5rem]" />
      <div className="flex gap-2 overflow-hidden">
        {["w-16", "w-20", "w-24", "w-20", "w-16"].map((w, i) => (
          <Bone key={i} className={`h-9 shrink-0 rounded-full ${w}`} />
        ))}
      </div>
      {[0, 1].map((s) => (
        <div key={s} className="space-y-3">
          <HeadingSkeleton />
          <div className="flex gap-4 overflow-hidden">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="card w-[220px] shrink-0 overflow-hidden p-0">
                <Bone className="aspect-[4/3] w-full rounded-none" />
                <div className="space-y-2 p-4">
                  <Bone className="h-5 w-3/4" />
                  <Bone className="h-2.5 w-full rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </SkeletonPage>
  );
}
