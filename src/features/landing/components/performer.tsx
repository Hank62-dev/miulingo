import Image from "next/image";
import { cn } from "@/shared/lib/utils";

const ART = {
  miu: { src: "/images/mascot/miu-wave.webp", w: 576, h: 720 },
  chick: { src: "/images/companions/chick.webp", w: 277, h: 420 },
  bunny: { src: "/images/companions/bunny.webp", w: 241, h: 420 },
  penguin: { src: "/images/companions/penguin.webp", w: 317, h: 420 },
  dragon: { src: "/images/companions/dragon.webp", w: 333, h: 420 },
} as const;
export type Who = keyof typeof ART;

type Props = { who: Who; off?: boolean; lift?: number; lean?: number; eager?: boolean; className?: string };

/** One dancer: hops every two beats with its shadow in step. `off` puts it on the other foot. Size it by height. */
export function Performer({ who, off, lift = 18, lean = 0, eager, className }: Props) {
  const a = ART[who];
  return (
    <span className={cn("relative block", className)} style={{ aspectRatio: `${a.w} / ${a.h}` }}>
      <span className={cn("lp-shadow absolute inset-x-[14%] -bottom-[3%] h-[7%] rounded-[50%] bg-black opacity-25", off && "lp-off")} aria-hidden />
      <span
        className={cn("lp-hop absolute inset-0 block", off && "lp-off")}
        style={{ "--lift": `${lift}px`, "--lean": `${lean}deg` } as React.CSSProperties}
      >
        <Image src={a.src} alt="" fill sizes={who === "miu" ? "340px" : "200px"} priority={eager} className="object-contain" draggable={false} />
      </span>
    </span>
  );
}
