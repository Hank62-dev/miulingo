import {
  Apple,
  BookOpen,
  BriefcaseBusiness,
  CalendarHeart,
  CloudSun,
  Coffee,
  Compass,
  Crosshair,
  Crown,
  Egg,
  Flame,
  Hand,
  Headphones,
  Hotel,
  Laptop,
  MapPinned,
  MessagesSquare,
  PawPrint,
  PenLine,
  Shuffle,
  Plane,
  Smile,
  Sprout,
  Stethoscope,
  Swords,
  UserRound,
  WalletCards,
  Zap,
  type LucideIcon,
} from "lucide-react";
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

const DECK_ICONS: Record<string, LucideIcon> = {
  "food-drinks": Apple,
  animals: PawPrint,
  "weather-nature": CloudSun,
  travel: Plane,
  jobs: UserRound,
  feelings: Smile,
  "tech-office": Laptop,
};

const STORY_ICONS: Record<string, LucideIcon> = {
  "coffee-shop-order": Coffee,
  "asking-directions-london": MapPinned,
  "airport-check-in": Plane,
  "job-interview-it": BriefcaseBusiness,
  "weekend-plans": CalendarHeart,
};

const SCENARIO_ICONS: Record<string, LucideIcon> = {
  cafe: Coffee,
  "new-friend": Hand,
  hotel: Hotel,
  doctor: Stethoscope,
  interview: BriefcaseBusiness,
  debate: MessagesSquare,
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
/** Icon for a vocabulary deck, keyed by slug. */
export const DeckIcon = make(DECK_ICONS, BookOpen);
/** Icon for a listening story/video, keyed by slug. */
export const StoryIcon = make(STORY_ICONS, Headphones);
/** Icon for an AI speaking scenario, keyed by id. */
export const ScenarioIcon = make(SCENARIO_ICONS, MessagesSquare);
/** Icon for a vocabulary game mode, keyed by mode id. */
export const ModeIcon = make(MODE_ICONS, Zap);
