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
  /** Timeout for the retry on the lighter model (default: timeoutMs + 5s). */
  fallbackTimeoutMs?: number;
  /** Cancels the call, e.g. when the learner turns out to have no AI turns left. */
  signal?: AbortSignal;
  /** Swap the models: try the lighter one first, for short replies where speed matters most. */
  lightFirst?: boolean;
};

function models(opts: JsonOpts) {
  return opts.lightFirst ? [GEMINI_FALLBACK_MODEL, GEMINI_MODEL] : [GEMINI_MODEL, GEMINI_FALLBACK_MODEL];
}

function config(opts: JsonOpts, timeoutMs: number) {
  const timeout = AbortSignal.timeout(timeoutMs);
  return {
    systemInstruction: opts.system,
    temperature: opts.temperature ?? 0.4,
    responseMimeType: "application/json",
    responseJsonSchema: opts.schema,
    // Short structured replies need almost no reasoning; this keeps a turn to a few seconds.
    thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
    abortSignal: opts.signal ? AbortSignal.any([timeout, opts.signal]) : timeout,
  };
}

/** Whether a failed call is worth one more try on the lighter model. */
function canFallBack(e: unknown, opts: JsonOpts) {
  const msg = e instanceof Error ? e.message : String(e);
  const [first, second] = models(opts);
  if (opts.signal?.aborted || /API key|PERMISSION_DENIED/i.test(msg) || first === second) return false;
  console.warn(`[gemini] ${first} failed (${msg.slice(0, 120)}), retrying with ${second}`);
  return true;
}

async function callJson<T>(model: string, opts: JsonOpts, timeoutMs: number): Promise<T> {
  const res = await gemini().models.generateContent({ model, contents: opts.contents, config: config(opts, timeoutMs) });
  return JSON.parse(res.text ?? "") as T;
}

/**
 * Calls Gemini and parses a JSON reply that follows the given JSON schema.
 * Latency of the main model varies a lot, so a slow or failed call is retried once on the lighter model.
 */
export async function generateJson<T>(opts: JsonOpts): Promise<T> {
  const timeout = opts.timeoutMs ?? 20_000;
  const [first, second] = models(opts);
  try {
    return await callJson<T>(first, opts, timeout);
  } catch (e) {
    if (!canFallBack(e, opts)) throw e;
    return callJson<T>(second, opts, opts.fallbackTimeoutMs ?? timeout + 5_000);
  }
}

async function callStream<T>(model: string, opts: JsonOpts, timeoutMs: number, onText: (soFar: string) => void): Promise<T> {
  const stream = await gemini().models.generateContentStream({ model, contents: opts.contents, config: config(opts, timeoutMs) });
  let text = "";
  for await (const chunk of stream) {
    text += chunk.text ?? "";
    onText(text);
  }
  return JSON.parse(text) as T;
}

/**
 * Like generateJson, but hands over the JSON text as it is written, so a caller can use the first
 * fields before the rest is done. Falls back to the lighter model only if nothing had arrived yet.
 */
export async function streamJson<T>(opts: JsonOpts & { onText: (soFar: string) => void }): Promise<T> {
  const timeout = opts.timeoutMs ?? 20_000;
  let started = false;
  const onText = (t: string) => {
    started = true;
    opts.onText(t);
  };
  const [first, second] = models(opts);
  try {
    return await callStream<T>(first, opts, timeout, onText);
  } catch (e) {
    if (started || !canFallBack(e, opts)) throw e;
    return callStream<T>(second, opts, opts.fallbackTimeoutMs ?? timeout + 5_000, onText);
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
  if (/abort|timeout/i.test(msg)) return "Miu AI phản hồi quá lâu, thử lại nhé.";
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(msg)) return "Miu AI đang quá tải, thử lại sau ít phút nhé.";
  if (/audio|mime|inline/i.test(msg)) return "Miu AI không nghe rõ bản ghi âm, thử nói lại hoặc gõ câu trả lời nhé.";
  return "Miu AI đang bận, thử lại sau vài giây nhé.";
}
