import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mic, Sparkles } from "lucide-react";
import { createClient, getUser } from "@/lib/supabase/server";
import { hasGemini } from "@/lib/gemini";
import { SCENARIOS } from "@/lib/scenarios";
import { LevelBadge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Luyện nói AI" };

export default async function SpeakPage() {
  const [user, supabase] = await Promise.all([getUser(), createClient()]);
  const { data: sessions } = await supabase
    .from("ai_sessions")
    .select("scenario_id, overall_score, created_at")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(200);

  const best = new Map<string, number>();
  for (const s of sessions ?? []) best.set(s.scenario_id, Math.max(best.get(s.scenario_id) ?? 0, s.overall_score ?? 0));

  return (
    <div className="space-y-8">
      <header className="card relative overflow-hidden bg-pink p-6 text-white sm:p-8">
        <div className="relative max-w-xl">
          <p className="chip mb-3 w-fit bg-white text-pink">
            <Sparkles className="h-3.5 w-3.5" /> Gemini AI
          </p>
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Luyện nói cùng Miu</h1>
          <p className="mt-2 font-semibold text-white/90">
            Chọn một tình huống, bấm micro và nói tiếng Anh. Miu sẽ đóng vai, trả lời bằng giọng nói và chấm ngữ pháp, gợi ý cách nói tự nhiên
            hơn sau mỗi câu.
          </p>
          {!hasGemini() && (
            <p className="mt-4 rounded-xl border-2 border-line bg-white px-3 py-2 text-sm font-bold text-ink">
              Chưa cấu hình GEMINI_API_KEY trên máy chủ, nên AI chưa trả lời được.
            </p>
          )}
        </div>
        <Mic className="absolute -bottom-6 -right-4 h-44 w-44 rotate-12 text-white/15" aria-hidden />
      </header>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {SCENARIOS.map((s) => {
          const score = best.get(s.id);
          return (
            <Link key={s.id} href={`/speak/${s.id}`} className="card group flex flex-col gap-3 p-5 transition-transform hover:-translate-y-1">
              <div className="flex items-start justify-between">
                <span className="grid h-16 w-16 place-items-center rounded-2xl border-2 border-line bg-pink-faint text-4xl transition-transform group-hover:-rotate-6 group-hover:scale-105">
                  {s.emoji}
                </span>
                {score !== undefined && <span className="chip bg-success-soft text-xs">Tốt nhất {score}</span>}
              </div>
              <div>
                <h2 className="font-display text-lg font-extrabold">{s.title}</h2>
                <LevelBadge level={s.level} className="mt-1" />
              </div>
              <ul className="space-y-0.5 text-sm text-ink-soft">
                {s.mission.map((m) => (
                  <li key={m}>• {m}</li>
                ))}
              </ul>
              <span className="mt-auto flex items-center gap-1 pt-2 text-sm font-extrabold text-pink">
                Bắt đầu <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
