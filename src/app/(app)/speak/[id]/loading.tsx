// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { Bone, SkeletonPage } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage className="mx-auto max-w-5xl space-y-4">
      <div className="flex items-center gap-3">
        <Bone className="h-10 w-10 rounded-xl" />
        <Bone className="h-7 w-1/2" />
      </div>
      <div className="card space-y-4 p-5">
        <Bone className="h-16 w-3/4 rounded-2xl" />
        <Bone className="ml-auto h-12 w-2/3 rounded-2xl" />
        <Bone className="h-20 w-4/5 rounded-2xl" />
        <div className="flex justify-center pt-6">
          <Bone className="h-20 w-20 rounded-full" />
        </div>
      </div>
    </SkeletonPage>
  );
}
