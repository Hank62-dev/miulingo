// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { LeaderboardHero } from "@/features/shell/components/page-heroes";
import { Bone, ListSkeleton, PillsSkeleton, SkeletonPage } from "@/shared/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage className="mx-auto max-w-4xl">
      <LeaderboardHero>
        <PillsSkeleton widths={["w-36", "w-32"]} />
      </LeaderboardHero>
      <div className="card grid grid-cols-3 items-end gap-3 px-4 pt-6 sm:px-8">
        {["h-24", "h-36", "h-16"].map((h, i) => (
          <div key={i} className="flex flex-col items-center gap-2">
            <Bone className="h-16 w-16 rounded-full" />
            <Bone className="h-4 w-16" />
            <Bone className={`w-full rounded-b-none ${h}`} />
          </div>
        ))}
      </div>
      <ListSkeleton count={5} lead />
    </SkeletonPage>
  );
}
