"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { cn } from "@/shared/lib/utils";

/** Back in the app after at least this long away: fetch fresh data. */
const STALE_AFTER_MS = 2 * 60_000;
/** How far to pull (after damping) before letting go refreshes. */
const THRESHOLD = 70;
const MAX_PULL = 110;

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/** Whether the touch began inside something that scrolls on its own and isn't at its top. */
function insideScrolledBox(target: EventTarget | null) {
  const start = target instanceof Element ? target : null;
  if (start?.closest("[role='dialog'], [data-no-pull]")) return true;
  for (let el = start; el && el !== document.body; el = el.parentElement) {
    if (el.scrollTop > 0 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) return true;
  }
  return false;
}

/**
 * Keeps what the learner sees fresh, without reloading the page (what they typed and where they are stay put):
 * - coming back to the app after 2 minutes or more, or getting the connection back, refreshes the data;
 * - in the installed app, which has no reload button, pulling down from the top refreshes it too.
 */
export function AppRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const shownAt = useRef(0);

  // Refresh when the app comes back after a while, or comes back online.
  useEffect(() => {
    let hiddenAt = 0;
    const refresh = () => startTransition(() => router.refresh());
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt >= STALE_AFTER_MS) refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", refresh);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", refresh);
    };
  }, [router]);

  // Pull to refresh, only in the installed app: browsers already have their own.
  useEffect(() => {
    if (!isStandalone()) return;
    let startY = 0;
    let startX = 0;
    let tracking = false;
    let pulling = false;
    let distance = 0;

    const onStart = (e: TouchEvent) => {
      tracking =
        e.touches.length === 1 && window.scrollY <= 0 && document.body.style.overflow !== "hidden" && !insideScrolledBox(e.target);
      pulling = false;
      distance = 0;
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
    };
    const onMove = (e: TouchEvent) => {
      if (!tracking) return;
      const dy = e.touches[0].clientY - startY;
      const dx = e.touches[0].clientX - startX;
      if (!pulling) {
        // A sideways swipe or a scroll up is not a pull.
        if (Math.abs(dx) > Math.abs(dy) || dy < 0 || window.scrollY > 0) {
          if (Math.abs(dx) > 8 || dy < -8) tracking = false;
          return;
        }
        if (dy < 10) return;
        pulling = true;
      }
      distance = Math.min(MAX_PULL, (dy - 10) * 0.5);
      setPull(distance);
      if (e.cancelable) e.preventDefault(); // stop the page bouncing under the finger
    };
    const onEnd = () => {
      if (pulling && distance >= THRESHOLD) {
        shownAt.current = Date.now();
        setRefreshing(true);
        startTransition(() => router.refresh());
      }
      tracking = pulling = false;
      distance = 0;
      setPull(0);
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [router]);

  // Hide the spinner once the fresh data is in, after a short beat so it doesn't just flash.
  useEffect(() => {
    if (!refreshing || pending) return;
    const id = setTimeout(() => setRefreshing(false), Math.max(0, 500 - (Date.now() - shownAt.current)));
    return () => clearTimeout(id);
  }, [refreshing, pending]);

  const visible = refreshing || pull > 0;
  const offset = refreshing ? THRESHOLD * 0.8 : pull;
  const ready = pull >= THRESHOLD;

  return (
    <div
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed left-1/2 top-[env(safe-area-inset-top)] z-[80] -ml-6",
        // Follows the finger directly; glides only when it springs back or settles.
        pull > 0 ? "transition-none" : "transition-[transform,opacity] duration-300 ease-out motion-reduce:duration-0",
      )}
      style={{ transform: `translateY(${offset - 56}px)`, opacity: visible ? Math.min(1, offset / (THRESHOLD * 0.6)) : 0 }}
    >
      <span className="relative grid h-12 w-12 place-items-center rounded-full border-2 border-line bg-surface-solid shadow-brut-sm">
        <Image
          src="/images/mascot/miu-face.webp"
          alt=""
          width={96}
          height={96}
          className={cn("h-9 w-9 object-contain transition-transform", ready && !refreshing && "scale-110")}
          style={{ transform: refreshing ? undefined : `rotate(${pull * 2.4}deg)` }}
        />
        {refreshing && (
          <span className="absolute -inset-1 animate-spin rounded-full border-[3px] border-pink border-t-transparent motion-reduce:animate-none" aria-hidden />
        )}
      </span>
      <span className="sr-only">{refreshing ? "Đang làm mới" : ready ? "Thả tay để làm mới" : ""}</span>
    </div>
  );
}
