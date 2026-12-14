"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useUserStore, type UserStats } from "@/features/profile/store/useUserStore";

const UserContext = createContext<UserStats | null>(null);

/**
 * Seeds the client store with server data and provides the same data through context.
 * Zustand always reports its initial state during server rendering, so components read
 * the user through useUser(): the server renders the real page instead of erroring and
 * forcing a slow client-only render.
 */
export function StoreHydrator({ user, children }: { user: UserStats; children: React.ReactNode }) {
  useState(() => useUserStore.setState({ user }));
  useEffect(() => {
    useUserStore.setState({ user });
  }, [user]);
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}

/** The signed-in learner: live client state once hydrated, server data before that. */
export function useUser(): UserStats | null {
  const live = useUserStore((s) => s.user);
  const fromServer = useContext(UserContext);
  return live ?? fromServer;
}
