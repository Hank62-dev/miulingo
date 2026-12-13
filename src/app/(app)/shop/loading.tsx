// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { Bone, CardGridSkeleton, SkeletonPage } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="card flex flex-col items-center gap-4 p-6">
          <Bone className="h-7 w-32 rounded-full" />
          <Bone className="h-[220px] w-[200px] rounded-[45%]" />
          <Bone className="h-6 w-36" />
          <Bone className="h-10 w-24 rounded-full" />
        </div>
        <div className="space-y-5">
          <Bone className="h-7 w-28 rounded-full" />
          <Bone className="h-10 w-3/4" />
          <div className="flex gap-2">
            <Bone className="h-10 w-28 rounded-full" />
            <Bone className="h-10 w-28 rounded-full" />
          </div>
          <CardGridSkeleton count={6} media="aspect-square" className="sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3" />
        </div>
      </div>
    </SkeletonPage>
  );
}
