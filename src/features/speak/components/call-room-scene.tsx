/** Miu's room behind it on a call: a tall picture for phones held upright, a wide one for everything else. */
export function CallRoomScene() {
  return (
    <picture>
      <source media="(orientation: portrait)" srcSet="/images/background-talk/call-room-phone.webp" />
      {/* eslint-disable-next-line @next/next/no-img-element -- next/image cannot switch pictures by orientation */}
      <img
        src="/images/background-talk/call-room-laptop.webp"
        alt=""
        draggable={false}
        className="absolute inset-0 h-full w-full scale-[1.02] object-cover blur-[1.5px]"
      />
    </picture>
  );
}
