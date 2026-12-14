import "server-only";
import { z } from "zod";
import { generateJson } from "@/shared/ai/gemini";

const LEVEL = { type: "string", enum: ["Beginner", "Intermediate", "Advanced"] };

const WORD_SCHEMA = {
  type: "object",
  properties: {
    word: { type: "string" },
    phonetic: { type: "string", description: "IPA in slashes, e.g. /ˈæp.əl/" },
    part_of_speech: { type: "string", enum: ["noun", "verb", "adjective", "adverb", "phrase", "preposition", "pronoun", "conjunction", "interjection"] },
    meaning_vi: { type: "string" },
    example_en: { type: "string" },
    example_vi: { type: "string" },
  },
  required: ["word", "phonetic", "part_of_speech", "meaning_vi", "example_en", "example_vi"],
};

export const AiWord = z.object({
  word: z.string().trim().min(1).max(80),
  phonetic: z.string().trim().max(80).default(""),
  part_of_speech: z.string().trim().max(30).default(""),
  meaning_vi: z.string().trim().min(1).max(200),
  example_en: z.string().trim().max(300).default(""),
  example_vi: z.string().trim().max(300).default(""),
});
export type AiWordT = z.infer<typeof AiWord>;

export const AiGroup = z.object({
  topic: z.string().trim().min(1).max(40),
  title: z.string().trim().min(1).max(80),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]),
  words: z.array(AiWord).max(200),
});
export type AiGroupT = z.infer<typeof AiGroup>;

const GROUPS_SCHEMA = {
  type: "object",
  properties: {
    groups: {
      type: "array",
      items: {
        type: "object",
        properties: {
          topic: { type: "string", description: "Short Vietnamese library name, e.g. 'Du lịch', 'Công việc', 'Đời sống', 'Học thuật'" },
          title: { type: "string", description: "Vietnamese deck title, e.g. 'Ở sân bay'" },
          level: LEVEL,
          words: { type: "array", items: WORD_SCHEMA },
        },
        required: ["topic", "title", "level", "words"],
      },
    },
  },
  required: ["groups"],
};

const VOCAB_RULES = `Rules for every word:
- meaning_vi: short natural Vietnamese meaning used by Vietnamese learners (not a dictionary paragraph).
- phonetic: standard British or American IPA between slashes.
- example_en: one short, natural, everyday sentence (max 14 words) that uses the word; example_vi: its Vietnamese translation.
- Use the base form (lemma). Keep multi-word phrases and phrasal verbs as one entry.
- No duplicates. Skip proper names, numbers and words that are too basic for the stated level.`;

