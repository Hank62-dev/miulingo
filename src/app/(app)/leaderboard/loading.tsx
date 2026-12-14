// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { LeaderboardHero } from "@/features/shell/components/page-heroes";
import { Bone, PillsSkeleton, SkeletonPage } from "@/shared/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage className="mx-auto max-w-4xl">
      <LeaderboardHero>
        <PillsSkeleton widths={["w-36", "w-44"]} />
      </LeaderboardHero>
      <div className="card space-y-5 p-5 sm:p-6">
        <Bone className="h-6 w-64" />
        <div className="grid h-36 grid-cols-7 items-end gap-2 sm:gap-4">
          {["h-14", "h-24", "h-10", "h-32", "h-20", "h-8", "h-24"].map((h, i) => (
            <Bone key={i} className={`w-full rounded-b-none ${h}`} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => (
            <Bone key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Bone key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
    </SkeletonPage>
  );
}
