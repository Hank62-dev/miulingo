import { Fragment } from "react";
import { Lightbulb } from "lucide-react";
import { cn } from "@/shared/lib/utils";

/**
 * Renders the small Markdown subset lessons use: ## / ### headings, - bullets, 1. steps,
 * > tips, | tables |, **bold**, *italic*, ~~wrong~~ and `code`. Builds React elements only, never raw HTML.
 */
type Block =
  | { t: "h2" | "h3" | "p" | "tip"; text: string }
  | { t: "ul" | "ol"; items: string[] }
  | { t: "table"; rows: string[][] };

export function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r/g, "").split("\n");
  const out: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) out.push({ t: "p", text: para.join(" ") });
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      flush();
      continue;
    }
    let m: RegExpMatchArray | null;
    if ((m = line.match(/^(#{2,3})\s+(.*)$/))) {
      flush();
      out.push({ t: m[1].length === 2 ? "h2" : "h3", text: m[2] });
    } else if (/^#\s+/.test(line)) {
      flush();
      out.push({ t: "h2", text: line.replace(/^#\s+/, "") });
    } else if ((m = line.match(/^>\s?(.*)$/))) {
      flush();
      const prev = out.at(-1);
      if (prev?.t === "tip") prev.text += " " + m[1];
      else out.push({ t: "tip", text: m[1] });
    } else if ((m = line.match(/^[-*]\s+(.*)$/))) {
      flush();
      const prev = out.at(-1);
      if (prev?.t === "ul") prev.items.push(m[1]);
      else out.push({ t: "ul", items: [m[1]] });
    } else if ((m = line.match(/^\d+[.)]\s+(.*)$/))) {
      flush();
      const prev = out.at(-1);
      if (prev?.t === "ol") prev.items.push(m[1]);
      else out.push({ t: "ol", items: [m[1]] });
    } else if (line.startsWith("|")) {
      flush();
      const cells = line.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
      const prev = out.at(-1);
      if (prev?.t === "table") prev.rows.push(cells);
      else out.push({ t: "table", rows: [cells] });
    } else {
      para.push(line);
    }
  }
  flush();
  return out;
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|~~[^~]+~~|\*[^*\s][^*]*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (/^\*\*[^*]+\*\*$/.test(p)) return <strong key={i} className="font-extrabold text-ink">{p.slice(2, -2)}</strong>;
        if (/^~~[^~]+~~$/.test(p))
          return (
            <s key={i} className="text-[#e5484d] decoration-2" aria-label={`sai: ${p.slice(2, -2)}`}>
              {p.slice(2, -2)}
            </s>
          );
        if (/^\*[^*]+\*$/.test(p)) return <em key={i}>{p.slice(1, -1)}</em>;
        if (/^`[^`]+`$/.test(p)) return <code key={i} className="rounded-md bg-pink-faint px-1.5 py-0.5 text-[0.92em] font-bold text-pink dark:bg-white/10">{p.slice(1, -1)}</code>;
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

export function LessonMarkdown({ source, className }: { source: string; className?: string }) {
  const blocks = parseBlocks(source);
  return (
    <div className={cn("space-y-4 text-[16.5px] font-medium leading-relaxed text-ink-soft", className)}>
      {blocks.map((b, i) => {
        switch (b.t) {
          case "h2":
            return (
              <h2 key={i} className="pt-4 font-display text-2xl font-extrabold tracking-tight text-ink first:pt-0">
                <Inline text={b.text} />
              </h2>
            );
          case "h3":
            return (
              <h3 key={i} className="pt-2 font-display text-lg font-extrabold text-ink">
                <Inline text={b.text} />
              </h3>
            );
          case "p":
            return (
              <p key={i}>
                <Inline text={b.text} />
              </p>
            );
          case "tip":
            return (
              <p key={i} className="flex gap-2.5 border-l-4 border-pink py-1 pl-3 font-semibold text-ink">
                <Lightbulb className="mt-1 h-4 w-4 shrink-0 text-pink" />
                <span>
                  <Inline text={b.text} />
                </span>
              </p>
            );
          case "ul":
            return (
              <ul key={i} className="space-y-1.5 pl-1">
                {b.items.map((it, j) => (
                  <li key={j} className="flex gap-2.5">
                    <span className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-pink" />
                    <span>
                      <Inline text={it} />
                    </span>
                  </li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="space-y-1.5">
                {b.items.map((it, j) => (
                  <li key={j} className="flex gap-2.5">
                    <span className="w-5 shrink-0 text-right font-display font-extrabold text-pink tabular">{j + 1}.</span>
                    <span>
                      <Inline text={it} />
                    </span>
                  </li>
                ))}
              </ol>
            );
          case "table":
            return (
              <div key={i} className="-mx-4 overflow-x-auto px-4">
                <table className="w-full min-w-max border-collapse text-[15px]">
                  <thead>
                    <tr>
                      {b.rows[0].map((c, j) => (
                        <th key={j} className="border-b-2 border-line px-3 py-2 text-left font-display font-extrabold text-ink">
                          <Inline text={c} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.slice(1).map((r, k) => (
                      <tr key={k} className="border-b border-line/10">
                        {r.map((c, j) => (
                          <td key={j} className="px-3 py-2 align-top">
                            <Inline text={c} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </div>
  );
}
