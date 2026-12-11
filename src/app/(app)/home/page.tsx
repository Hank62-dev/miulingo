import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getUserStats, lastDaysVN, nowIso, startOfTodayVN } from "@/lib/data";
import { HomeDashboard } from "./home-dashboard";

export const metadata: Metadata = { title: "Trang chủ" };

export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const [user, sp, supabase] = await Promise.all([getUserStats(), searchParams, createClient()]);
  if (!user) return null;

  const weekAgo = new Date(new Date(startOfTodayVN()).getTime() - 6 * 86_400_000).toISOString();
  const [{ data: week }, { count: due }, { count: learned }, { count: saved }] = await Promise.all([
    supabase.from("activity_log").select("created_at, xp_earned").eq("user_id", user.id).gte("created_at", weekAgo),
    supabase
      .from("user_vocab_progress")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .lte("next_review_at", nowIso()),
    supabase.from("user_vocab_progress").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("notebook_words").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);

  // XP per day for the last 7 days (Vietnam time).
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  const days = lastDaysVN(7);
  for (const row of week ?? []) {
    const key = fmt.format(new Date(row.created_at));
    const day = days.find((d) => d.date === key);
    if (day) day.xp += row.xp_earned;
  }

  return <HomeDashboard welcome={sp.welcome === "1"} days={days} dueCount={due ?? 0} learnedCount={learned ?? 0} savedCount={saved ?? 0} />;
}