function cleanGroups(raw: unknown): AiGroupT[] {
  const parsed = z.object({ groups: z.array(z.unknown()) }).safeParse(raw);
  if (!parsed.success) return [];
  const out: AiGroupT[] = [];
  for (const g of parsed.data.groups) {
    const r = AiGroup.safeParse(g);
    if (!r.success) continue;
    const seen = new Set<string>();
    const words = r.data.words.filter((w) => {
      const k = w.word.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    if (words.length) out.push({ ...r.data, words });
  }
  return out;
}

export type Material = { text: string } | { inlineData: { mimeType: string; data: string } };

/** Reads learning material (text, PDF or a photo of a word list) and organises its vocabulary into topic decks. */
export async function analyzeMaterial(material: Material, hint?: string) {
  const raw = await generateJson<unknown>({
    system: `You are an English teacher building vocabulary decks for Vietnamese learners.
Extract the useful English vocabulary from the material (a word list, a lesson, an article, a transcript...).
Group the words by topic into decks of 5-30 words. Estimate a CEFR-style level per deck (Beginner ≈ A1-A2, Intermediate ≈ B1-B2, Advanced ≈ C1+).
If the material already gives meanings or examples, keep them (translated to Vietnamese when needed). Fill anything missing yourself.
${VOCAB_RULES}`,
    contents: [
      {
        role: "user",
        parts: [
          "text" in material ? { text: `MATERIAL:\n${material.text.slice(0, 120_000)}` } : { inlineData: material.inlineData },
          { text: hint ? `Admin note: ${hint}` : "Extract and organise the vocabulary." },
        ],
      },
    ],
    schema: GROUPS_SCHEMA,
    temperature: 0.3,
    timeoutMs: 90_000,
  });
  return cleanGroups(raw);
}

/** Writes a fresh deck for a topic, avoiding words the library already has. */
export async function generateDeck(topic: string, level: string, count: number, avoid: string[]) {
  const raw = await generateJson<unknown>({
    system: `You are an English teacher building vocabulary decks for Vietnamese learners. Return exactly one group.
${VOCAB_RULES}`,
    contents: `Topic: ${topic}\nLevel: ${level}\nNumber of words: ${count}\nAlready in the library (do not repeat): ${avoid.slice(0, 400).join(", ") || "none"}`,
    schema: GROUPS_SCHEMA,
    temperature: 0.7,
    timeoutMs: 60_000,
  });
  return cleanGroups(raw);
}

/** Fills phonetic, part of speech, meaning and examples for words an admin typed in. */
export async function completeWords(words: { word: string; meaning_vi?: string }[]) {
  const r = await generateJson<{ words: unknown[] }>({
    system: `Complete each English word for a Vietnamese learners' deck. Keep the given meaning_vi when present. Same order as the input.
${VOCAB_RULES}`,
    contents: JSON.stringify(words),
    schema: { type: "object", properties: { words: { type: "array", items: WORD_SCHEMA } }, required: ["words"] },
    temperature: 0.3,
    timeoutMs: 60_000,
  });
  return (r.words ?? []).map((w) => AiWord.safeParse(w)).map((p) => (p.success ? p.data : null));
}

export const DialogueLine = z.object({
  speaker: z.string().trim().min(1).max(30),
  en: z.string().trim().min(1).max(400),
  vi: z.string().trim().max(400).default(""),
});

/** A short, natural two-person dialogue with Vietnamese translations, for the Watch & Listen tab. */
export async function generateDialogue(topic: string, level: string, lines: number) {
  const r = await generateJson<{ title: string; description: string; lines: unknown[] }>({
    system: `You write short, natural English dialogues for Vietnamese learners to listen to and shadow.
Two speakers with simple first names. Everyday, realistic language suited to the level (Beginner: short simple sentences; Advanced: idioms and longer turns).
Each line: speaker, en, vi (natural Vietnamese translation). Title and description in Vietnamese.`,
    contents: `Situation: ${topic}\nLevel: ${level}\nLines: ${lines}`,
    schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        description: { type: "string" },
        lines: {
          type: "array",
          items: { type: "object", properties: { speaker: { type: "string" }, en: { type: "string" }, vi: { type: "string" } }, required: ["speaker", "en", "vi"] },
        },
      },
      required: ["title", "description", "lines"],
    },
    temperature: 0.8,
    timeoutMs: 60_000,
  });
  return {
    title: String(r.title ?? topic).slice(0, 120),
    description: String(r.description ?? "").slice(0, 300),
    lines: (r.lines ?? []).map((l) => DialogueLine.safeParse(l)).flatMap((p) => (p.success ? [p.data] : [])),
  };
}

/** A concise lesson in the small Markdown subset the app renders (##, ###, -, 1., **bold**, > note, | tables |). */
export async function generateLesson(topic: string, level: string) {
  const r = await generateJson<{ title: string; summary: string; body: string }>({
    system: `You are an English teacher writing a short lesson in Vietnamese for Vietnamese learners, with English examples.
Write the body in Markdown using only: "## " and "### " headings, "- " bullets, "1. " numbered steps, **bold**, "> " tip lines, and simple pipe tables.
Structure: what it is and when to use it, the form/rule, 4-8 example sentences (English, then Vietnamese in italics is NOT allowed: write "EN — VI" on one bullet), common mistakes, and a 5-question mini practice with answers at the end.
Keep it under 600 words. Title and summary in Vietnamese.`,
    contents: `Topic: ${topic}\nLevel: ${level}`,
    schema: {
      type: "object",
      properties: { title: { type: "string" }, summary: { type: "string" }, body: { type: "string" } },
      required: ["title", "summary", "body"],
    },
    temperature: 0.5,
    timeoutMs: 60_000,
  });
  return { title: String(r.title ?? topic).slice(0, 120), summary: String(r.summary ?? "").slice(0, 300), body: String(r.body ?? "").slice(0, 20_000) };
}
