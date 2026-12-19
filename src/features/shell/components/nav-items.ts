import { BookOpen, Clapperboard, Home, Map as MapIcon, MessageCircleHeart, Shirt, ShoppingBag, Trophy, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; /** Heading it sits under in the sidebar. */ group?: string };

export const NAV_ITEMS: NavItem[] = [
  { href: "/home", label: "Trang chủ", icon: Home },
  { href: "/lo-trinh", label: "Lộ trình", icon: MapIcon, group: "Học tập" },
  { href: "/learn", label: "Từ vựng", icon: BookOpen, group: "Học tập" },
  { href: "/watch", label: "Xem & Nghe", icon: Clapperboard, group: "Học tập" },
  { href: "/speak", label: "Luyện nói AI", icon: MessageCircleHeart, group: "Học tập" },
  { href: "/shop", label: "Cửa hàng", icon: ShoppingBag, group: "Của bạn" },
  { href: "/tu-do", label: "Tủ đồ", icon: Shirt, group: "Của bạn" },
  { href: "/leaderboard", label: "Thành tích", icon: Trophy, group: "Của bạn" },
];
