"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { LogOut, User, Volume2, VolumeX } from "lucide-react";
import { NAV_ITEMS } from "./nav-items";
import { Logo } from "./logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { signOut } from "@/app/actions/auth";
import { useUserStore } from "@/store/useUserStore";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const muted = useUserStore((s) => s.muted);
  const toggleMuted = useUserStore((s) => s.toggleMuted);

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r-2 border-line bg-surface px-4 py-6 lg:flex">
      <Link href="/home" className="mb-8 px-2">
        <Logo />
      </Link>
      <nav className="flex flex-1 flex-col gap-1.5" aria-label="Điều hướng chính">
        {[...NAV_ITEMS, { href: "/profile", label: "Hồ sơ", icon: User }].map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-12 items-center gap-3 rounded-2xl px-4 font-display text-[15px] font-bold transition-colors",
                active ? "text-ink" : "text-ink-soft hover:bg-pink-faint hover:text-ink",
              )}
            >
              {active && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-2xl border-2 border-line bg-pink-soft shadow-brut-sm"
                  transition={{ type: "spring", stiffness: 500, damping: 38 }}
                />
              )}
              <Icon className={cn("relative h-5 w-5", active && "text-pink")} strokeWidth={2.5} />
              <span className="relative">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="flex items-center gap-2 px-1">
        <ThemeToggle />
        <button
          type="button"
          onClick={toggleMuted}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-line bg-surface shadow-brut-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          aria-label={muted ? "Bật âm thanh" : "Tắt âm thanh"}
          title={muted ? "Bật âm thanh" : "Tắt âm thanh"}
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
        <form action={signOut} className="ml-auto">
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold text-ink-soft hover:bg-pink-faint hover:text-ink"
          >
            <LogOut className="h-4 w-4" /> Thoát
          </button>
        </form>
      </div>
    </aside>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      aria-label="Điều hướng chính"
    >
      <ul className="grid grid-cols-5">
        {NAV_ITEMS.filter((i) => i.mobile).map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold", active ? "text-pink" : "text-ink-soft")}
              >
                <motion.span animate={{ y: active ? -2 : 0, scale: active ? 1.12 : 1 }}>
                  <Icon className="h-6 w-6" strokeWidth={2.5} />
                </motion.span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
