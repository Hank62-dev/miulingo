import Image from "next/image";
import { DEFAULT_ART, SKINS, type MascotConfig } from "@/features/mascot/lib/mascot-data";
import { cn } from "@/shared/lib/utils";

/** Miu's head in a circle, in the fur it is wearing. */
export function MiuFace({ config, size = 32, className }: { config?: MascotConfig; size?: number; className?: string }) {
  const art = SKINS[config?.skin ?? "default"]?.art ?? DEFAULT_ART;
  return (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-full bg-pink-soft", className)} style={{ width: size, height: size }} aria-hidden>
      <Image src={art.src} alt="" width={art.w} height={art.h} sizes={`${size * 2}px`} className="absolute left-1/2 top-[6%] w-[142%] max-w-none -translate-x-1/2" />
    </span>
  );
}
