// Shown at once while this page loads; shaped like the page so nothing jumps when it arrives.
import { Bone } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-8" aria-busy>
      <div className="stage -mx-4 -mt-6 h-[clamp(330px,52svh,430px)] lg:mx-0 lg:mt-0 lg:h-[calc(100svh-8rem)] lg:min-h-[540px] lg:rounded-[2rem]" />
      <div className="space-y-4 pt-5 lg:pt-0">
        <Bone className="hidden h-9 w-2/3 lg:block" />
        <Bone className="h-12 w-full rounded-2xl" />
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Bone key={i} className="aspect-square rounded-[1.25rem]" />
          ))}
        </div>
      </div>
    </div>
  );
}
