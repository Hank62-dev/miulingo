import "server-only";
import { cache } from "react";
import { createClient, getProfile, getUser } from "@/shared/supabase/server";
import { parseMascotConfig } from "@/features/mascot/lib/mascot-data";
import type { UserStats } from "@/features/profile/store/useUserStore";

/** Start of today in Vietnam time, as an ISO timestamp. */
export function startOfTodayVN() {
  const now = new Date();
  const vn = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh" }));
  const offset = now.getTime() - vn.getTime();
  vn.setHours(0, 0, 0, 0);
  return new Date(vn.getTime() + offset).toISOString();
}

export function todayVN() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

export const getUserStats = cache(async (): Promise<UserStats | null> => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  // Profile and today's XP only need the user id: fetch them together.
  const [profile, { data: today }] = await Promise.all([
    getProfile(),
    supabase.from("activity_log").select("xp_earned").eq("user_id", user.id).gte("created_at", startOfTodayVN()),
  ]);
  if (!profile) return null;
  const todayXp = (today ?? []).reduce((s, r) => s + r.xp_earned, 0);

  // A streak only survives if the last study day is today or yesterday.
  const t = todayVN();
  const y = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(Date.now() - 86_400_000));
  // A saved rest day also covers the day before yesterday (it is spent on the next lesson).
  const y2 = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(Date.now() - 2 * 86_400_000));
  const alive = profile.last_study_date === t || profile.last_study_date === y || (profile.last_study_date === y2 && profile.streak_freezes > 0);

  return {
    id: profile.id,
    displayName: profile.display_name ?? "bạn",
    avatarUrl: profile.avatar_url,
    xp: profile.xp,
    coins: profile.coins,
    streakDays: alive ? profile.streak_days : 0,
    bestStreak: profile.best_streak,
    streakFreezes: profile.streak_freezes,
    todayXp,
    dailyGoalXp: profile.daily_goal_xp,
    mascot: parseMascotConfig(profile.mascot_config),
    ownedItems: profile.owned_items,
    isAdmin: profile.role === "admin",
  };
});

/** The last n days in Vietnam time, oldest first, with an XP bucket each. */
export function lastDaysVN(n: number) {
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  const now = Date.now();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now - (n - 1 - i) * 86_400_000);
    return { date: fmt.format(d), weekday: d.toLocaleDateString("vi-VN", { weekday: "short", timeZone: "Asia/Ho_Chi_Minh" }), xp: 0 };
  });
}

export function nowIso() {
  return new Date().toISOString();
}
