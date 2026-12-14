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
  /** The slug picked now, or null. */
  active: string | null;
  options: { slug: string; label: string; count: number }[];
};

/**
 * One strip of filter chips: "Tất cả", then each group's choices, groups split by a thin line.
 * Choices from different groups combine (Hội thoại + Cơ bản); tapping a picked chip clears it.
 * Plain links, so the list is filtered on the server and the choice survives a reload or a shared link.
 */
export function FilterBar({ path, groups, label = "Bộ lọc", total }: { path: string; groups: FilterGroup[]; label?: string; total: number }) {
  const shown = groups.map((g) => ({ ...g, options: g.options.filter((o) => o.count > 0 || o.slug === g.active) })).filter((g) => g.options.length > 1 || g.active);
  if (!shown.length) return null;

  const href = (param: string, slug: string | null) => {
    const q = new URLSearchParams();
    for (const g of groups) {
      const v = g.param === param ? slug : g.active;
      if (v) q.set(g.param, v);
    }
    const s = q.toString();
    return s ? `${path}?${s}` : path;
  };
  const none = groups.every((g) => !g.active);

  return (
    <nav aria-label={label} className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] lg:-mx-8 lg:px-8 [&::-webkit-scrollbar]:hidden">
      <Chip href={path} on={none} label="Tất cả" count={total} />
      {shown.map((g) => (
        <span key={g.param} className="flex shrink-0 items-center gap-2">
          <span className="mx-1 h-6 w-0.5 shrink-0 rounded-full bg-line/15" aria-hidden />
          {g.options.map((o) => {
            const on = g.active === o.slug;
            return <Chip key={o.slug} href={href(g.param, on ? null : o.slug)} on={on} label={o.label} count={o.count} />;
          })}
        </span>
      ))}
    </nav>
  );
}

function Chip({ href, on, label, count }: { href: string; on: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      scroll={false}
      replace
      aria-current={on ? "page" : undefined}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border-2 px-4 font-display text-sm font-extrabold transition-colors active:scale-95",
        on ? "border-line bg-pink text-white" : "border-line/15 bg-surface text-ink-soft hover:border-line/40 hover:text-ink",
      )}
    >
      {label}
      <span className={cn("tabular text-xs", on ? "text-white/80" : "text-muted")}>{count}</span>
    </Link>
  );
}

/** Level chips alone, for pages with a single filter. */
export function LevelFilter({ path, active, counts, total }: { path: string; active: string | null; counts: Record<string, number>; total: number }) {
  return (
    <FilterBar
      path={path}
      label="Lọc theo cấp độ"
      total={total}
      groups={[{ param: "cap-do", active: LEVELS.find((l) => l.value === active)?.slug ?? null, options: LEVELS.map((l) => ({ slug: l.slug, label: l.label, count: counts[l.value] ?? 0 })) }]}
    />
  );
}
