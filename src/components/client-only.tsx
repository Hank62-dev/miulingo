"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const subscribe = () => () => {};

/** Renders children only in the browser. Games shuffle with Math.random, so they must not be server-rendered. */
export function ClientOnly({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const isClient = useSyncExternalStore(subscribe, () => true, () => false);
  return isClient ? children : fallback;
}

export function GameSkeleton() {
  return (
    <div className="mx-auto max-w-2xl animate-pulse" aria-busy="true" aria-label="Đang tải màn chơi">
      <div className="mb-6 flex items-center gap-4">
        <div className="h-10 w-10 rounded-xl bg-pink-soft" />
        <div className="h-4 flex-1 rounded-full bg-pink-soft" />
      </div>
      <div className="h-[380px] rounded-[1.25rem] border-2 border-line/20 bg-surface-2" />
    </div>
  );
}
