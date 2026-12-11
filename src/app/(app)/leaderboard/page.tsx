import type { Metadata } from "next";
import { Trophy } from "lucide-react";
import { createClient, getUser } from "@/lib/supabase/server";
import { rankForLevel } from "@/lib/level";
import { parseMascotConfig } from "@/components/mascot/mascot-data";
import { Mascot } from "@/components/mascot/mascot";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Bảng xếp hạng" };

const PODIUM = [
  { place: 2, height: "h-24", color: "bg-surface-2", medal: "🥈" },
  { place: 1, height: "h-32", color: "bg-gold", medal: "🥇" },
  { place: 3, height: "h-16", color: "bg-pink-soft", medal: "🥉" },
];

export default async function LeaderboardPage() {
  const [user, supabase] = await Promise.all([getUser(), createClient()]);
  const { data } = await supabase.rpc("weekly_leaderboard", { p_limit: 50 });
  const rows = (data ?? []).map((r, i) => ({ ...r, place: i + 1, mascot: parseMascotConfig(r.mascot_config) }));
  const me = rows.find((r) => r.user_id === user!.id);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="text-center">
        <h1 className="flex items-center justify-center gap-2 font-display text-3xl font-extrabold sm:text-4xl">
          <Trophy className="h-8 w-8 text-gold" /> Bảng xếp hạng tuần
        </h1>
        <p className="mt-1 text-ink-soft">Tổng XP kiếm được trong 7 ngày gần nhất.</p>
      </header>

      {rows.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-5xl">🏁</p>
          <p className="mt-3 font-display text-xl font-extrabold">Tuần này chưa ai ghi điểm</p>
          <p className="text-ink-soft">Học một bài để trở thành người đầu tiên lên bảng!</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 items-end gap-3">
            {PODIUM.map((p) => {
              const r = rows[p.place - 1];
              return (
                <div key={p.place} className="flex flex-col items-center gap-2">
                  {r ? (
                    <>
                      <Mascot config={r.mascot} size={p.place === 1 ? 110 : 84} mood={p.place === 1 ? "happy" : "idle"} track={false} />
                      <p className="max-w-full truncate text-center font-display font-extrabold">{r.display_name ?? "Ẩn danh"}</p>
                      <p className="tabular text-sm font-bold text-ink-soft">{r.weekly_xp} XP</p>
                    </>
                  ) : (
                    <div className="h-24" />
                  )}
                  <div
                    className={cn(
                      "grid w-full place-items-center rounded-t-2xl border-2 border-b-0 border-line text-3xl",
                      p.height,
                      p.color,
                    )}
                  >
                    {p.medal}
                  </div>
                </div>
              );
            })}
          </div>

          <ol className="card divide-y-2 divide-line/10 overflow-hidden p-0">
            {rows.map((r) => {
              const rank = rankForLevel(r.level);
              const mine = r.user_id === user!.id;
              return (
                <li key={r.user_id} className={cn("flex items-center gap-3 px-4 py-3", mine && "bg-pink-faint")}>
                  <span
                    className={cn(
                      "tabular grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-line font-display font-extrabold",
                      r.place <= 3 ? "bg-gold text-obsidian" : "bg-surface",
                    )}
                  >
                    {r.place}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-extrabold">
                      {r.display_name ?? "Ẩn danh"} {mine && <span className="chip ml-1 bg-pink py-0 text-xs text-white">Bạn</span>}
                    </p>
                    <p className="text-xs font-semibold text-muted">
                      {rank.emoji} {rank.name} · Cấp {r.level}
                    </p>
                  </div>
                  <span className="tabular font-display text-lg font-extrabold">{r.weekly_xp}</span>
                  <span className="text-xs font-bold text-muted">XP</span>
                </li>
              );
            })}
          </ol>
          {!me && <p className="text-center text-sm font-semibold text-ink-soft">Bạn chưa có XP tuần này. Học ngay để lên bảng nhé!</p>}
        </>
      )}
    </div>
  );
}
