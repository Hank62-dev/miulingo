"use client";

import { personalize } from "@/lib/call-name";

import { create } from "zustand";
import type { MascotConfig, MascotMood } from "@/components/mascot/mascot-data";

export type UserStats = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  xp: number;
  coins: number;
  streakDays: number;
  bestStreak: number;
  todayXp: number;
  dailyGoalXp: number;
  mascot: MascotConfig;
  ownedItems: string[];
  isAdmin: boolean;
};

export type RewardEvent = {
  id: number;
  xpEarned: number;
  coinsEarned: number;
  leveledUp: boolean;
  level: number;
  streakIncreased: boolean;
  streakDays: number;
};

type State = {
  user: UserStats | null;
  mood: MascotMood;
  message: string | null;
  reward: RewardEvent | null;
  levelUp: RewardEvent | null;
  muted: boolean;
  hydrate: (user: UserStats) => void;
  patch: (p: Partial<UserStats>) => void;
  say: (mood: MascotMood, message?: string | null, ms?: number) => void;
  pushReward: (r: Omit<RewardEvent, "id">) => void;
  clearReward: () => void;
  closeLevelUp: () => void;
  toggleMuted: () => void;
};

let moodTimer: ReturnType<typeof setTimeout> | undefined;

export const useUserStore = create<State>((set, get) => ({
  user: null,
  mood: "idle",
  message: null,
  reward: null,
  levelUp: null,
  muted: false,
  hydrate: (user) => set({ user }),
  patch: (p) => set((s) => (s.user ? { user: { ...s.user, ...p } } : s)),
  say: (mood, message = null, ms = 2600) => {
    clearTimeout(moodTimer);
    // "{ten}" in a message becomes the learner's name: "Giỏi quá, Huy ơi!"
    if (message) message = personalize(message, get().user?.displayName);
    set({ mood, message });
    if (ms > 0) moodTimer = setTimeout(() => set({ mood: "idle", message: null }), ms);
  },
  pushReward: (r) => {
    const reward = { ...r, id: Date.now() };
    set(r.leveledUp ? { reward, levelUp: reward, mood: "happy" } : { reward, mood: r.xpEarned > 0 ? "happy" : "idle" });
    clearTimeout(moodTimer);
    moodTimer = setTimeout(() => set({ mood: "idle", message: null }), 2600);
  },
  clearReward: () => set({ reward: null }),
  closeLevelUp: () => set({ levelUp: null }),
  toggleMuted: () =>
    set((s) => {
      const muted = !s.muted;
      try {
        localStorage.setItem("pl-muted", muted ? "1" : "0");
      } catch {}
      return { muted };
    }),
}));
