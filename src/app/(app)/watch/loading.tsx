// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { WatchHero } from "@/components/page-heroes";
import { Bone, CardGridSkeleton, PillsSkeleton, SkeletonPage } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <WatchHero>
        <PillsSkeleton widths={["w-32"]} />
        <Bone className="h-11 w-48 rounded-xl" />
      </WatchHero>
      <CardGridSkeleton count={6} />
    </SkeletonPage>
  );
}
