import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

let client: GoogleGenAI | null = null;

export function hasGemini() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function gemini() {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";

export const GEMINI_FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite";

type JsonOpts = {
  system?: string;
  contents: Parameters<GoogleGenAI["models"]["generateContent"]>[0]["contents"];
  schema: Record<string, unknown>;
  temperature?: number;
  /** Per-attempt timeout for long jobs such as analysing an uploaded file. */
  timeoutMs?: number;
};

async function callJson<T>(model: string, opts: JsonOpts, timeoutMs: number): Promise<T> {
  const res = await gemini().models.generateContent({
    model,
    contents: opts.contents,
    config: {
      systemInstruction: opts.system,
      temperature: opts.temperature ?? 0.4,
      responseMimeType: "application/json",
      responseJsonSchema: opts.schema,
      // Short structured replies need almost no reasoning; this keeps a turn to a few seconds.
      thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
      abortSignal: AbortSignal.timeout(timeoutMs),
    },
  });
  return JSON.parse(res.text ?? "") as T;
}

/**
 * Calls Gemini and parses a JSON reply that follows the given JSON schema.
 * Latency of the main model varies a lot, so a slow or failed call is retried once on the lighter model.
 */
export async function generateJson<T>(opts: JsonOpts): Promise<T> {
  try {
    return await callJson<T>(GEMINI_MODEL, opts, opts.timeoutMs ?? 20_000);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (/API key|PERMISSION_DENIED/i.test(msg) || GEMINI_FALLBACK_MODEL === GEMINI_MODEL) throw e;
    console.warn(`[gemini] ${GEMINI_MODEL} failed (${msg.slice(0, 120)}), retrying with ${GEMINI_FALLBACK_MODEL}`);
    return callJson<T>(GEMINI_FALLBACK_MODEL, opts, (opts.timeoutMs ?? 20_000) + 5_000);
  }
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

/** A short Vietnamese explanation of a Gemini failure, for the learner. */
export function describeGeminiError(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  if (/API key not valid|API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) return "GEMINI_API_KEY không hợp lệ, kiểm tra lại key nhé.";
  if (/NOT_FOUND|no longer available|is not found/i.test(msg)) return `Model "${GEMINI_MODEL}" không dùng được, hãy đổi GEMINI_MODEL.`;
  if (/abort|timeout/i.test(msg)) return "AI phản hồi quá lâu, thử lại nhé.";
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(msg)) return "Gemini đang hết hạn mức của key này, thử lại sau ít phút nhé.";
  if (/audio|mime|inline/i.test(msg)) return "Gemini không đọc được file ghi âm, thử nói lại hoặc gõ câu trả lời.";
  return "AI đang bận, thử lại sau vài giây nhé.";
}
