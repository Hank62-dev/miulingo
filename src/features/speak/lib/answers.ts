/** Compares answers loosely: case, spacing and end punctuation don't count. */
export const loose = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Every answer a saved correction accepts. The coach sometimes writes alternatives into it:
 * "listen to music and code (hoặc: listening to music and coding)", "a / the", "X or Y".
 */
export function acceptedAnswers(right: string): string[] {
  const out: string[] = [];
  // "(hoặc: …)", "(or …)", "(hay …)": the part in brackets is another answer.
  const main = right.replace(/\(\s*(?:hoặc|hay|or)\s*:?\s*([^)]*)\)/gi, (_, alt: string) => {
    out.push(...alt.split(/\s*(?:\/|;|\bhoặc\b|\bor\b)\s*/i));
    return " ";
  });
  // "A / B" or "A hoặc B" at the top level.
  out.unshift(...main.split(/\s+\/\s+|\s+hoặc\s+|;/i));
  const seen = new Set<string>();
  return out.map((s) => s.trim()).filter((s) => s && !seen.has(loose(s)) && seen.add(loose(s)));
}
