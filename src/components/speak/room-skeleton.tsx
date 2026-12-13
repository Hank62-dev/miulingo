import { Bone } from "@/components/ui/skeleton";

/** Placeholder shaped like the speaking room: header row, a few bubbles, the mic dock. */
export function SpeakRoomSkeleton() {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-154px)] max-w-3xl flex-col max-lg:-mb-12 lg:-mb-12 lg:min-h-[calc(100dvh-138px)]" aria-busy="true" aria-label="Đang tải">
      <div className="flex items-center gap-3 pt-1">
        <Bone className="h-10 w-10 rounded-xl" />
        <Bone className="h-[52px] w-[48px] rounded-[45%]" />
        <div className="flex-1 space-y-1.5">
          <Bone className="h-5 w-2/3" />
          <Bone className="h-5 w-16 rounded-full" />
        </div>
        <Bone className="h-9 w-20 rounded-full" />
      </div>
      <div className="flex-1 space-y-5 py-6">
        <Bone className="h-16 w-3/4 rounded-3xl" />
        <Bone className="ml-auto h-12 w-2/3 rounded-3xl" />
        <Bone className="h-20 w-4/5 rounded-3xl" />
      </div>
      <div className="flex items-center justify-between pb-3">
        <div className="flex gap-2">
          <Bone className="h-12 w-12 rounded-xl" />
          <Bone className="h-12 w-12 rounded-xl" />
        </div>
        <Bone className="h-16 w-16 rounded-full" />
        <Bone className="h-10 w-24 rounded-xl" />
      </div>
    </div>
  );
}
