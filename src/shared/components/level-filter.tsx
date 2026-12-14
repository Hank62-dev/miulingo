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

/**
 * Chips to show one level at a time. Plain links, so the list is filtered on the
 * server and the choice survives a reload or a shared link.
 */
export function LevelFilter({ path, active, counts, total }: { path: string; active: string | null; counts: Record<string, number>; total: number }) {
  const options = [
    { slug: null, label: "Tất cả", count: total, on: active === null },
    ...LEVELS.filter((l) => counts[l.value]).map((l) => ({ slug: l.slug, label: l.label, count: counts[l.value], on: active === l.value })),
  ];
  if (options.length <= 2) return null;
  return (
    <nav aria-label="Lọc theo cấp độ" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] lg:-mx-8 lg:px-8 [&::-webkit-scrollbar]:hidden">
      {options.map((o) => (
        <Link
          key={o.label}
          href={o.slug ? `${path}?cap-do=${o.slug}` : path}
          scroll={false}
          replace
          aria-current={o.on ? "page" : undefined}
          className={cn(
            "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border-2 px-4 font-display text-sm font-extrabold transition-colors active:scale-95",
            o.on ? "border-line bg-pink text-white" : "border-line/15 bg-surface text-ink-soft hover:border-line/40 hover:text-ink",
          )}
        >
          {o.label}
          <span className={cn("tabular text-xs", o.on ? "text-white/80" : "text-muted")}>{o.count}</span>
        </Link>
      ))}
    </nav>
  );
}
