// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { Bone, SkeletonPage } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage>
      <div className="space-y-4">
        <Bone className="h-4 w-20" />
        <div className="flex items-center gap-4">
          <Bone className="h-16 w-16 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-2">
            <Bone className="h-9 w-2/3" />
            <Bone className="h-4 w-1/2" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Bone key={i} className="h-28 rounded-[1.25rem]" />
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="card flex items-center gap-3 p-3">
            <Bone className="h-14 w-14 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Bone className="h-5 w-1/3" />
              <Bone className="h-3.5 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
