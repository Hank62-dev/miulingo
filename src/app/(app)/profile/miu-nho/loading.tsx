// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { Bone } from "@/shared/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl space-y-8" aria-busy>
      <Bone className="h-5 w-20" />
      <Bone className="h-10 w-72 max-w-full" />
      <Bone className="h-20 w-full rounded-3xl" />
      {Array.from({ length: 4 }, (_, i) => (
        <Bone key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}
