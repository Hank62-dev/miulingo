"use client";

import Link from "next/link";
import { useNavTarget } from "@/shared/components/nav-progress";
import { FormPendingIcon } from "@/shared/ui/form-pending-icon";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { useEffect, useState } from "react";
import { BookOpen, Clapperboard, Headphones, Home, MessageCircleHeart, LayoutGrid, LogOut, Map as MapIcon, NotebookPen, PanelLeftClose, PanelLeftOpen, Shirt, ShoppingBag, Trophy, User, Volume2, VolumeX, X, ShieldCheck } from "lucide-react";
import { InstallApp } from "./install-app";
import { NAV_ITEMS, type NavItem } from "./nav-items";
import { Logo } from "./logo";
import { ThemeButton } from "@/shared/components/theme-toggle";
import { useUser } from "./store-hydrator";
import { signOut } from "@/features/auth/actions";
import { useSoundStore } from "@/shared/store/useSoundStore";
import { cn } from "@/shared/lib/utils";
import { useConfirm } from "@/shared/ui/confirm-dialog";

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

/** Sign-out forms ask first; once confirmed the form is resubmitted with the flag set. */
function useConfirmSignOut() {
  const confirm = useConfirm();
  return async (e: React.FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    if (form.dataset.confirmed) return;
    e.preventDefault();
    const ok = await confirm({ title: "Đăng xuất?", description: "Tiến độ học đã được lưu, lần sau đăng nhập là học tiếp được.", confirmLabel: "Đăng xuất", icon: LogOut });
    if (!ok) return;
    form.dataset.confirmed = "1";
    form.requestSubmit();
  };
}

/** Name of a control, shown beside it while the sidebar is collapsed (hover or keyboard focus). */
function Tip({ label }: { label: string }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-4 hidden -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-xl bg-obsidian px-3 py-1.5 font-display text-sm font-bold text-white opacity-0 shadow-lg transition-[opacity,transform] duration-150 group-hover/tip:translate-x-0 group-hover/tip:opacity-100 group-focus-within/tip:translate-x-0 group-focus-within/tip:opacity-100 collapsed:block dark:bg-white dark:text-obsidian"
    >
      <span className="absolute -left-1 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 rounded-[2px] bg-inherit" />
      <span className="relative">{label}</span>
    </span>
  );
}

/** Room a group heading takes above its first item (the mt-5 in railHeading). */
const HEADING_GAP = 20;

type RailItem = { group?: string };
/** The heading to show above item `i`, when it is the first of its group. */
export const railGroup = (items: RailItem[], i: number) => (items[i].group && items[i].group !== items[i - 1]?.group ? items[i].group : undefined);
/** Pixels of headings down to and including item `i`. */
export const railGap = (items: RailItem[], i: number) => HEADING_GAP * items.slice(0, i + 1).filter((_, at) => railGroup(items, at)).length;
/** Goes on an item that has `data-group`. */
export const railHeading = "mt-5 before:absolute before:-top-5 before:left-4 before:text-xs before:font-extrabold before:text-muted before:content-[attr(data-group)]";
/** While this rail is collapsed, a short rule stands in for the heading. */
const collapsedHeading =
  "collapsed:before:-top-3 collapsed:before:left-1/2 collapsed:before:h-0.5 collapsed:before:w-6 collapsed:before:-translate-x-1/2 collapsed:before:rounded-full collapsed:before:bg-ink/15 collapsed:before:content-['']";

/** One tab row (h-12) plus the gap between rows (gap-1). */
const NAV_STEP = 52;

/**
 * The open tab of a side rail: cut from the page's own background and joined to it by two inverted
 * corners, with a pink marker. It glides by its top edge, not by transform: a transform would break
 * the page's fixed background on it and flash a stray gradient while moving. Rows must be h-12, gap-1.
 */
