import Link from "next/link";
import { cn } from "@/shared/lib/utils";

/** Levels in teaching order, with the address-bar value and the Vietnamese name. */
export const LEVELS = [
  { value: "Beginner", slug: "co-ban", label: "Cơ bản" },
  { value: "Intermediate", slug: "trung-cap", label: "Trung cấp" },
  { value: "Advanced", slug: "nang-cao", label: "Nâng cao" },
] as const;

/** The level picked in ?cap-do=…, or null for all. */
export function levelFromParam(param: string | string[] | undefined) {
  return LEVELS.find((l) => l.slug === param)?.value ?? null;
}

export type FilterGroup = {
  /** The address-bar key, e.g. "cap-do". */
  param: string;
  /** Read out to screen readers: "Loại bài", "Cấp độ". */
  label: string;
  /** The choice that clears this group: "Tất cả", "Mọi cấp độ". */
  allLabel: string;
  /** The slug picked now, or null. */
  active: string | null;
  options: { slug: string; label: string; count: number }[];
  /** "tabs": a joined switch, for the main split. "chips": separate pills. */
  look?: "tabs" | "chips";
  /**
   * A lower tier, narrowed by the groups above it: only choices that have items show, and
   * changing a group above clears this one.
   */
  tier?: boolean;
};

/**
 * Filters for a list, one row per group. Each group has its own "all" choice. Groups are tiers, top
 * to bottom: a "tier" group only offers what is left after the groups above it (Hội thoại → its
 * levels), and picking above starts it over. Plain links, so the list is filtered on the
 * server and the choice survives a reload or a shared link.
 */
export function FilterBar({ path, groups }: { path: string; groups: FilterGroup[] }) {
  const href = (param: string, slug: string | null) => {
    const q = new URLSearchParams();
    const changed = groups.findIndex((g) => g.param === param);
    groups.forEach((g, i) => {
      // Groups below the one being changed start over if they are tiers of it.
      const v = i === changed ? slug : i > changed && g.tier ? null : g.active;
      if (v) q.set(g.param, v);
    });
    const s = q.toString();
    return s ? `${path}?${s}` : path;
  };

  // A group with a single choice filters nothing. Choices with nothing in them right now stay in
  // place (dimmed) instead of vanishing, so the row doesn't change shape under the finger.
  const rows = groups
    .map((g) => (g.tier ? { ...g, options: g.options.filter((o) => o.count > 0 || o.slug === g.active) } : g))
    // A lower tier always shows what the choice above contains, even a single level, so the
    // learner sees it; a top group with one choice filters nothing and is left out.
    .filter((g) => (g.tier ? g.options.length > 0 : g.options.length > 1 || g.active));
  if (!rows.length) return null;

  return (
    <div className="space-y-2.5">
      {rows.map((g) => {
        const total = g.options.reduce((s, o) => s + o.count, 0);
        const items = [{ slug: null as string | null, label: g.allLabel, count: total }, ...g.options];
        return g.look === "tabs" ? (
          <nav key={g.param} aria-label={g.label} className="flex">
            <div className="inline-flex max-w-full overflow-x-auto rounded-2xl border-2 border-line bg-surface p-1 shadow-brut-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {items.map((o) => {
                const on = g.active === o.slug;
                if (!on && o.count === 0)
                  return (
                    <span key={o.label} aria-disabled="true" className="inline-flex h-9 shrink-0 cursor-default items-center gap-1.5 rounded-xl px-3.5 font-display text-sm font-extrabold text-muted/60 sm:px-4">
                      {o.label}
                      <span className="tabular text-xs">0</span>
                    </span>
                  );
                return (
                  <Link
                    key={o.label}
                    href={href(g.param, o.slug)}
                    scroll={false}
                    replace
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 font-display text-sm font-extrabold transition-colors sm:px-4",
                      on ? "bg-pink text-white" : "text-ink-soft hover:bg-pink-faint hover:text-ink",
                    )}
                  >
                    {o.label}
                    <span className={cn("tabular text-xs", on ? "text-white/80" : "text-muted")}>{o.count}</span>
                  </Link>
                );
              })}
            </div>
          </nav>
        ) : (
          <nav key={g.param} aria-label={g.label} className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] lg:-mx-8 lg:px-8 [&::-webkit-scrollbar]:hidden">
            {items.map((o) => {
              const on = g.active === o.slug;
              if (!on && o.count === 0)
                return (
                  <span key={o.label} aria-disabled="true" className="inline-flex h-9 shrink-0 cursor-default items-center gap-1.5 rounded-full border-2 border-dashed border-line/15 px-3.5 font-display text-sm font-extrabold text-muted/60">
                    {o.label}
                    <span className="tabular text-xs">0</span>
                  </span>
                );
              return (
                <Link
                  key={o.label}
                  href={href(g.param, o.slug)}
                  scroll={false}
                  replace
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border-2 px-3.5 font-display text-sm font-extrabold transition-colors active:scale-95",
                    on ? "border-line bg-ink text-bg" : "border-line/20 bg-surface text-ink-soft hover:border-line/50 hover:text-ink",
                  )}
                >
                  {o.label}
                  <span className={cn("tabular text-xs", on ? "opacity-70" : "text-muted")}>{o.count}</span>
                </Link>
              );
            })}
          </nav>
        );
      })}
    </div>
  );
}

/** The level group, ready for a FilterBar. Counts come from the list after the other filters. */
export function levelGroup(active: string | null, counts: (level: string) => number, look: FilterGroup["look"] = "chips"): FilterGroup {
  return {
    param: "cap-do",
    label: "Lọc theo cấp độ",
    allLabel: "Mọi cấp độ",
    active: LEVELS.find((l) => l.value === active)?.slug ?? null,
    options: LEVELS.map((l) => ({ slug: l.slug, label: l.label, count: counts(l.value) })),
    look,
  };
}

/** Level chips alone, for pages with a single filter. */
export function LevelFilter({ path, active, counts }: { path: string; active: string | null; counts: Record<string, number>; total?: number }) {
  return <FilterBar path={path} groups={[{ ...levelGroup(active, (l) => counts[l] ?? 0, "tabs"), allLabel: "Tất cả" }]} />;
}
