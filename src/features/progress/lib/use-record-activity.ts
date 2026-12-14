"use client";

import { useCallback } from "react";
import { recordActivity, type ActivityInput } from "@/features/progress/actions";
import { useUserStore } from "@/features/profile/store/useUserStore";

/** Sends a finished activity to the server and plays the reward celebration. */
export function useRecordActivity() {
  const patch = useUserStore((s) => s.patch);
  const pushReward = useUserStore((s) => s.pushReward);

  return useCallback(
    async (input: ActivityInput) => {
      const res = await recordActivity(input);
      if (!res.ok) return null;
      const d = res.data;
      patch({ xp: d.xp, coins: d.coins, streakDays: d.streak_days, todayXp: d.today_xp });
      pushReward({
        xpEarned: d.xp_earned,
        coinsEarned: d.coins_earned,
        leveledUp: d.leveled_up,
        level: d.level,
        streakIncreased: d.streak_increased,
        streakDays: d.streak_days,
      });
      return d;
    },
    [patch, pushReward],
  );
}
