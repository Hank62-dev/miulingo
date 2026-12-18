import type { Metadata } from "next";
import { SpeakHero } from "@/features/shell/components/page-heroes";
import Link from "next/link";
import { ArrowRight, BookX, Drama, MessageCircle, Trophy } from "lucide-react";
import { ScenarioIcon } from "@/shared/ui/icons";
import { createClient, getUser } from "@/shared/supabase/server";
import { hasGemini } from "@/shared/ai/gemini";
import { FreeTalkCard } from "@/features/speak/components/free-talk-card";
import { FREE_TALK_ID } from "@/features/speak/lib/scene";
import { linesOf } from "@/features/speak/lib/thread";
import { getScenario, getThread, listScenarios } from "@/features/speak/lib/scenarios-db";
import { LevelBadge } from "@/shared/ui/badge";
import { HeroPill } from "@/features/shell/components/page-hero";
import { tintAt } from "@/shared/lib/tints";
import { cn } from "@/shared/lib/utils";
import { LevelFilter, levelFromParam } from "@/shared/components/level-filter";

export const metadata: Metadata = { title: "Luyện nói AI" };

export default async function SpeakPage({ searchParams }: PageProps<"/speak">) {
  const [user, supabase, sp] = await Promise.all([getUser(), createClient(), searchParams]);
  const level = levelFromParam(sp["cap-do"]);
  const [{ data: sessions }, SCENARIOS, { count: mistakesLeft }, friend, { items }] = await Promise.all([
    supabase
      .from("ai_sessions")
      .select("scenario_id, overall_score, created_at")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false })
      .limit(200),
    listScenarios(),
    supabase.from("speaking_mistakes").select("id", { count: "exact", head: true }).eq("user_id", user!.id).eq("mastered", false),
    getScenario(FREE_TALK_ID),
    getThread(FREE_TALK_ID),
  ]);
  const lastLine = linesOf(items).at(-1);

  const counts: Record<string, number> = {};
  for (const s of SCENARIOS) if (s.level) counts[s.level] = (counts[s.level] ?? 0) + 1;
  const best = new Map<string, number>();
  for (const s of sessions ?? []) if (s.scenario_id !== FREE_TALK_ID) best.set(s.scenario_id, Math.max(best.get(s.scenario_id) ?? 0, s.overall_score ?? 0));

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
            Miu AI đang tạm nghỉ nên chưa trò chuyện được. Bạn quay lại sau nhé.
          </p>
        )}
      </SpeakHero>

      {friend && <FreeTalkCard title={friend.title} line={lastLine ?? { role: "ai", en: friend.opening.en }} talked={items.some((i) => i.kind === "call" || (i.kind === "msg" && i.role === "user"))} />}

      <div className="space-y-3">
        <h2 className="font-display text-xl font-extrabold">Chọn tình huống</h2>
        <LevelFilter path="/speak" active={level} counts={counts} total={SCENARIOS.length} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {SCENARIOS.filter((s) => !level || s.level === level).map((s) => {
          const score = best.get(s.id);
          const tint = tintAt(SCENARIOS.indexOf(s) + 2);
          return (
            <Link
              key={s.id}
              href={`/speak/${s.id}`}
              className={cn("card group flex items-center gap-3 p-3 transition-transform hover:-translate-y-1 hover:shadow-brut-lg sm:flex-col sm:items-stretch sm:p-5", tint.card)}
            >
              <div className="flex shrink-0 items-start justify-between">
                <span className={cn("grid h-12 w-12 place-items-center rounded-2xl border-2 border-line shadow-brut-sm transition-transform group-hover:-rotate-6 group-hover:scale-105 sm:h-16 sm:w-16", tint.solid)}>
                  <ScenarioIcon id={s.id} className="h-6 w-6 sm:h-8 sm:w-8" />
                </span>
                {score !== undefined && <span className="chip bg-success-soft text-xs max-sm:hidden">Tốt nhất {score}</span>}
              </div>
              <div className="min-w-0 flex-1 sm:flex-none">
                <h2 className="truncate font-display text-base font-extrabold sm:text-lg">{s.title}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <LevelBadge level={s.level} />
                  <span className="text-xs font-bold text-muted sm:hidden">
                    {s.mission.length} nhiệm vụ{score !== undefined && ` · tốt nhất ${score}`}
                  </span>
                </div>
              </div>
              <ul className="space-y-1 text-sm font-semibold text-ink-soft max-sm:hidden">
                {s.mission.map((m) => (
                  <li key={m} className="flex gap-2">
                    <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", tint.solid)} />
                    {m}
                  </li>
                ))}
              </ul>
              <ArrowRight className="h-5 w-5 shrink-0 text-ink-soft sm:hidden" aria-hidden />
              <span className="mt-auto flex items-center justify-between pt-2 max-sm:hidden">
                <span className={cn("inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-line px-3 text-sm font-extrabold shadow-brut-sm", tint.solid)}>
                  <MessageCircle className="h-4 w-4" /> Nhắn với Miu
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
