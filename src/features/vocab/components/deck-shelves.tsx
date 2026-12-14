"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { DeckIcon } from "@/shared/ui/icons";
import { LevelBadge } from "@/shared/ui/badge";
import { ProgressBar } from "@/shared/ui/progress-bar";
import { tintAt } from "@/shared/lib/tints";
import { cn } from "@/shared/lib/utils";

export type ShelfDeck = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  emoji: string | null;
  level: string;
  topic: string;
  /** Position in the overall list, so each deck keeps its colour whatever the filter. */
  index: number;
  wordCount: number;
  learned: number;
  pics: { id: string; url: string }[];
};

const ALL = "";

/**
 * The deck library: a topic filter strip on top, then either one swipeable shelf per topic
 * ("Tất cả") or a full grid of the chosen topic. The choice is kept in ?chu-de= so it survives a reload.
 */
export function DeckShelves({ decks, topics, initialTopic }: { decks: ShelfDeck[]; topics: string[]; initialTopic: string }) {
  const [topic, setTopic] = useState(topics.includes(initialTopic) ? initialTopic : ALL);

  const choose = (t: string) => {
    setTopic(t);
    const url = new URL(window.location.href);
    if (t) url.searchParams.set("chu-de", t);
    else url.searchParams.delete("chu-de");
    window.history.replaceState(window.history.state, "", url);
  };

  const options = [{ value: ALL, label: "Tất cả", count: decks.length }, ...topics.map((t) => ({ value: t, label: t, count: decks.filter((d) => d.topic === t).length }))];
  const shown = topic ? [topic] : topics;

  return (
    <div className="space-y-8">
      <div
        role="radiogroup"
        aria-label="Lọc theo chủ đề"
        className="sticky top-[66px] z-20 -mx-4 flex gap-2 overflow-x-auto bg-bg/85 px-4 py-2.5 backdrop-blur-md [scrollbar-width:none] lg:-mx-8 lg:px-8 [mask-image:linear-gradient(to_right,transparent,#000_1rem,#000_calc(100%-1rem),transparent)] [&::-webkit-scrollbar]:hidden"
      >
        {options.map((o) => {
          const active = topic === o.value;
          return (
            <button
              key={o.label}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => choose(o.value)}
              className={cn(
                "relative inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border-2 px-4 font-display text-sm font-extrabold transition-colors active:scale-95",
                active ? "border-line text-white" : "border-line/15 bg-surface text-ink-soft hover:border-line/40 hover:text-ink",
              )}
            >
              {active && <motion.span layoutId="topic-pill" className="absolute inset-0 rounded-full bg-pink" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              <span className="relative">{o.label}</span>
              <span className={cn("relative tabular text-xs", active ? "text-white/80" : "text-muted")}>{o.count}</span>
            </button>
          );
        })}
      </div>

      {shown.map((t) => {
        const list = decks.filter((d) => d.topic === t);
        const single = Boolean(topic);
        return (
          <section key={t}>
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-xl font-extrabold tracking-tight">{t}</h2>
              <span className="text-sm font-bold text-muted">{list.length} bộ</span>
            </div>
            <div
              className={cn(
                "mt-3 gap-3",
                single
                  ? "grid sm:grid-cols-2 lg:grid-cols-3"
                  : "-mx-4 flex snap-x overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden",
              )}
            >
              {list.map((deck) => (
                <DeckCard key={deck.id} deck={deck} className={single ? "w-full" : "w-[72%] shrink-0 snap-start sm:w-auto"} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function DeckCard({ deck, className }: { deck: ShelfDeck; className?: string }) {
  const tint = tintAt(deck.index);
  return (
    <Link href={`/learn/${deck.slug}`} className={cn("key-3d group flex flex-col overflow-hidden rounded-[1.4rem]", tint.card, className)}>
      <div className={cn("relative flex h-28 items-center justify-center gap-1 overflow-hidden border-b-2 border-line", tint.art)}>
        {deck.pics.length ? (
          deck.pics.map((p, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={p.id}
              src={p.url}
              alt=""
              className="h-14 w-14 drop-shadow-[2px_3px_0_rgba(0,0,0,0.15)] transition-transform duration-300 group-hover:-translate-y-1"
              style={{ rotate: `${(i - 1.5) * 8}deg` }}
            />
          ))
        ) : (
          <span className="text-5xl transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-6" aria-hidden>
            {deck.emoji || "📚"}
          </span>
        )}
        {deck.pics.length > 0 && (
          <span className="absolute left-3 top-3 grid h-9 w-9 place-items-center rounded-full border-2 border-line bg-surface text-pink" aria-hidden>
            <DeckIcon id={deck.slug} />
          </span>
        )}
        {deck.wordCount > 0 && deck.learned === deck.wordCount && <span className="chip absolute right-3 top-3 bg-success text-xs text-white">Xong</span>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-[17px] font-extrabold leading-tight">{deck.title}</h3>
          <LevelBadge level={deck.level} />
        </div>
        {deck.description && <p className="mt-1 line-clamp-2 flex-1 text-sm text-ink-soft">{deck.description}</p>}
        <div className="mt-3">
          <div className="mb-1 text-xs font-bold text-ink-soft">
            {deck.learned}/{deck.wordCount} từ đã học
          </div>
          <ProgressBar value={deck.wordCount ? deck.learned / deck.wordCount : 0} className="h-2.5" label={`Tiến độ ${deck.title}`} />
        </div>
      </div>
    </Link>
  );
}
