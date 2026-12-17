import "server-only";
import { z } from "zod";
import { generateJson } from "@/shared/ai/gemini";

/**
 * Admin jobs are long, and the strong models are often swamped: a light model joins in if no answer has come
 * after 6s, then another model every 6s, and the first good answer wins (see hedgedJson).
 */
const RACE = { hedgeAfterMs: 6_000, maxAttempts: 5 } as const;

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
    // Bigger job: stronger models first.
    tier: "smart",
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
    ...RACE,
  });
  return cleanGroups(raw);
}

/** Writes a fresh deck for a topic, avoiding words the library already has. */
export async function generateDeck(topic: string, level: string, count: number, avoid: string[]) {
  const raw = await generateJson<unknown>({
    // Bigger job: stronger models first.
    tier: "smart",
    system: `You are an English teacher building vocabulary decks for Vietnamese learners. Return exactly one group.
${VOCAB_RULES}`,
    contents: `Topic: ${topic}\nLevel: ${level}\nNumber of words: ${count}\nAlready in the library (do not repeat): ${avoid.slice(0, 400).join(", ") || "none"}`,
    schema: GROUPS_SCHEMA,
    temperature: 0.7,
    timeoutMs: 60_000,
    ...RACE,
  });
  return cleanGroups(raw);
}

/** Fills phonetic, part of speech, meaning and examples for words an admin typed in. */
export async function completeWords(words: { word: string; meaning_vi?: string }[]) {
  const r = await generateJson<{ words: unknown[] }>({
    // Bigger job: stronger models first.
    tier: "smart",
    system: `Complete each English word for a Vietnamese learners' deck. Keep the given meaning_vi when present. Same order as the input.
${VOCAB_RULES}`,
    contents: JSON.stringify(words),
    schema: { type: "object", properties: { words: { type: "array", items: WORD_SCHEMA } }, required: ["words"] },
    temperature: 0.3,
    timeoutMs: 60_000,
    ...RACE,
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
    // Bigger job: stronger models first.
    tier: "smart",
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
    ...RACE,
  });
  return {
    title: String(r.title ?? topic).slice(0, 120),
    description: String(r.description ?? "").slice(0, 300),
    lines: (r.lines ?? []).map((l) => DialogueLine.safeParse(l)).flatMap((p) => (p.success ? [p.data] : [])),
  };
}

export type ScenarioDraft = {
  title: string;
  emoji: string;
  role: string;
  setting: string;
  mission: string[];
  opening_en: string;
  opening_vi: string;
};

/** A role-play for the "Luyện nói AI" tab: who the AI plays, the scene, the learner's goals and the first line. */
export async function generateScenario(brief: string, level: string, missions: number): Promise<ScenarioDraft> {
  const r = await generateJson<ScenarioDraft>({
    // Bigger job: stronger models first.
    tier: "smart",
    system: `You design speaking role-plays for Vietnamese learners of English. An AI will play one person and chat with the learner by voice.
Return:
- "title": short Vietnamese name of the situation (2–6 words), e.g. "Gọi đồ ở quán cà phê".
- "emoji": one emoji for it.
- "role": in English, who the AI plays: job, place and personality, in one phrase (max 25 words), e.g. "a friendly barista at a busy coffee shop in London".
- "setting": in English, 1–3 sentences: who the learner is, what is happening, and one small twist that makes them talk more (max 70 words).
- "mission": ${missions} goals for the learner, in Vietnamese, each a short concrete action they must SAY in the conversation (max 12 words each), in the order they would happen, e.g. "Hỏi giá một ly latte".
- "opening_en": the AI's first line in character, natural and short (max 25 words), ending with a question that invites the first mission. "opening_vi": its Vietnamese translation.
Match the level: Beginner = everyday words and short sentences; Intermediate = some detail and opinions; Advanced = negotiation, nuance, idioms.`,
    contents: `Situation: ${brief}\nLevel: ${level}`,
    schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        emoji: { type: "string" },
        role: { type: "string" },
        setting: { type: "string" },
        mission: { type: "array", items: { type: "string" } },
        opening_en: { type: "string" },
        opening_vi: { type: "string" },
      },
      required: ["title", "emoji", "role", "setting", "mission", "opening_en", "opening_vi"],
    },
    temperature: 0.8,
    timeoutMs: 60_000,
    ...RACE,
  });
  const cut = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
  return {
    title: cut(r.title, 80),
    emoji: [...cut(r.emoji, 8)].slice(0, 2).join("") || "💬",
    role: cut(r.role, 300),
    setting: cut(r.setting, 500),
    mission: (Array.isArray(r.mission) ? r.mission : []).map((m) => cut(m, 120)).filter(Boolean).slice(0, 6),
    opening_en: cut(r.opening_en, 300),
    opening_vi: cut(r.opening_vi, 300),
  };
}

/** A concise lesson in the small Markdown subset the app renders (##, ###, -, 1., **bold**, > note, | tables |). */
export async function generateLesson(topic: string, level: string) {
  const r = await generateJson<{ title: string; summary: string; body: string }>({
    // Bigger job: stronger models first.
    tier: "smart",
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
    ...RACE,
  });
  return { title: String(r.title ?? topic).slice(0, 120), summary: String(r.summary ?? "").slice(0, 300), body: String(r.body ?? "").slice(0, 20_000) };
}

/** More words for a deck that already exists: same theme and level, none it already has. */
export async function generateMoreWords(input: { title: string; topic: string; level: string; description?: string; have: string[]; avoid: string[]; count: number; hint?: string }) {
  const r = await generateJson<{ words: unknown[] }>({
    // Bigger job: stronger models first.
    tier: "smart",
    system: `You add words to an existing vocabulary deck for Vietnamese learners. Match the deck's theme and difficulty, and the kind of words it already has (single words, collocations or phrases). Return exactly the number of words asked for, all different from the deck's words.
${VOCAB_RULES}`,
    contents: `Deck: ${input.title}
Library: ${input.topic}
Level: ${input.level}
${input.description ? `About: ${input.description}\n` : ""}Words already in the deck (never repeat): ${input.have.join(", ") || "none"}
Words in other decks (avoid unless essential): ${input.avoid.slice(0, 300).join(", ") || "none"}
${input.hint ? `Admin's wish: ${input.hint}\n` : ""}Number of new words: ${input.count}`,
    schema: { type: "object", properties: { words: { type: "array", items: WORD_SCHEMA } }, required: ["words"] },
    temperature: 0.7,
    timeoutMs: 60_000,
    ...RACE,
  });
  const have = new Set(input.have.map((w) => w.toLowerCase()));
  const out: AiWordT[] = [];
  for (const w of r.words ?? []) {
    const p = AiWord.safeParse(w);
    if (!p.success || have.has(p.data.word.toLowerCase())) continue;
    have.add(p.data.word.toLowerCase());
    out.push(p.data);
  }
  return out.slice(0, input.count);
}
