import type { CallLine } from "./thread";

/**
 * What was said on a call, put together from transcripts that arrive in small pieces and not always in
 * order: the learner's words may still be coming in when Miu has already started to answer.
 */
export type CallLog = {
  turns: CallLine[];
  /** Miu's answer is still arriving. */
  answering: boolean;
};

export const emptyLog: CallLog = { turns: [], answering: false };

const extend = (turns: CallLine[], at: number, text: string) => turns.map((t, i) => (i === at ? { ...t, en: t.en + text } : t));

/** Words from the learner. */
export function heard(log: CallLog, text: string): CallLog {
  if (!text) return log;
  const { turns, answering } = log;
  // While Miu answers, late words belong to the line being answered, which sits just above.
  const at = answering ? turns.length - 2 : turns.length - 1;
  if (turns[at]?.role === "user") return { ...log, turns: extend(turns, at, text) };
  const line: CallLine = { role: "user", en: text };
  return { ...log, turns: answering ? [...turns.slice(0, -1), line, ...turns.slice(-1)] : [...turns, line] };
}

/** Words from Miu. */
export function said(log: CallLog, text: string): CallLog {
  if (!text) return log;
  if (log.answering) return { ...log, turns: extend(log.turns, log.turns.length - 1, text) };
  return { answering: true, turns: [...log.turns, { role: "ai", en: text }] };
}

/** Miu has finished, or was talked over. */
export const closed = (log: CallLog): CallLog => (log.answering ? { ...log, answering: false } : log);

/** The finished log: tidy text, no empty lines. */
export const finalTurns = (log: CallLog): CallLine[] =>
  log.turns.map((t) => ({ ...t, en: t.en.replace(/\s+/g, " ").trim() })).filter((t) => t.en);
