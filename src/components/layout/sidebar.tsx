"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { LayoutGrid, LogOut, NotebookPen, PanelLeftClose, PanelLeftOpen, ShoppingBag, Trophy, User, Volume2, VolumeX, X } from "lucide-react";
import { InstallApp } from "./install-app";
import { NAV_ITEMS } from "./nav-items";
import { Logo } from "./logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { signOut } from "@/app/actions/auth";
import { useUserStore } from "@/store/useUserStore";
import { cn } from "@/lib/utils";

/** Collapsed state lives on <html data-sidebar>, set before paint by the theme script. */
function toggleSidebar() {
  const root = document.documentElement;
  const collapsed = root.dataset.sidebar !== "collapsed";
  if (collapsed) root.dataset.sidebar = "collapsed";
  else delete root.dataset.sidebar;
  try {
    localStorage.setItem("pl-sidebar", collapsed ? "collapsed" : "open");
  } catch {}
}

export function Sidebar() {
  const pathname = usePathname();
  const muted = useUserStore((s) => s.muted);
  const toggleMuted = useUserStore((s) => s.toggleMuted);

  return (
    <aside className="group/side sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r-2 border-line bg-surface px-4 py-6 transition-[width,padding] duration-300 ease-out collapsed:w-[84px] collapsed:px-3 lg:flex">
      <div className="mb-8 flex items-center gap-2 px-2 collapsed:flex-col collapsed:px-0">
        <Link href="/home" aria-label="MiuLingo · Trang chủ" className="min-w-0">
          <Logo className="collapsed:[&>span:last-child]:hidden" />
        </Link>
        <button
          type="button"
          onClick={toggleSidebar}
          className="ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-line bg-surface text-ink-soft shadow-brut-sm transition-colors hover:bg-pink-faint hover:text-ink active:translate-x-[2px] active:translate-y-[2px] active:shadow-none collapsed:ml-0"
          aria-label="Thu gọn / mở rộng thanh bên"
          title="Thu gọn / mở rộng thanh bên"
        >
          <PanelLeftClose className="h-5 w-5 collapsed:hidden" />
          <PanelLeftOpen className="hidden h-5 w-5 collapsed:block" />
        </button>
      </div>
      <nav className="flex flex-1 flex-col gap-1.5" aria-label="Điều hướng chính">
        {[...NAV_ITEMS, { href: "/profile", label: "Hồ sơ", icon: User }].map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              title={item.label}
              className={cn(
                "relative flex h-12 items-center gap-3 rounded-2xl px-4 collapsed:justify-center collapsed:px-0 font-display text-[15px] font-bold transition-colors",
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
              <span className="relative truncate collapsed:sr-only">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="flex items-center gap-2 px-1 collapsed:flex-col collapsed:px-0">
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
        <form action={signOut} className="ml-auto collapsed:ml-0">
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold text-ink-soft hover:bg-pink-faint hover:text-ink"
            title="Đăng xuất"
          >
            <LogOut className="h-4 w-4" /> <span className="collapsed:sr-only">Thoát</span>
          </button>
        </form>
      </div>
    </aside>
  );
}

const MORE_ITEMS = [
  { href: "/shop", label: "Cửa hàng", icon: ShoppingBag, tint: "bg-[#fff0f5] dark:bg-[#2e1d26]" },
  { href: "/leaderboard", label: "Bảng xếp hạng", icon: Trophy, tint: "bg-[#fff7e8] dark:bg-[#2e2718]" },
  { href: "/profile", label: "Hồ sơ", icon: User, tint: "bg-[#f5f0ff] dark:bg-[#26213a]" },
  { href: "/learn/notebook", label: "Sổ tay", icon: NotebookPen, tint: "bg-[#eefbf5] dark:bg-[#1c2c26]" },
];

export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const muted = useUserStore((s) => s.muted);
  const toggleMuted = useUserStore((s) => s.toggleMuted);
  const moreActive = MORE_ITEMS.some((m) => pathname === m.href || pathname.startsWith(m.href + "/"));

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        aria-label="Điều hướng chính"
      >
        <ul className="grid grid-cols-5">
          {NAV_ITEMS.filter((i) => i.mobile).map((item) => {
            const active = pathname === item.href || (pathname.startsWith(item.href + "/") && !moreActive);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold", active ? "text-pink" : "text-ink-soft")}
                >
                  <span className={cn("grid h-8 w-12 place-items-center rounded-full transition-colors", active && "bg-pink-soft")}>
                    <Icon className="h-[22px] w-[22px]" strokeWidth={2.5} />
                  </span>
                  <span className="max-w-full truncate px-0.5">{item.label.replace("Luyện nói AI", "Luyện nói")}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={open}
              className={cn("flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-bold", moreActive || open ? "text-pink" : "text-ink-soft")}
            >
              <span className={cn("grid h-8 w-12 place-items-center rounded-full transition-colors", (moreActive || open) && "bg-pink-soft")}>
                <LayoutGrid className="h-[22px] w-[22px]" strokeWidth={2.5} />
              </span>
              Thêm
            </button>
          </li>
        </ul>
      </nav>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-black/40 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Thêm"
              className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl border-2 border-b-0 border-line bg-surface px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3 lg:hidden"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 420, damping: 38 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => info.offset.y > 80 && setOpen(false)}
            >
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line/20" />
              <div className="flex items-center justify-between">
                <p className="font-display text-lg font-extrabold">Thêm</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="grid h-9 w-9 place-items-center rounded-xl border-2 border-line bg-surface"
                  aria-label="Đóng"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {MORE_ITEMS.map((m) => (
                  <Link
                    key={m.href}
                    href={m.href}
                    onClick={() => setOpen(false)}
                    className={cn("flex items-center gap-3 rounded-2xl border-2 border-line p-3 font-display font-extrabold", m.tint)}
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-xl border-2 border-line bg-surface text-pink">
                      <m.icon className="h-5 w-5" strokeWidth={2.5} />
                    </span>
                    {m.label}
                  </Link>
                ))}
              </div>
              <InstallApp />
              <div className="mt-3 flex items-center gap-2">
                <ThemeToggle />
                <button
                  type="button"
                  onClick={toggleMuted}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border-2 border-line bg-surface px-3 text-sm font-bold shadow-brut-sm"
                >
                  {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />} {muted ? "Bật âm thanh" : "Tắt âm thanh"}
                </button>
                <form action={signOut} className="ml-auto">
                  <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold text-ink-soft hover:bg-pink-faint">
                    <LogOut className="h-4 w-4" /> Đăng xuất
                  </button>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
