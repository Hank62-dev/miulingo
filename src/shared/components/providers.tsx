"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { useSoundStore } from "@/shared/store/useSoundStore";
import { ConfirmProvider } from "@/shared/ui/confirm-dialog";
import { NavProgress } from "./nav-progress";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false } } }),
  );

  useEffect(() => {
    try {
      if (localStorage.getItem("pl-muted") === "1") useSoundStore.setState({ muted: true });
    } catch {}
  }, []);

  useEffect(() => {
    // iOS Safari only applies :active styles once the page listens for touches.
    const noop = () => {};
    // A short buzz under the finger for the big 3D buttons (Android; iOS has no web vibration).
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || useSoundStore.getState().muted) return;
      const el = (e.target as Element | null)?.closest?.(".key-3d");
      if (el && !(el as HTMLButtonElement).disabled) navigator.vibrate?.(8);
    };
    document.addEventListener("touchstart", noop, { passive: true });
    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      document.removeEventListener("touchstart", noop);
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">
        <ConfirmProvider>
          <NavProgress>{children}</NavProgress>
        </ConfirmProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
