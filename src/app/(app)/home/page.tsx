import type { Metadata } from "next";
import { createClient } from "@/shared/supabase/server";
import { getUserStats, lastDaysVN } from "@/features/profile/lib/user-stats";
import { HomeDashboard } from "@/features/home/components/home-dashboard";
import { getTodayPlan } from "@/features/plan/lib/plan-data";

export const metadata: Metadata = { title: "Trang chủ" };

export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const [user, sp, supabase] = await Promise.all([getUserStats(), searchParams, createClient()]);
  if (!user) return null;

  // One RPC instead of four queries: a single round trip to the database.
  const [{ data }, plan] = await Promise.all([supabase.rpc("home_summary"), getTodayPlan(user.id)]);
  const summary = (data ?? {}) as { week?: Record<string, number>; due?: number; learned?: number; saved?: number };
  const days = lastDaysVN(7).map((d) => ({ ...d, xp: summary.week?.[d.date] ?? 0 }));
  const due = summary.due ?? 0;
  const learned = summary.learned ?? 0;
  const saved = summary.saved ?? 0;

  return <HomeDashboard welcome={sp.welcome === "1"} days={days} dueCount={due} learnedCount={learned} savedCount={saved} plan={plan} />;
}
