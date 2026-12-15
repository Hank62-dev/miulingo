import "server-only";
import { GoogleGenAI, Modality, type Session } from "@google/genai";
import { generateJson } from "@/shared/ai/gemini";
import { hedge } from "@/shared/ai/hedge";

const LIVE_MODELS = ["gemini-4-live", "gemini-3.8-live"];
const TIMEOUT_MS = 12_000;

type Ask = {
  system: string;
  text: string;
  /** Something to listen to: 16-bit mono PCM in a WAV file. */
  wav?: Buffer;
  schema: Record<string, unknown>;
  signal?: AbortSignal;
};

/** The sample rate and samples of a WAV file. */
function readWav(wav: Buffer) {
  const data = wav.indexOf("data", 12, "latin1");
  if (wav.toString("latin1", 0, 4) !== "RIFF" || data < 0) throw new Error("not a WAV file");
  return { rate: wav.readUInt32LE(24), pcm: wav.subarray(data + 8) };
}

/** One question to a Live model, answered as JSON: the model "calls a function" with the fields instead of speaking. */
async function askLive<T>(model: string, ask: Ask, lost: AbortSignal): Promise<T> {
  const signal = AbortSignal.any([lost, AbortSignal.timeout(TIMEOUT_MS), ...(ask.signal ? [ask.signal] : [])]);
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { apiVersion: "v1alpha" } });
  let session: Session | undefined;
  let give: (value: T) => void = () => {};
  let fail: (e: Error) => void = () => {};
  const answer = new Promise<T>((resolve, reject) => {
    give = resolve;
    fail = reject;
  });
  answer.catch(() => {});
  const stop = () => fail(new Error(`${model}: aborted`));
  signal.addEventListener("abort", stop);
  if (signal.aborted) stop();
  try {
    const opening = ai.live.connect({
      model,
      config: {
        responseModalities: [Modality.AUDIO],
        systemInstruction: `${ask.system}\nNever speak. Give your whole answer by calling the function "answer" exactly once.`,
        tools: [{ functionDeclarations: [{ name: "answer", description: "Returns the result.", parametersJsonSchema: ask.schema }] }],
        realtimeInputConfig: { automaticActivityDetection: { disabled: true } },
      },
      callbacks: {
        onmessage: (m) => {
          const args = m.toolCall?.functionCalls?.[0]?.args;
          if (args) give(args as T);
          else if (m.serverContent?.turnComplete) fail(new Error(`${model}: no answer`));
        },
        onerror: (e) => fail(new Error(`${model}: ${e.message}`)),
        onclose: (e) => fail(new Error(`${model}: closed ${e.code} ${e.reason}`)),
      },
    });
    // If this attempt is given up while still connecting, the late connection is closed, not left open.
    opening.then((s) => signal.aborted && s.close()).catch((e: Error) => fail(e));
    session = await Promise.race([opening, answer.then(() => undefined)]);
    if (!session) throw new Error(`${model}: closed while connecting`);
    if (ask.wav) {
      const { rate, pcm } = readWav(ask.wav);
      session.sendRealtimeInput({ activityStart: {} });
      session.sendRealtimeInput({ text: ask.text });
      for (let i = 0; i < pcm.length; i += 32_000)
        session.sendRealtimeInput({ audio: { data: pcm.subarray(i, i + 32_000).toString("base64"), mimeType: `audio/pcm;rate=${rate}` } });
      session.sendRealtimeInput({ activityEnd: {} });
    } else {
      session.sendRealtimeInput({ text: ask.text });
    }
    return await answer;
  } finally {
    signal.removeEventListener("abort", stop);
    session?.close();
  }
}

/**
 * JSON for someone who is waiting. The Live models go first, because they have no daily cap on the free
 * tier and stay up when the ordinary ones are busy; those join in if Live is slow or fails.
 * `check` turns the raw answer into the wanted shape and throws if it cannot.
 */
export function quickJson<T>(ask: Ask, check: (raw: unknown) => T): Promise<T> {
  const live = LIVE_MODELS.map((model) => async (lost: AbortSignal) => {
    try {
      return check(await askLive<unknown>(model, ask, lost));
    } catch (e) {
      if (!lost.aborted && !ask.signal?.aborted) console.warn(`[live-json] ${String(e instanceof Error ? e.message : e).slice(0, 160)}`);
      throw e;
    }
  });
  const ordinary = async (lost: AbortSignal) =>
    check(
      await generateJson<unknown>({
        system: ask.system,
        contents: [
          {
            role: "user",
            parts: [{ text: ask.text }, ...(ask.wav ? [{ inlineData: { mimeType: "audio/wav", data: ask.wav.toString("base64") } }] : [])],
          },
        ],
        schema: ask.schema,
        temperature: 0.4,
        hedgeAfterMs: 2_500,
        timeoutMs: 10_000,
        signal: ask.signal ? AbortSignal.any([lost, ask.signal]) : lost,
      }),
    );
  return hedge([live[0], ordinary, live[1]], { afterMs: 4_000, shouldStop: () => Boolean(ask.signal?.aborted) });
}
