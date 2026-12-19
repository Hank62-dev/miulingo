import { Compass, Crosshair, Crown, Egg, Flame, PenLine, Shuffle, Sprout, Swords, WalletCards, Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";

type IconProps = { className?: string; strokeWidth?: number };

const RANK_ICONS: Record<string, LucideIcon> = {
  "Mầm non": Sprout,
  "Tập sự": Egg,
  "Nhà thám hiểm": Compass,
  "Chiến binh": Swords,
  "Cao thủ": Flame,
  "Huyền thoại": Crown,
};

const MODE_ICONS: Record<string, LucideIcon> = {
  flashcard: WalletCards,
  "speed-match": Zap,
  "audio-sniper": Crosshair,
  cloze: Crown,
  dictation: PenLine,
  mix: Shuffle,
};

function make(map: Record<string, LucideIcon>, fallback: LucideIcon) {
  return function Icon({ id, className, strokeWidth = 2.4 }: IconProps & { id: string | null | undefined }) {
    const C = (id && map[id]) || fallback;
    return <C className={cn("h-5 w-5", className)} strokeWidth={strokeWidth} aria-hidden />;
  };
}

/** Icon for a learner rank, keyed by rank name from lib/level. */
export const RankIcon = make(RANK_ICONS, Sprout);
/** Icon for a vocabulary game mode, keyed by mode id. */
export const ModeIcon = make(MODE_ICONS, Zap);
