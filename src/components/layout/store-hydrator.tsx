"use client";

import { useEffect, useState } from "react";
import { useUserStore, type UserStats } from "@/store/useUserStore";

/** Seeds the client store with server data: synchronously on mount, then on every server refresh. */
export function StoreHydrator({ user }: { user: UserStats }) {
  useState(() => useUserStore.setState({ user }));
  useEffect(() => {
    useUserStore.setState({ user });
  }, [user]);
  return null;
}
