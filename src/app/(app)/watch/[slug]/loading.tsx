// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { Bone, SkeletonPage } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage className="mx-auto max-w-5xl space-y-5">
      <div className="flex items-center gap-3">
        <Bone className="h-10 w-10 rounded-xl" />
        <Bone className="h-7 w-2/3" />
      </div>
      <Bone className="aspect-video w-full rounded-[1.25rem]" />
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Bone key={i} className="h-11 w-11 rounded-xl" />
        ))}
      </div>
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-1.5">
            <Bone className="h-5 w-4/5" />
            <Bone className="h-4 w-3/5" />
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
