import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { hedge } from "@/shared/ai/hedge";

let client: GoogleGenAI | null = null;

export function hasGemini() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function gemini() {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

/*
 * The free tier caps each model separately (a few hundred calls a day for the light models,
 * about 20 for the bigger ones), so instead of one model and one backup, calls walk a pool of
 * models. A model that says it is out of quota, busy or gone is benched for a while and skipped.
 * Checked against this key on 2026-12-15: the two flash-lite models answer in about a second;
 * the flash models are often busy; Gemma works but takes ~17s, so it only backs up slower jobs.
 */
type Tier = "fast" | "smart";

/** Light, quick models first: live replies, marks, hints, lookups. */
const FAST = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.7-flash", "gemini-4-hydrogen"];
/** Stronger models first: plans, placement, content drafting. Gemma last, since it is slow but has a large free quota. */
const SMART = [
  ...new Set([GEMINI_MODEL, "gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.7-flash", "gemini-4-hydrogen", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]),
  "gemma-4-31b-it",
  "gemma-4-26b-a4b-it",
];

/** The lightest model, kept for callers that name it. */
export const GEMINI_FALLBACK_MODEL = FAST[0];

/** Flash-lite and Gemma accept the "minimal" thinking level; the flash models need "low". */
const thinkingFor = (model: string) =>
  /flash-lite|gemma/.test(model) ? { thinkingLevel: ThinkingLevel.MINIMAL } : { thinkingLevel: ThinkingLevel.LOW };

// Models benched until a time (ms). Kept per server instance; a fresh instance simply finds out again.
const benched = new Map<string, number>();
// Models that were busy or slow a moment ago. They still get tried, only after others of their kind:
// a light model that hiccuped once is a better bet than the bigger ones, which are busy far more often.
const busy = new Map<string, number>();
const isLight = (model: string) => model.includes("flash-lite");

function bench(model: string, e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  let ms = 0;
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(msg)) {
    const delay = Number(msg.match(/retryDelay[^0-9]*(\d+)s/)?.[1] ?? 0);
    // A daily cap comes with a long delay; a per-minute one with a short one.
    ms = delay > 0 ? delay * 1000 : /per day|PerDay/i.test(msg) ? 6 * 3600_000 : 60_000;
  } else if (/404|NOT_FOUND|no longer available|not supported/i.test(msg)) ms = 24 * 3600_000;
  else if (/503|UNAVAILABLE|overloaded|high demand|abort|timeout/i.test(msg)) busy.set(model, Date.now() + 30_000);
  if (ms > 0) benched.set(model, Date.now() + ms);
}

/** Whether the error is the caller giving up or a bad request, where trying another model will not help. */
function isFinal(e: unknown, opts: JsonOpts) {
  const msg = e instanceof Error ? e.message : String(e);
  return Boolean(opts.signal?.aborted) || /API key|PERMISSION_DENIED|API_KEY_INVALID/i.test(msg);
}

/** Models to try, in order: benched ones are skipped, and Gemma only gets text (it cannot hear audio). */
function poolFor(opts: JsonOpts) {
  const base = opts.tier === "smart" ? SMART : opts.lightFirst === false ? SMART : FAST;
  const audio = JSON.stringify(opts.contents).includes('"inlineData"');
  const now = Date.now();
  const usable = base.filter((m) => !(audio && m.startsWith("gemma")));
  const isBusy = (m: string) => (busy.get(m) ?? 0) > now;
  const free = usable.filter((m) => (benched.get(m) ?? 0) <= now);
  // Busy models step back, but only behind their own kind (see `busy`).
  const ready = [...new Set(free.map(isLight))].flatMap((light) => {
    const kind = free.filter((m) => isLight(m) === light);
    return [...kind.filter((m) => !isBusy(m)), ...kind.filter(isBusy)];
  });
  // If every model is benched, try the one that comes back soonest rather than failing outright.
  return ready.length ? ready : [...usable].sort((a, b) => (benched.get(a) ?? 0) - (benched.get(b) ?? 0)).slice(0, 1);
}

type JsonOpts = {
  system?: string;
  contents: Parameters<GoogleGenAI["models"]["generateContent"]>[0]["contents"];
  schema: Record<string, unknown>;
  temperature?: number;
  /** Per-attempt timeout for the first model. */
  timeoutMs?: number;
  /** Timeout for each later model (default: timeoutMs + 5s). */
  fallbackTimeoutMs?: number;
  /** Cancels the call, e.g. when the learner turns out to have no AI turns left. */
  signal?: AbortSignal;
  /** "fast" (default): quick light models first. "smart": stronger models first, for bigger jobs. */
  tier?: Tier;
  /** Older name for the fast tier; false asks for the smart one. */
  lightFirst?: boolean;
  /** At most this many models are tried (default 4), so a live reply never waits through the whole pool. */
  maxAttempts?: number;
  /**
   * When someone is waiting: if a model has not answered after this many ms, another starts alongside it
   * and the first answer wins. `timeoutMs` then caps each attempt. Only for generateJson.
   */
  hedgeAfterMs?: number;
};

