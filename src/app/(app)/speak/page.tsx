import type { Metadata } from "next";
import { SpeakHero } from "@/components/page-heroes";
import Link from "next/link";
import { ArrowRight, BookX, Drama, Mic, Trophy } from "lucide-react";
import { ScenarioIcon } from "@/components/ui/icons";
import { createClient, getUser } from "@/lib/supabase/server";
import { hasGemini } from "@/lib/gemini";
import { listScenarios } from "@/lib/scenarios-db";
import { LevelBadge } from "@/components/ui/badge";
import { HeroPill } from "@/components/ui/page-hero";
import { tintAt } from "@/lib/tints";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Luyện nói AI" };

export default async function SpeakPage() {
  const [user, supabase] = await Promise.all([getUser(), createClient()]);
  const [{ data: sessions }, SCENARIOS, { count: mistakesLeft }] = await Promise.all([
    supabase
      .from("ai_sessions")
      .select("scenario_id, overall_score, created_at")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false })
      .limit(200),
    listScenarios(),
    supabase.from("speaking_mistakes").select("id", { count: "exact", head: true }).eq("user_id", user!.id).eq("mastered", false),
  ]);

  const best = new Map<string, number>();
  for (const s of sessions ?? []) best.set(s.scenario_id, Math.max(best.get(s.scenario_id) ?? 0, s.overall_score ?? 0));

  return (
    <div className="space-y-8">
      <SpeakHero>
        <HeroPill>
          <Drama className="h-4 w-4 text-[#22b07d]" /> {SCENARIOS.length} tình huống
        </HeroPill>
        <HeroPill>
          <Trophy className="h-4 w-4 text-gold" /> Đã thử {best.size}
        </HeroPill>
        <Link
          href="/speak/loi-sai"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-line bg-surface px-3 text-sm font-extrabold shadow-brut-sm transition-transform hover:-translate-y-0.5"
        >
          <BookX className="h-4 w-4 text-pink" /> Sổ lỗi sai ({mistakesLeft ?? 0})
        </Link>
        {!hasGemini() && (
          <p className="w-full rounded-xl border-2 border-line bg-surface px-3 py-2 text-sm font-bold">
            Chưa cấu hình GEMINI_API_KEY trên máy chủ, nên AI chưa trả lời được.
          </p>
        )}
      </SpeakHero>

      <h2 className="font-display text-xl font-extrabold">Chọn tình huống</h2>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {SCENARIOS.map((s, i) => {
          const score = best.get(s.id);
          const tint = tintAt(i + 2);
          return (
            <Link
              key={s.id}
              href={`/speak/${s.id}`}
              className={cn("card group flex flex-col gap-3 p-5 transition-transform hover:-translate-y-1 hover:shadow-brut-lg", tint.card)}
            >
              <div className="flex items-start justify-between">
                <span className={cn("grid h-16 w-16 place-items-center rounded-2xl border-2 border-line shadow-brut-sm transition-transform group-hover:-rotate-6 group-hover:scale-105", tint.solid)}>
                  <ScenarioIcon id={s.id} className="h-8 w-8" />
                </span>
                {score !== undefined && <span className="chip bg-success-soft text-xs">Tốt nhất {score}</span>}
              </div>
              <div>
                <h2 className="font-display text-lg font-extrabold">{s.title}</h2>
                <LevelBadge level={s.level} className="mt-1" />
              </div>
              <ul className="space-y-1 text-sm font-semibold text-ink-soft">
                {s.mission.map((m) => (
                  <li key={m} className="flex gap-2">
                    <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", tint.solid)} />
                    {m}
                  </li>
                ))}
              </ul>
              <span className="mt-auto flex items-center justify-between pt-2">
                <span className={cn("inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-line px-3 text-sm font-extrabold shadow-brut-sm", tint.solid)}>
                  <Mic className="h-4 w-4" /> Bắt đầu nói
                </span>
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
