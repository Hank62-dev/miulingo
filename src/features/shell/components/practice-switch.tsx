"use client";

import Link from "next/link";
import { Clapperboard, MessageCircleHeart } from "lucide-react";
import { useNavTarget } from "@/shared/components/nav-progress";
import { cn } from "@/shared/lib/utils";

const PARTS = [
  { href: "/watch", label: "Xem & Nghe", icon: Clapperboard },
  { href: "/speak", label: "Luyện nói", icon: MessageCircleHeart },
];

/** On phones Nghe and Nói share one tab ("Luyện"); this switch moves between them. */
export function PracticeSwitch() {
  const pathname = useNavTarget();
  return (
    <nav aria-label="Luyện nghe hoặc nói" className="grid grid-cols-2 gap-1 rounded-2xl border-2 border-line bg-surface p-1 lg:hidden">
      {PARTS.map((p) => {
        const active = pathname === p.href || pathname.startsWith(p.href + "/");
        return (
          <Link
            key={p.href}
            href={p.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-11 items-center justify-center gap-2 rounded-xl font-display text-sm font-extrabold transition-colors",
              active ? "bg-pink text-white" : "text-ink-soft hover:text-ink",
            )}
          >
            <p.icon className="h-4 w-4" strokeWidth={2.5} /> {p.label}
          </Link>
        );
      })}
    </nav>
  );
}
