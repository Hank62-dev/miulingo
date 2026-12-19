"use client";

import { useUser } from "./store-hydrator";

import { usePathname } from "next/navigation";
import { Mascot } from "@/features/mascot/components/mascot";
import { useUserStore } from "@/features/profile/store/useUserStore";

// Pages with their own big mascot hide the floating one.
const HIDDEN_ON = ["/home", "/shop", "/tu-do", "/learn", "/watch", "/speak", "/leaderboard", "/profile", "/speak/", "/watch/"];

export function MascotDock() {
  const pathname = usePathname();
  const mood = useUserStore((s) => s.mood);
  const message = useUserStore((s) => s.message);
  const mascot = useUser()?.mascot;
  if (HIDDEN_ON.some((p) => pathname === p || (p.endsWith("/") && pathname.startsWith(p)))) return null;
  return (
    <div className="pointer-events-none fixed bottom-24 right-3 z-30 hidden sm:block lg:bottom-6 lg:right-6">
      <Mascot mood={mood} message={message} config={mascot} size={96} bubbleSide="left" />
    </div>
  );
}
