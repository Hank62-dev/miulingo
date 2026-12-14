import { BookOpen, Clapperboard, Home, Map as MapIcon, MessageCircleHeart, ShoppingBag, Trophy, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const NAV_ITEMS: NavItem[] = [
  { href: "/home", label: "Trang chủ", icon: Home },
  { href: "/lo-trinh", label: "Lộ trình", icon: MapIcon },
  { href: "/learn", label: "Từ vựng", icon: BookOpen },
  { href: "/watch", label: "Xem & Nghe", icon: Clapperboard },
  { href: "/speak", label: "Luyện nói AI", icon: MessageCircleHeart },
  { href: "/shop", label: "Cửa hàng", icon: ShoppingBag },
  { href: "/leaderboard", label: "Bảng xếp hạng", icon: Trophy },
];
