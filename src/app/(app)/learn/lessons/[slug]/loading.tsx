// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { Bone, SkeletonPage } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Bone className="h-10 w-10 rounded-xl" />
        <Bone className="h-3 flex-1 rounded-full" />
      </div>
      <div className="card space-y-4 p-6">
        <Bone className="h-8 w-2/3" />
        <Bone className="h-4 w-full" />
        <Bone className="h-4 w-5/6" />
        <Bone className="h-40 w-full rounded-2xl" />
      </div>
    </SkeletonPage>
  );
}
