import { z } from "zod";
import type { TurnFeedback } from "./scenarios";

// One scenario is one long conversation with Miu: text, voice messages and calls in the same thread.

const Feedback = z.object({
  score: z.number().min(0).max(100),
  corrections: z.array(z.object({ wrong: z.string().max(300), right: z.string().max(300), explain_vi: z.string().max(600) })).max(5),
  better: z.string().max(800),
  tip_vi: z.string().max(800),
});

/** Shape of a voice message: its length and the height of each bar. The recording itself is never stored. */
const Voice = z.object({ secs: z.number().min(0).max(600), bars: z.array(z.number().min(0).max(1)).max(48) });

const Line = z.object({
  role: z.enum(["ai", "user"]),
  en: z.string().max(800),
  vi: z.string().max(800).optional(),
  feedback: Feedback.optional(),
});

const Item = z.discriminatedUnion("kind", [
  Line.extend({ kind: z.literal("msg"), id: z.string().max(40), at: z.number(), voice: Voice.optional() }),
  z.object({
    kind: z.literal("call"),
    id: z.string().max(40),
    at: z.number(),
    secs: z.number().min(0).max(7200),
    turns: z.array(Line).max(120),
    score: z.number().min(0).max(100).nullable(),
  }),
  /** Where a chat was summed up; only the lines after it count towards the next summary. */
  z.object({ kind: z.literal("done"), id: z.string().max(40), at: z.number(), score: z.number().min(0).max(100) }),
]);

export type CallLine = z.infer<typeof Line>;
export type VoiceShape = z.infer<typeof Voice>;
/** `checking` (marks on the way) lives only on screen and is never stored. */
export type MsgItem = Extract<z.infer<typeof Item>, { kind: "msg" }> & { checking?: boolean };
export type CallItem = Extract<z.infer<typeof Item>, { kind: "call" }> & { checking?: boolean };
export type DoneItem = Extract<z.infer<typeof Item>, { kind: "done" }>;
export type ThreadItem = MsgItem | CallItem | DoneItem;
export type Thread = { items: ThreadItem[]; missionDone: number[] };

/** The oldest items drop off past this many. */
export const MAX_ITEMS = 150;

export const ThreadInput = z.object({
  scenarioId: z.string().min(1).max(40),
  items: z.array(Item).max(MAX_ITEMS),
  missionDone: z.array(z.number().int().min(0).max(20)).max(20),
});

/** Stored items, leaving out any that no longer fit the shape. */
export function readItems(raw: unknown): ThreadItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((x) => {
    const r = Item.safeParse(x);
    return r.success ? [r.data] : [];
  });
}

const cut = (f: TurnFeedback): TurnFeedback => ({
  score: f.score,
  corrections: f.corrections.slice(0, 5).map((c) => ({ wrong: c.wrong.slice(0, 300), right: c.right.slice(0, 300), explain_vi: (c.explain_vi ?? "").slice(0, 600) })),
  better: (f.better ?? "").slice(0, 800),
  tip_vi: (f.tip_vi ?? "").slice(0, 800),
});
const cutLine = <T extends CallLine>(l: T): T => ({
  ...l,
  en: l.en.slice(0, 800),
  ...(l.vi ? { vi: l.vi.slice(0, 800) } : {}),
  ...(l.feedback ? { feedback: cut(l.feedback) } : {}),
});

/** What goes to the server: the newest items, within the stored limits. */
export function forSaving(items: ThreadItem[]): ThreadItem[] {
  return items.slice(-MAX_ITEMS).map((i) => {
    if (i.kind === "done") return i;
    const { checking: _, ...rest } = i;
    void _;
    if (rest.kind === "call") return { ...rest, turns: rest.turns.slice(-120).map(cutLine) };
    return cutLine(rest);
  });
}

/** Every line said so far, calls included, oldest first. */
export function linesOf(items: ThreadItem[]): CallLine[] {
  return items.flatMap((i): CallLine[] => (i.kind === "msg" ? [i] : i.kind === "call" ? i.turns : [])).filter((l) => l.en.trim());
}

/** The chat lines since the last summary. Calls are marked on their own, so they are left out. */
export function openLines(items: ThreadItem[]): MsgItem[] {
  return items.slice(items.findLastIndex((i) => i.kind === "done") + 1).filter((i): i is MsgItem => i.kind === "msg");
}

/** Average score of the marked lines, or null if none is marked. */
export function averageScore(lines: { role: "ai" | "user"; feedback?: TurnFeedback }[]): number | null {
  const marked = lines.flatMap((l) => (l.role === "user" && l.feedback ? [l.feedback.score] : []));
  return marked.length ? Math.round(marked.reduce((a, b) => a + b, 0) / marked.length) : null;
}

export const clock = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, "0")}`;
