// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { SpeakHero } from "@/components/page-heroes";
import { Bone, HeadingSkeleton, PillsSkeleton, SkeletonPage } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <SpeakHero>
        <PillsSkeleton widths={["w-32", "w-28"]} />
      </SpeakHero>
      <HeadingSkeleton />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="card space-y-3 p-6">
            <div className="flex items-start justify-between">
              <Bone className="h-14 w-14 rounded-2xl" />
              <Bone className="h-6 w-20 rounded-full" />
            </div>
            <Bone className="h-6 w-3/4" />
            <Bone className="h-6 w-16 rounded-full" />
            <Bone className="h-3.5 w-full" />
            <Bone className="h-3.5 w-4/5" />
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
