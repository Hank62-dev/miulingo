"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Tap feedback for page changes on phones, where nothing hovers:
 * - a thin pink bar runs along the top while the next page loads (shown only past ~150ms,
 *   so pages kept in the router cache switch without a flash),
 * - the tapped link dims and pulses ([data-nav-pending] in globals.css),
 * - useNavTarget() gives the page being opened, so the tab bar can move before it arrives.
 */
const NavTarget = createContext<string | null>(null);

/** The path being navigated to, or the current path when nothing is loading. */
export function useNavTarget() {
  const pathname = usePathname();
  return useContext(NavTarget) ?? pathname;
}

type Pending = { href: string; from: string };

export function NavProgress({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [pending, setPending] = useState<Pending | null>(null);
  const [seen, setSeen] = useState(pathname);

  // The page changed: whatever was loading has arrived.
  if (seen !== pathname) {
    setSeen(pathname);
    setPending(null);
  }

  useEffect(() => {
    // Capture phase: runs before next/link's handler calls preventDefault.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      document.querySelectorAll("[data-nav-pending]").forEach((el) => el.removeAttribute("data-nav-pending"));
      a.setAttribute("data-nav-pending", "");
      setPending({ href: url.pathname, from: location.pathname });
    };
    // Back/forward never shows the bar, and must not leave a stale target behind.
    const onPop = () => setPending(null);
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  useEffect(() => {
    document.querySelectorAll("[data-nav-pending]").forEach((el) => el.removeAttribute("data-nav-pending"));
  }, [pathname]);

  // A navigation that never lands (offline, cancelled) must not leave the bar running.
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => {
      setPending(null);
      document.querySelectorAll("[data-nav-pending]").forEach((el) => el.removeAttribute("data-nav-pending"));
    }, 15_000);
    return () => clearTimeout(t);
  }, [pending]);

  const target = pending && pending.from === pathname ? pending.href : null;

  return (
    <NavTarget.Provider value={target}>
      {children}
      {target && <div className="nav-progress" role="progressbar" aria-label="Đang mở trang" />}
    </NavTarget.Provider>
  );
}
