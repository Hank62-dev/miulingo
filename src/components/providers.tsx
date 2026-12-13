"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { useUserStore } from "@/store/useUserStore";
import { ConfirmProvider } from "@/components/ui/confirm-dialog";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false } } }),
  );

  useEffect(() => {
    try {
      if (localStorage.getItem("pl-muted") === "1") useUserStore.setState({ muted: true });
    } catch {}
  }, []);

  return (
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">
        <ConfirmProvider>{children}</ConfirmProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
