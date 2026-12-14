"use client";

import { create } from "zustand";

/** Whether sound effects and tap clicks are off. Remembered on this device. */
export const useSoundStore = create<{ muted: boolean; toggleMuted: () => void }>((set) => ({
  muted: false,
  toggleMuted: () =>
    set((s) => {
      const muted = !s.muted;
      try {
        localStorage.setItem("pl-muted", muted ? "1" : "0");
      } catch {}
      return { muted };
    }),
}));
