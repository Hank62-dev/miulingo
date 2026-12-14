"use client";

import Link from "next/link";
import { useNavTarget } from "@/shared/components/nav-progress";
import { FormPendingIcon } from "@/shared/ui/form-pending-icon";
import { motion } from "framer-motion";
import { lockAdmin } from "@/features/admin/lock-actions";
import { ArrowLeft, BookText, Lock, Clapperboard, FileUp, GraduationCap, History, Inbox, LayoutDashboard, Library, MessagesSquare } from "lucide-react";
import { Logo } from "@/features/shell/components/logo";
import { cn } from "@/shared/lib/utils";

export const ADMIN_NAV = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/admin/decks", label: "Kho từ vựng", icon: Library },
  { href: "/admin/import", label: "Nhập bằng AI", icon: FileUp },
  { href: "/admin/lessons", label: "Bài giảng", icon: GraduationCap },
  { href: "/admin/videos", label: "Nghe & Hội thoại", icon: Clapperboard },
  { href: "/admin/scenarios", label: "Tình huống nói", icon: MessagesSquare },
  { href: "/admin/drafts", label: "Bản nháp AI", icon: Inbox },
  { href: "/admin/audit", label: "Nhật ký", icon: History },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(href + "/");
}

export function AdminNav() {
  const pathname = useNavTarget();
  return (
    <>
      {/* Desktop rail */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r-2 border-line bg-surface px-3 py-5 lg:flex">
        <div className="flex items-center gap-2 px-2">
          <Logo />
        </div>
        <p className="mt-1 px-2 text-xs font-extrabold text-pink">Khu quản trị</p>
        <nav className="mt-6 flex flex-1 flex-col gap-1" aria-label="Quản trị">
          {ADMIN_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-11 items-center gap-3 rounded-xl px-3 font-bold transition-colors",
                  active ? "text-ink" : "text-ink-soft hover:bg-ink/5",
                )}
              >
                {active && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-xl border-2 border-line bg-pink-soft" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <item.icon className="relative h-5 w-5" strokeWidth={2.3} />
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <Link href="/home" className="flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-ink-soft hover:bg-ink/5">
          <ArrowLeft className="h-4 w-4" /> Về trang học
        </Link>
        <LockButton className="h-11 w-full px-3" />
      </aside>

      {/* Phone / tablet: sticky header with a swipeable section strip */}
      <header className="sticky top-0 z-30 border-b-2 border-line bg-surface-solid/95 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between px-4 pt-3">
          <span className="flex items-center gap-2 font-display font-extrabold">
            <BookText className="h-5 w-5 text-pink" /> Quản trị
          </span>
          <span className="flex items-center gap-1">
            <LockButton className="h-9 px-2.5" />
            <Link href="/home" className="inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-sm font-bold text-ink-soft">
              <ArrowLeft className="h-4 w-4" /> Trang học
            </Link>
          </span>
        </div>
        <nav className="flex gap-1.5 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Quản trị">
          {ADMIN_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border-2 px-3 text-sm font-extrabold",
                  active ? "border-line bg-pink text-white" : "border-transparent text-ink-soft",
                )}
              >
                <item.icon className="h-4 w-4" /> {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
    </>
  );
}

/** Locks the admin area on this device; the next visit asks for the passcode again. */
function LockButton({ className }: { className?: string }) {
  return (
    <form action={lockAdmin}>
      <button type="submit" className={cn("flex items-center gap-2 rounded-xl text-sm font-bold text-ink-soft hover:bg-ink/5", className)}>
        <FormPendingIcon icon={Lock} /> Khóa
      </button>
    </form>
  );
}
