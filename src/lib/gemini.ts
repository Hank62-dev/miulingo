import "server-only";
import { GoogleGenAI } from "@google/genai";

let client: GoogleGenAI | null = null;

export function hasGemini() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function gemini() {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

/** Calls Gemini and parses a JSON reply that follows the given JSON schema. */
export async function generateJson<T>(opts: {
  system?: string;
  contents: Parameters<GoogleGenAI["models"]["generateContent"]>[0]["contents"];
  schema: Record<string, unknown>;
  temperature?: number;
}): Promise<T> {
  const res = await gemini().models.generateContent({
    model: GEMINI_MODEL,
    contents: opts.contents,
    config: {
      systemInstruction: opts.system,
      temperature: opts.temperature ?? 0.4,
      responseMimeType: "application/json",
      responseJsonSchema: opts.schema,
      thinkingConfig: { thinkingBudget: 0 },
    },
  });
  const text = res.text ?? "";
  return JSON.parse(text) as T;
}

/** Translates English subtitle lines to natural Vietnamese, keeping order. */
export async function translateLines(lines: string[]): Promise<string[]> {
  const out: string[] = [];
  for (let i = 0; i < lines.length; i += 80) {
    const chunk = lines.slice(i, i + 80);
    const r = await generateJson<{ vi: string[] }>({
      system:
        "You translate English video subtitles into natural, conversational Vietnamese for learners. Return exactly one translation per input line, same order, no numbering.",
      contents: JSON.stringify(chunk),
      schema: { type: "object", properties: { vi: { type: "array", items: { type: "string" } } }, required: ["vi"] },
      temperature: 0.2,
    });
    out.push(...chunk.map((_, k) => r.vi[k] ?? ""));
  }
  return out;
}
