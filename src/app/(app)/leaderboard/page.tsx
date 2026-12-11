import type { Metadata } from "next";
import { Crown, Flag, Medal, Target, Trophy, Users } from "lucide-react";
import { RankIcon } from "@/components/ui/icons";
import { createClient, getUser } from "@/lib/supabase/server";
import { rankForLevel } from "@/lib/level";
import { parseMascotConfig } from "@/components/mascot/mascot-data";
import { Mascot } from "@/components/mascot/mascot";
import { cn } from "@/lib/utils";
import { HeroPill, PageHero } from "@/components/ui/page-hero";

export const metadata: Metadata = { title: "Bảng xếp hạng" };

const PODIUM = [
  { place: 2, height: "h-24", color: "bg-[#dfe6f5] dark:bg-[#2c3346]", medal: "silver" },
  { place: 1, height: "h-32", color: "bg-[#ffd36b] dark:bg-[#5a4518]", medal: "gold" },
  { place: 3, height: "h-16", color: "bg-[#ffd0b0] dark:bg-[#4a2f22]", medal: "bronze" },
];

export default async function LeaderboardPage() {
  const [user, supabase] = await Promise.all([getUser(), createClient()]);
  const { data } = await supabase.rpc("weekly_leaderboard", { p_limit: 50 });
  const rows = (data ?? []).map((r, i) => ({ ...r, place: i + 1, mascot: parseMascotConfig(r.mascot_config) }));
  const me = rows.find((r) => r.user_id === user!.id);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <PageHero
        tint="peach"
        eyebrow={
          <>
            <Trophy className="h-4 w-4" /> Tuần này
          </>
        }
        title={
          <>
            Bảng <span className="text-[#ff9f2e]">xếp hạng</span> tuần
          </>
        }
        subtitle="Tổng XP kiếm được trong 7 ngày gần nhất. Học đều mỗi ngày để leo lên bục vinh quang!"
        art={
          <div className="relative hidden h-36 w-36 shrink-0 place-items-center sm:grid" aria-hidden>
            <span className="absolute inset-0 rounded-full border-2 border-line bg-[#ffd98a] shadow-brut" />
            <Trophy className="relative h-16 w-16 fill-[#ffe9a8] text-[#b8860b]" strokeWidth={2} />
          </div>
        }
      >
        {me ? (
          <HeroPill>
            <Target className="h-4 w-4 text-pink" /> Hạng #{me.place} · {me.weekly_xp} XP
          </HeroPill>
        ) : (
          <HeroPill>
            <Target className="h-4 w-4 text-pink" /> Chưa có hạng tuần này
          </HeroPill>
        )}
        <HeroPill>
          <Users className="h-4 w-4 text-[#ff9f2e]" /> {rows.length} người chơi
        </HeroPill>
      </PageHero>

      {rows.length === 0 ? (
        <div className="card p-10 text-center">
          <Flag className="mx-auto h-12 w-12 text-pink" />
          <p className="mt-3 font-display text-xl font-extrabold">Tuần này chưa ai ghi điểm</p>
          <p className="text-ink-soft">Học một bài để trở thành người đầu tiên lên bảng!</p>
        </div>
      ) : (
        <>
          <div className="card bg-dots grid grid-cols-3 items-end gap-3 px-4 pb-0 pt-6 sm:px-8">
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
                      "grid w-full place-items-start justify-center rounded-t-2xl border-2 border-b-0 border-line pt-3",
                      p.height,
                      p.color,
                    )}
                  >
                    <span className="grid h-11 w-11 place-items-center rounded-full border-2 border-line bg-surface">
                      {p.place === 1 ? <Crown className="h-6 w-6 fill-[#ffd36b] text-[#b8860b]" /> : <Medal className="h-6 w-6 text-ink-soft" />}
                    </span>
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
                <li key={r.user_id} className={cn("flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2", mine && "bg-pink-faint hover:bg-pink-faint")}>
                  <span
                    className={cn(
                      "tabular grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-line font-display font-extrabold",
                      r.place === 1 ? "bg-[#ffd36b] text-obsidian" : r.place === 2 ? "bg-[#dfe6f5] text-obsidian" : r.place === 3 ? "bg-[#ffd0b0] text-obsidian" : "bg-surface",
                    )}
                  >
                    {r.place}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-extrabold">
                      {r.display_name ?? "Ẩn danh"} {mine && <span className="chip ml-1 bg-pink py-0 text-xs text-white">Bạn</span>}
                    </p>
                    <p className="text-xs font-semibold text-muted">
                      <RankIcon id={rank.name} className="inline h-3.5 w-3.5 align-[-2px]" /> {rank.name} · Cấp {r.level}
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
