// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { Bone, HeroSkeleton, SkeletonPage } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage className="space-y-6">
      <HeroSkeleton>
        <div className="w-full max-w-md space-y-2">
          <Bone className="h-4 w-full rounded-full" />
          <Bone className="h-3.5 w-32" />
        </div>
        <Bone className="h-11 w-40 rounded-xl" />
      </HeroSkeleton>
      <div className="grid grid-cols-3 gap-y-5 py-5">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="space-y-1.5">
            <Bone className="h-5 w-5 rounded-md" />
            <Bone className="h-7 w-14" />
            <Bone className="h-3 w-20" />
          </div>
        ))}
      </div>
      <Bone className="h-5 w-48" />
      <Bone className="h-36 w-full rounded-2xl" />
    </SkeletonPage>
  );
}