function config(model: string, opts: JsonOpts, timeoutMs: number) {
  const timeout = AbortSignal.timeout(model.startsWith("gemma") ? Math.max(timeoutMs, 30_000) : timeoutMs);
  return {
    systemInstruction: opts.system,
    temperature: opts.temperature ?? 0.4,
    responseMimeType: "application/json",
    responseJsonSchema: opts.schema,
    // Short structured replies need almost no reasoning; this keeps a turn to a few seconds.
    thinkingConfig: thinkingFor(model),
    abortSignal: opts.signal ? AbortSignal.any([timeout, opts.signal]) : timeout,
  };
}

const parseJson = <T,>(text: string) => JSON.parse(text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, "")) as T;

/** Runs one call on each model of the pool in turn until one succeeds. */
async function walk<T>(opts: JsonOpts, call: (model: string, timeoutMs: number) => Promise<T>, canMoveOn: () => boolean = () => true): Promise<T> {
  const pool = poolFor(opts).slice(0, opts.maxAttempts ?? 4);
  const first = opts.timeoutMs ?? 20_000;
  let last: unknown = new Error("no model available");
  for (const [k, model] of pool.entries()) {
    try {
      return await call(model, k === 0 ? first : (opts.fallbackTimeoutMs ?? first + 5_000));
    } catch (e) {
      last = e;
      if (isFinal(e, opts)) throw e;
      bench(model, e);
      if (!canMoveOn()) throw e;
      const next = pool[k + 1];
      if (next) console.warn(`[gemini] ${model} failed (${String(e instanceof Error ? e.message : e).slice(0, 120)}), trying ${next}`);
    }
  }
  throw last;
}

/**
 * Who runs, in start order. The fast tier: the first three, then the first two again ("busy" often clears
 * within seconds). The smart tier takes turns between a strong model and a light one, so when the flash
 * models are swamped (as they often are) a light model is already on the job a few seconds later.
 */
function hedgeOrder(opts: JsonOpts) {
  const pool = poolFor(opts);
  const max = opts.maxAttempts ?? 5;
  if (opts.tier !== "smart") {
    const top = pool.slice(0, 3);
    return [...top, ...top.slice(0, 2)].slice(0, max);
  }
  const light = pool.filter(isLight);
  const strong = pool.filter((m) => !isLight(m));
  const order: string[] = [];
  for (let k = 0; order.length < pool.length; k++) {
    if (strong[k]) order.push(strong[k]);
    if (light[k]) order.push(light[k]);
  }
  return order.slice(0, max);
}

async function hedgedJson<T>(opts: JsonOpts, afterMs: number): Promise<T> {
  const order = hedgeOrder(opts);
  return hedge(
    order.map((model) => async (lost: AbortSignal) => {
      try {
        const signal = opts.signal ? AbortSignal.any([opts.signal, lost]) : lost;
        const res = await gemini().models.generateContent({
          model,
          contents: opts.contents,
          config: config(model, { ...opts, signal }, opts.timeoutMs ?? 12_000),
        });
        return parseJson<T>(res.text ?? "");
      } catch (e) {
        if (!lost.aborted && !isFinal(e, opts)) {
          bench(model, e);
          console.warn(`[gemini] ${model} failed (${String(e instanceof Error ? e.message : e).slice(0, 120)})`);
        }
        throw e;
      }
    }),
    { afterMs, shouldStop: (e) => isFinal(e, opts) },
  );
}

/** Calls Gemini and parses a JSON reply that follows the given JSON schema, moving through the model pool on failure. */
export async function generateJson<T>(opts: JsonOpts): Promise<T> {
  if (opts.hedgeAfterMs) return hedgedJson<T>(opts, opts.hedgeAfterMs);
  return walk(opts, async (model, timeoutMs) => {
    const res = await gemini().models.generateContent({ model, contents: opts.contents, config: config(model, opts, timeoutMs) });
    return parseJson<T>(res.text ?? "");
  });
}

/**
 * Like generateJson, but hands over the JSON text as it is written, so a caller can use the first
 * fields before the rest is done. Moves to another model only if nothing had arrived yet.
 */
export async function streamJson<T>(opts: JsonOpts & { onText: (soFar: string) => void }): Promise<T> {
  let started = false;
  return walk(
    opts,
    async (model, timeoutMs) => {
      const stream = await gemini().models.generateContentStream({ model, contents: opts.contents, config: config(model, opts, timeoutMs) });
      let text = "";
      for await (const chunk of stream) {
        text += chunk.text ?? "";
        started = true;
        opts.onText(text);
      }
      return parseJson<T>(text);
    },
    () => !started,
  );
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
  if (/per day|PerDay/i.test(msg)) return "Miu AI đã dùng hết lượt miễn phí hôm nay trên mọi model, mai dùng tiếp được nhé.";
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(msg)) return "Miu AI đang quá tải, thử lại sau một phút nhé.";
  if (/audio|mime|inline/i.test(msg)) return "Miu AI không nghe rõ bản ghi âm, thử nói lại hoặc gõ câu trả lời nhé.";
  return "Miu AI đang bận, thử lại sau vài giây nhé.";
}
