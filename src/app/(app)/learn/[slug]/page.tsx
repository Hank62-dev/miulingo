import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Target } from "lucide-react";
import { ArtIcon } from "@/shared/ui/art-icon";
import { ModeIcon } from "@/shared/ui/icons";
import { getDeck, getWeakDeck, WEAK_MIN, WEAK_SLUG } from "@/features/vocab/lib/decks";
import { createClient, getUser } from "@/shared/supabase/server";
import { GAME_MODES, POS_VI } from "@/features/vocab/lib/vocab";
import { LevelBadge } from "@/shared/ui/badge";
import { SpeakButton } from "@/shared/components/speak-button";
import { cn } from "@/shared/lib/utils";

export async function generateMetadata({ params }: PageProps<"/learn/[slug]">): Promise<Metadata> {
  const slug = (await params).slug;
  const deck = slug === WEAK_SLUG ? { title: "Từ yếu" } : await getDeck(slug);
  return { title: deck?.title ?? "Bộ từ vựng" };
}

// Each word says where it stands, in words as well as colour.
const STATUS = {
  new: { label: "Mới", cls: "bg-surface-2 text-ink-soft" },
  learning: { label: "Đang học", cls: "bg-gold-soft" },
  mastered: { label: "Đã thuộc", cls: "bg-success-soft" },
  weak: { label: "Hay quên", cls: "bg-danger-soft" },
} as const;

function wordStatus(p: { status: string; lapses: number } | undefined): keyof typeof STATUS {
  if (!p) return "new";
  if (p.lapses >= 2 && p.status !== "mastered") return "weak";
  return p.status === "mastered" ? "mastered" : "learning";
}

export default async function DeckPage({ params }: PageProps<"/learn/[slug]">) {
  const { slug } = await params;
  const [user, supabase] = await Promise.all([getUser(), createClient()]);
  const weak = slug === WEAK_SLUG;
  const deck = weak ? await getWeakDeck(user!.id) : await getDeck(slug);
  if (!deck) notFound();
  const playable = !weak || deck.words.length >= WEAK_MIN;
  const { data: progress } = await supabase
    .from("user_vocab_progress")
    .select("vocab_id, status, lapses")
    .eq("user_id", user!.id)
    .in("vocab_id", deck.words.map((w) => w.id));
  const status = new Map((progress ?? []).map((p) => [p.vocab_id, p]));

  return (
    <div className="space-y-8">
      <Link href="/learn" className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Tất cả bộ từ
      </Link>

      <header className="flex flex-wrap items-center gap-4">
        <span className="grid h-16 w-16 place-items-center rounded-2xl border-2 border-line bg-pink-soft text-pink shadow-brut-sm" aria-hidden>
          {weak ? <Target className="h-8 w-8" /> : <ArtIcon emoji={deck.emoji || "📚"} className="h-12 w-12 text-3xl" />}
        </span>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl font-extrabold">{deck.title}</h1>
            <LevelBadge level={deck.level} />
          </div>
          <p className="mt-1 text-ink-soft">
            {deck.words.length} từ · {deck.description}
          </p>
        </div>
      </header>

      <section aria-labelledby="modes">
        <h2 id="modes" className="mb-3 font-display text-xl font-extrabold">
          Chọn cách học
        </h2>
        {!playable ? (
          <p className="rounded-2xl bg-surface-2 p-5 font-semibold text-ink-soft">
            {deck.words.length === 0
              ? "Chưa có từ nào yếu. Chơi các game ở bộ từ khác, từ nào bạn trả lời sai sẽ được gom về đây để luyện lại."
              : `Mới có ${deck.words.length} từ yếu. Cần ít nhất ${WEAK_MIN} từ để chơi, cứ học tiếp các bộ khác nhé.`}
          </p>
        ) : (
        <>
        <Link
          href={`/learn/${deck.slug}/mix`}
          className="card group mb-3 flex flex-col gap-4 bg-pink-faint p-4 transition-transform sm:mb-4 sm:flex-row sm:items-center sm:p-5 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brut-lg"
        >
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-2 border-line bg-pink text-white shadow-brut-sm" aria-hidden>
            <ModeIcon id="mix" className="h-7 w-7" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="flex flex-wrap items-center gap-2 font-display text-lg font-extrabold leading-tight sm:text-xl">
              Kết hợp cả 5 game <span className="chip bg-pink text-xs text-white">Gợi ý</span>
            </h3>
            <p className="mt-1 text-sm text-ink-soft">Mỗi câu một game ngẫu nhiên. Một từ được nhìn, nghe, ghép, xếp chữ và gõ lại, nên nhớ lâu hơn.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex -space-x-1.5" aria-hidden>
              {GAME_MODES.filter((m) => m.id !== "mix").map((m, i) => (
                <span
                  key={m.id}
                  className={cn("grid h-8 w-8 place-items-center rounded-xl border-2 border-line transition-transform group-hover:-translate-y-1", m.color)}
                  style={{ transitionDelay: `${i * 40}ms` }}
                >
                  <ModeIcon id={m.id} className="h-4 w-4" />
                </span>
              ))}
            </span>
            <span className="inline-flex items-center gap-1 font-display text-sm font-bold text-pink">
              Chơi ngay <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </Link>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {GAME_MODES.filter((m) => m.id !== "mix").map((m) => (
            <Link
              key={m.id}
              href={`/learn/${deck.slug}/${m.id}`}
              className="card group flex flex-col p-4 transition-transform sm:p-5 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brut-lg"
            >
              <span className={cn("grid h-12 w-12 place-items-center rounded-2xl border-2 border-line", m.color)} aria-hidden>
                <ModeIcon id={m.id} className="h-6 w-6" />
              </span>
              <h3 className="mt-3 font-display text-base font-extrabold leading-tight sm:mt-4 sm:text-lg">{m.title}</h3>
              <p className="mt-1 line-clamp-3 flex-1 text-xs text-ink-soft sm:text-sm">{m.desc}</p>
              <span className="mt-4 inline-flex items-center gap-1 font-display text-sm font-bold text-pink">
                Chơi ngay <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
        </>
        )}
      </section>

      <section aria-labelledby="words">
        <h2 id="words" className="mb-3 font-display text-xl font-extrabold">
          Danh sách từ
        </h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {deck.words.map((w) => {
            const s = STATUS[wordStatus(status.get(w.id))];
            const lapses = "lapses" in w ? (w.lapses as number) : 0;
            return (
              <li key={w.id} className="card-flat flex items-center gap-4 p-3 pr-4">
                {w.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={w.image_url} alt="" className="h-14 w-14 shrink-0 rounded-xl bg-pink-faint p-1.5" loading="lazy" />
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-pink-faint font-display text-2xl font-extrabold text-pink" aria-hidden>
                    {w.word.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-display text-lg font-extrabold">{w.word}</span>
                    <span className="text-sm text-muted">{w.phonetic}</span>
                    {w.part_of_speech && <span className="text-xs font-semibold italic text-ink-soft">{POS_VI[w.part_of_speech] ?? w.part_of_speech}</span>}
                  </div>
                  <p className="truncate text-sm font-semibold text-ink-soft">{w.meaning_vi}</p>
                </div>
                {weak ? (
                  <span className="chip bg-danger-soft">Sai {lapses} lần</span>
                ) : (
                  <span className={cn("chip shrink-0", s.cls)}>{s.label}</span>
                )}
                <SpeakButton text={w.word} audioUrl={w.audio_url} size="sm" />
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
