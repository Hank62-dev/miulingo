import { BookOpen, Clapperboard, Home, MessageCircleHeart, ShoppingBag, Trophy, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; mobile?: boolean };

export const NAV_ITEMS: NavItem[] = [
  { href: "/home", label: "Trang chủ", icon: Home, mobile: true },
  { href: "/learn", label: "Từ vựng", icon: BookOpen, mobile: true },
  { href: "/watch", label: "Xem & Nghe", icon: Clapperboard, mobile: true },
  { href: "/speak", label: "Luyện nói AI", icon: MessageCircleHeart, mobile: true },
  { href: "/shop", label: "Cửa hàng", icon: ShoppingBag, mobile: true },
  { href: "/leaderboard", label: "Bảng xếp hạng", icon: Trophy },
];
