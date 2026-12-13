import { BookOpen, Clapperboard, Home, MessageCircleHeart, ShoppingBag, Trophy, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; mobile?: boolean; /** Short name for the phone tab bar. */ short?: string };

export const NAV_ITEMS: NavItem[] = [
  { href: "/home", label: "Trang chủ", short: "Nhà", icon: Home, mobile: true },
  { href: "/learn", label: "Từ vựng", short: "Học", icon: BookOpen, mobile: true },
  { href: "/watch", label: "Xem & Nghe", short: "Nghe", icon: Clapperboard, mobile: true },
  { href: "/speak", label: "Luyện nói AI", short: "Nói", icon: MessageCircleHeart, mobile: true },
  { href: "/shop", label: "Cửa hàng", icon: ShoppingBag },
  { href: "/leaderboard", label: "Bảng xếp hạng", icon: Trophy },
];