/** `extra`: pixels of headings or gaps above the open item that the plain row step does not count (see railGap). */
export function OpenTab({ index, extra = 0 }: { index: number; extra?: number }) {
  if (index < 0) return null;
  return (
    <motion.span
      aria-hidden
      className="open-tab page-bg pointer-events-none absolute inset-x-0 top-0 h-12 rounded-l-2xl shadow-[-3px_3px_10px_-6px_rgb(0_0_0/0.25)]"
      initial={false}
      animate={{ top: index * NAV_STEP + extra }}
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
    >
      <span className="open-tab-corner page-bg tab-corner-top absolute -top-4 right-0 h-4 w-4" />
      <span className="open-tab-corner page-bg tab-corner-bottom absolute -bottom-4 right-0 h-4 w-4" />
      <span className="absolute left-1.5 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-pink" />
    </motion.span>
  );
}

export function Sidebar() {
  const pathname = useNavTarget();
  const confirmSignOut = useConfirmSignOut();
  const isAdmin = useUser()?.isAdmin ?? false;
  const muted = useSoundStore((s) => s.muted);
  const toggleMuted = useSoundStore((s) => s.toggleMuted);
  const items: NavItem[] = [...NAV_ITEMS, { href: "/profile", label: "Hồ sơ", icon: User, group: "Của bạn" }, ...(isAdmin ? [{ href: "/admin", label: "Quản trị", icon: ShieldCheck, group: "Hệ thống" }] : [])];
  const activeIndex = items.findIndex((i) => pathname === i.href || pathname.startsWith(i.href + "/"));

  return (
    <aside className="sticky top-0 z-40 hidden h-dvh w-64 shrink-0 flex-col nav-rail py-6 pl-4 transition-[width,padding] duration-300 ease-out collapsed:w-[84px] collapsed:pl-3 lg:flex">
      <div className="mb-8 flex items-center gap-2 pl-2 pr-4 collapsed:flex-col collapsed:pl-0 collapsed:pr-3">
        <Link href="/home" aria-label="MiuLingo · Trang chủ" className="min-w-0">
          <Logo className="collapsed:[&>span:last-child]:hidden" />
        </Link>
        <span className="group/tip relative ml-auto collapsed:ml-0">
          <button
            type="button"
            onClick={toggleSidebar}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-line bg-surface text-ink-soft shadow-brut-sm transition-colors hover:bg-pink-faint hover:text-ink active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            aria-label="Thu gọn / mở rộng thanh bên"
          >
            <PanelLeftClose className="h-5 w-5 collapsed:hidden" />
            <PanelLeftOpen className="hidden h-5 w-5 collapsed:block" />
          </button>
          <Tip label="Mở rộng thanh bên" />
        </span>
      </div>

      {/* Tabs run to the sidebar's right edge; the active one takes the page's own background,
          so it reads as part of the page, like a browser tab. */}
      <nav className="relative flex flex-1 flex-col gap-1" aria-label="Điều hướng chính">
        {/* One tab background that glides by its top edge, not by transform: a transform would
            break the page's fixed background on it and flash a stray gradient while moving. */}
        <OpenTab index={activeIndex} extra={railGap(items, activeIndex)} />
        {items.map((item, i) => {
          const heading = railGroup(items, i);
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              data-group={heading}
              aria-current={active ? "page" : undefined}
              className={cn(
                heading && [railHeading, collapsedHeading],
                "group/tip relative flex h-12 items-center gap-3 rounded-l-2xl pl-4 font-display text-[15px] font-bold outline-none transition-colors collapsed:justify-center collapsed:pl-0",
                active ? "text-ink" : "mr-4 rounded-r-2xl text-ink-soft hover:bg-surface/70 hover:text-ink focus-visible:bg-surface/70 collapsed:mr-3",
              )}
            >
              <Icon className={cn("relative h-5 w-5 shrink-0", active && "text-pink")} strokeWidth={2.5} />
              <span className={cn("relative truncate collapsed:sr-only", active && "font-extrabold")}>{item.label}</span>
              <Tip label={item.label} />
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-2 pl-1 pr-4 collapsed:flex-col collapsed:pl-0 collapsed:pr-3">
        <span className="group/tip relative">
          <ThemeButton />
          <Tip label="Đổi giao diện" />
        </span>
        <span className="group/tip relative">
          <button
            type="button"
            onClick={toggleMuted}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-line bg-surface shadow-brut-sm active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
            aria-label={muted ? "Bật âm thanh" : "Tắt âm thanh"}
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
          <Tip label={muted ? "Bật âm thanh" : "Tắt âm thanh"} />
        </span>
        <form action={signOut} onSubmit={confirmSignOut} className="group/tip relative ml-auto collapsed:ml-0">
          <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold text-ink-soft hover:bg-surface/70 hover:text-ink">
            <FormPendingIcon icon={LogOut} /> <span className="collapsed:sr-only">Thoát</span>
          </button>
          <Tip label="Đăng xuất" />
        </form>
      </div>
    </aside>
  );
}

const TAB_SPRING = { type: "spring", stiffness: 520, damping: 38 } as const;

/** A tiny haptic tick on Android when switching tabs. */
function buzz() {
  try {
    navigator.vibrate?.(8);
  } catch {}
}

type TabIcon = React.ComponentType<{ className?: string; strokeWidth?: number }>;

/** A tab's icon: pink and lifted a little while its tab is open. */
function TabOrb({ active, icon: Icon }: { active: boolean; icon: TabIcon }) {
  return (
    // The open tab's icon rises into the glass circle above the bar.
    <motion.span className="relative z-[1] grid h-7 place-items-center" animate={{ y: active ? -22 : 0, scale: active ? 1.15 : 1 }} transition={TAB_SPRING}>
      <Icon className={cn("h-[22px] w-[22px] transition-colors duration-200", active ? "text-pink" : "text-ink-soft")} strokeWidth={active ? 2.6 : 2.2} />
    </motion.span>
  );
}

/**
 * The open tab on phones: a see-through glass circle on the bar's top edge, holding the tab's icon.
 * It glides to whichever tab is open.
 */
function OpenTabBottom({ index, count }: { index: number; count: number }) {
  if (index < 0) return null;
  const w = 100 / count;
  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute top-[-28px] h-14 w-14 rounded-full bg-white/25 ring-1 ring-white/50 backdrop-blur-md dark:bg-white/10 dark:ring-white/15"
      initial={false}
      animate={{ left: `calc(${index * w + w / 2}% - 28px)` }}
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
    />
  );
}

/**
 * The capsule itself, with a round hole bitten out of its top edge above the open tab: the page shows
 * through the hole, around the glass circle that holds the icon. The hole slides with the open tab.
 */
function BarWithNotch({ index, count }: { index: number; count: number }) {
  // Hole centre as a share of the row of tabs (the bar has 4px padding on each side).
  const at = index < 0 ? -1 : (index + 0.5) / count;
  const hole = "radial-gradient(circle 33px at calc(4px + var(--notch) * (100% - 8px)) 0, transparent 32.5px, #000 33px)";
  return (
    <motion.span
      aria-hidden
      className="absolute inset-0 rounded-full bg-surface-solid"
      style={{ maskImage: hole, WebkitMaskImage: hole } as React.CSSProperties}
      initial={false}
      animate={{ "--notch": at } as never}
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
    />
  );
}

function TabLabel({ active, children }: { active: boolean; children: React.ReactNode }) {
  return (
    <span className={cn("font-display text-xs leading-none transition-colors", active ? "font-extrabold text-pink" : "font-bold text-muted")}>{children}</span>
  );
}

function TabItem({ href, label, icon, active, onTap }: { href: string; label: string; icon: TabIcon; active: boolean; onTap?: () => void }) {
  return (
    <li className="flex-1">
      <Link
        href={href}
        onClick={() => {
          buzz();
          onTap?.();
        }}
        aria-current={active ? "page" : undefined}
        className="relative flex h-[60px] flex-col items-center justify-start gap-1 pt-2 outline-none"
      >
        <TabOrb active={active} icon={icon} />
        <TabLabel active={active}>{label}</TabLabel>
      </Link>
    </li>
  );
}

// Each tile has a solid colour chip, and a tint that stays clearly coloured in dark themes too.
const MORE_ITEMS = [
  { href: "/shop", label: "Cửa hàng", icon: ShoppingBag, tint: "bg-pink-faint dark:bg-[#4a1d36]", chip: "bg-pink" },
  { href: "/tu-do", label: "Tủ đồ", icon: Shirt, tint: "bg-[#ffe9dc] dark:bg-[#4a2a1a]", chip: "bg-[#ee7f45]" },
  { href: "/leaderboard", label: "Thành tích", icon: Trophy, tint: "bg-gold-soft dark:bg-[#4a3812]", chip: "bg-[#f0a41f]" },
  { href: "/profile", label: "Hồ sơ", icon: User, tint: "bg-[#e6ecfa] dark:bg-[#232e4a]", chip: "bg-[#5b7fd6]" },
  { href: "/learn/notebook", label: "Sổ tay", icon: NotebookPen, tint: "bg-success-soft dark:bg-[#143d2d]", chip: "bg-[#1fa874]" },
];
const ADMIN_ITEM = { href: "/admin", label: "Quản trị", icon: ShieldCheck, tint: "bg-[#efe6ff] dark:bg-[#33255a]", chip: "bg-[#8b62e8]" };

// The plan decides what to do today, so it sits in the thumb's reach; Nghe and Nói share "Luyện".
const TABS = [
  { href: "/home", label: "Trang chủ", icon: Home, match: ["/home"] },
  { href: "/lo-trinh", label: "Lộ trình", icon: MapIcon, match: ["/lo-trinh"] },
  { href: "/learn", label: "Học", icon: BookOpen, match: ["/learn"] },
];

const PRACTICE = [
  { href: "/watch", label: "Xem & Nghe", note: "Video, hội thoại, chép chính tả", icon: Clapperboard, tint: "bg-[#e3ecff] text-[#3b6fd8] dark:bg-[#1d2740] dark:text-[#8fb0ff]" },
  { href: "/speak", label: "Luyện nói", note: "Nói chuyện với Miu theo tình huống", icon: MessageCircleHeart, tint: "bg-success-soft text-[#1c9a6c] dark:text-[#6fe0b0]" },
];

/** "Luyện" holds both listening and speaking: a tap opens a small menu above the tab to pick one. */
function PracticeTab({ active, open, onOpen, onClose }: { active: boolean; open: boolean; onOpen: () => void; onClose: () => void }) {
  return (
    <li className="relative flex-1">
      <button
        type="button"
        onClick={() => {
          buzz();
          if (open) onClose();
          else onOpen();
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        className="relative flex h-[62px] w-full flex-col items-center justify-start gap-1 pt-2.5 outline-none"
      >
        <TabOrb active={active || open} icon={Headphones} />
        <TabLabel active={active || open}>Luyện</TabLabel>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label="Chọn kiểu luyện"
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 520, damping: 34 }}
            style={{ originX: 0.8, originY: 1 }}
            className="absolute bottom-[calc(100%+12px)] right-0 z-50 w-[min(270px,calc(100vw-24px))] space-y-1.5 rounded-3xl border-2 border-line bg-surface-solid p-2 shadow-brut"
          >
            {PRACTICE.map((p) => (
              <Link key={p.href} href={p.href} role="menuitem" onClick={onClose} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-surface-2 active:scale-[0.98]">
                <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", p.tint)}>
                  <p.icon className="h-5 w-5" strokeWidth={2.4} />
                </span>
                <span className="min-w-0">
                  <span className="block font-display font-extrabold">{p.label}</span>
                  <span className="block text-xs font-semibold text-ink-soft">{p.note}</span>
                </span>
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

export function MobileNav() {
  const pathname = useNavTarget();
  const confirmSignOut = useConfirmSignOut();
  const isAdmin = useUser()?.isAdmin ?? false;
  const [open, setOpen] = useState(false);
  const [practiceOpen, setPracticeOpen] = useState(false);
  // Esc closes the Luyện menu too.
  useEffect(() => {
    if (!practiceOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPracticeOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [practiceOpen]);
  const practiceActive = ["/watch", "/speak"].some((m) => pathname === m || pathname.startsWith(m + "/"));
  const sheetDrag = useDragControls();
  const muted = useSoundStore((s) => s.muted);
  const toggleMuted = useSoundStore((s) => s.toggleMuted);
  const moreActive = MORE_ITEMS.some((m) => pathname === m.href || pathname.startsWith(m.href + "/"));
  // Which tab is open: a menu being opened wins over the page you are on.
  const pageIndex = TABS.findIndex((t) => t.match.some((m) => pathname === m || pathname.startsWith(m + "/")));
  const openIndex = open || moreActive ? TABS.length + 1 : practiceOpen || practiceActive ? TABS.length : pageIndex;

  // A chat with Miu has the bottom of the screen to itself, like any messaging app.
  if (/^\/speak\/(?!loi-sai)[^/]+$/.test(pathname)) return null;

  return (
    <>
      {practiceOpen && <div className="fixed inset-0 z-30 lg:hidden" aria-hidden onClick={() => setPracticeOpen(false)} />}
      <nav
        className="fixed inset-x-3 bottom-[max(10px,env(safe-area-inset-bottom))] z-40 mx-auto max-w-lg px-1 lg:hidden"
        aria-label="Điều hướng chính"
      >
        <BarWithNotch index={openIndex} count={TABS.length + 2} />
        <ul className="relative flex items-start">
          <OpenTabBottom index={openIndex} count={TABS.length + 2} />
          {TABS.map((t) => {
            const active = !open && !moreActive && t.match.some((m) => pathname === m || pathname.startsWith(m + "/"));
            return <TabItem key={t.href} href={t.href} label={t.label} icon={t.icon} active={active && !practiceOpen} onTap={() => setPracticeOpen(false)} />;
          })}
          <PracticeTab active={!open && !moreActive && practiceActive} open={practiceOpen} onOpen={() => setPracticeOpen(true)} onClose={() => setPracticeOpen(false)} />
          <li className="flex-1">
            <button
              type="button"
              onClick={() => {
                buzz();
                setPracticeOpen(false);
                setOpen(true);
              }}
              aria-haspopup="dialog"
              aria-expanded={open}
              className="relative flex h-[62px] w-full flex-col items-center justify-start gap-1 pt-2.5 outline-none"
            >
              <TabOrb active={moreActive || open} icon={LayoutGrid} />
              <TabLabel active={moreActive || open}>Thêm</TabLabel>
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
              className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl border-2 border-b-0 border-line bg-surface-solid px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3 lg:hidden"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 420, damping: 38 }}
              drag="y"
              // Only the grab handle drags the sheet, so swipes inside it (and in dialogs opened from it) scroll normally.
              dragListener={false}
              dragControls={sheetDrag}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => info.offset.y > 80 && setOpen(false)}
            >
              <div
                className="-mx-4 -mt-3 mb-1 flex cursor-grab touch-none justify-center pb-2 pt-3 active:cursor-grabbing"
                onPointerDown={(e) => sheetDrag.start(e)}
                aria-hidden
              >
                <span className="h-1.5 w-12 rounded-full bg-muted/40" />
              </div>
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
                {[...MORE_ITEMS, ...(isAdmin ? [ADMIN_ITEM] : [])].map((m) => (
                  <Link
                    key={m.href}
                    href={m.href}
                    onClick={() => setOpen(false)}
                    className={cn("flex items-center gap-3 rounded-2xl border-2 border-line p-3 font-display font-extrabold text-ink dark:border-white/20", m.tint)}
                  >
                    <span className={cn("grid h-10 w-10 place-items-center rounded-xl border-2 border-line text-white dark:border-white/25", m.chip)}>
                      <m.icon className="h-5 w-5" strokeWidth={2.5} />
                    </span>
                    {m.label}
                  </Link>
                ))}
              </div>
              <InstallApp />
              <div className="mt-3 flex items-center gap-2">
                <ThemeButton withLabel />
                <button
                  type="button"
                  onClick={toggleMuted}
                  aria-label={muted ? "Bật âm thanh" : "Tắt âm thanh"}
                  aria-pressed={muted}
                  className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border-2 border-line bg-surface px-3 text-sm font-bold shadow-brut-sm"
                >
                  {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />} {muted ? "Đang tắt tiếng" : "Âm thanh"}
                </button>
                <form action={signOut} onSubmit={confirmSignOut} className="ml-auto">
                  <button type="submit" className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-bold text-ink-soft hover:bg-pink-faint">
                    <FormPendingIcon icon={LogOut} /> Thoát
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
