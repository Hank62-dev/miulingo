// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { LessonsHero } from "@/features/shell/components/page-heroes";
import { HeadingSkeleton, ListSkeleton, SkeletonPage } from "@/shared/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <LessonsHero />
      {[0, 1].map((s) => (
        <div key={s} className="space-y-1">
          <HeadingSkeleton className="w-32" />
          <ListSkeleton count={3} />
        </div>
      ))}
    </SkeletonPage>
  );
}
