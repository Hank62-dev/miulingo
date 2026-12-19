"use client";

import Link from "next/link";
import { useNavTarget } from "@/shared/components/nav-progress";
import { FormPendingIcon } from "@/shared/ui/form-pending-icon";
import { lockAdmin } from "@/features/admin/lock-actions";
import { ArrowLeft, BookText, Lock, Clapperboard, FileUp, GraduationCap, History, Inbox, KeyRound, LayoutDashboard, Library, MessagesSquare, ShieldAlert, Users } from "lucide-react";
import { Logo } from "@/features/shell/components/logo";
import { cn } from "@/shared/lib/utils";
import { OpenTab, railGap, railGroup, railHeading } from "@/features/shell/components/sidebar";

/** Grouped as the rail shows them: the content itself first, then the AI helpers, then accounts and the record. */
export const ADMIN_NAV = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, group: "" },
  { href: "/admin/decks", label: "Kho từ vựng", icon: Library, group: "Nội dung" },
  { href: "/admin/lessons", label: "Bài giảng", icon: GraduationCap, group: "Nội dung" },
  { href: "/admin/videos", label: "Nghe & Hội thoại", icon: Clapperboard, group: "Nội dung" },
  { href: "/admin/scenarios", label: "Tình huống nói", icon: MessagesSquare, group: "Nội dung" },
  { href: "/admin/import", label: "Nhập bằng AI", icon: FileUp, group: "AI" },
  { href: "/admin/drafts", label: "Bản nháp AI", icon: Inbox, group: "AI" },
  { href: "/admin/learners", label: "Học viên", icon: Users, group: "Người dùng" },
  { href: "/admin/activation", label: "Mã kích hoạt", icon: KeyRound, group: "Người dùng" },
  { href: "/admin/security", label: "An ninh", icon: ShieldAlert, group: "Hệ thống" },
  { href: "/admin/audit", label: "Nhật ký", icon: History, group: "Hệ thống" },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(href + "/");
}

/** A small pink count next to a menu item: drafts to review, or new security alerts. */
function Count({ n, what, className }: { n: number; what: string; className?: string }) {
  if (!n) return null;
  return (
    <span className={cn("grid h-5 min-w-5 place-items-center rounded-full bg-pink px-1.5 text-[11px] font-extrabold tabular text-white", className)} aria-label={`${n} ${what}`}>
      {n}
    </span>
  );
}

export function AdminNav({ pendingDrafts = 0, alerts = 0 }: { pendingDrafts?: number; alerts?: number }) {
  const counts: Record<string, { n: number; what: string }> = {
    "/admin/drafts": { n: pendingDrafts, what: "đang chờ duyệt" },
    "/admin/security": { n: alerts, what: "cảnh báo mới" },
  };
  const pathname = useNavTarget();
  const open = ADMIN_NAV.findIndex((item) => isActive(pathname, item.href));
  return (
    <>
      {/* Desktop rail, built like the learner sidebar: the open tab joins the page on the right. */}
      <aside className="nav-rail sticky top-0 z-40 hidden h-dvh w-60 shrink-0 flex-col py-6 pl-4 lg:flex">
        <div className="pl-2 pr-4">
          <Logo />
          <p className="mt-1 text-xs font-extrabold text-pink">Khu quản trị</p>
        </div>
        <nav className="relative mt-6 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Quản trị">
          <OpenTab index={open} extra={railGap(ADMIN_NAV, open)} />
          {ADMIN_NAV.map((item, i) => {
            const active = isActive(pathname, item.href);
            const heading = railGroup(ADMIN_NAV, i);
            return (
              <Link
                key={item.href}
                href={item.href}
                data-group={heading}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-12 shrink-0 items-center gap-3 rounded-l-2xl pl-4 font-display text-[15px] font-bold outline-none transition-colors",
                  heading && railHeading,
                  active ? "text-ink" : "mr-4 rounded-r-2xl text-ink-soft hover:bg-surface/70 hover:text-ink focus-visible:bg-surface/70",
                )}
              >
                <item.icon className={cn("relative h-5 w-5 shrink-0", active && "text-pink")} strokeWidth={2.5} />
                <span className={cn("relative truncate", active && "font-extrabold")}>{item.label}</span>
                {counts[item.href] && <Count {...counts[item.href]} className="relative ml-auto mr-3" />}
              </Link>
            );
          })}
        </nav>
        <div className="pr-4">
          <Link href="/home" className="flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-ink-soft hover:bg-surface/70 hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Về trang học
          </Link>
          <LockButton className="h-11 w-full px-3" />
        </div>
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
                {counts[item.href] && <Count {...counts[item.href]} className={active ? "bg-white text-pink" : undefined} />}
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
      <button type="submit" className={cn("flex items-center gap-2 rounded-xl text-sm font-bold text-ink-soft hover:bg-surface/70 hover:text-ink", className)}>
        <FormPendingIcon icon={Lock} /> Khóa
      </button>
    </form>
  );
}
