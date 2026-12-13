// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { Bone } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-6" aria-busy>
      <Bone className="h-5 w-28" />
      <Bone className="h-10 w-56" />
      <Bone className="h-5 w-full max-w-xl" />
      <Bone className="h-28 w-full rounded-3xl" />
      {Array.from({ length: 4 }, (_, i) => (
        <Bone key={i} className="h-20 w-full" />
      ))}
    </div>
  );
}
