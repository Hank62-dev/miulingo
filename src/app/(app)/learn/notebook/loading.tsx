// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { Bone, ListSkeleton, SkeletonPage } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <SkeletonPage className="space-y-6">
      <div className="space-y-3">
        <Bone className="h-4 w-20" />
        <Bone className="h-10 w-60" />
        <Bone className="h-4 w-full max-w-md" />
      </div>
      <Bone className="h-12 w-full rounded-2xl" />
      <ListSkeleton count={5} />
    </SkeletonPage>
  );
}
