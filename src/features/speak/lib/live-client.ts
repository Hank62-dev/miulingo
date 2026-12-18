import type { LiveServerMessage, Session } from "@google/genai";
import { LIVE_MODEL } from "./live";

const CONNECT_TIMEOUT_MS = 10_000;

export type LiveAsk = { kind: "call" | "note"; scenarioId: string; voice: string; history: { role: "ai" | "user"; en: string }[] };
export type LiveLine = { session: Session; close: () => void };

/** An error whose message is meant for the learner. */
export class LiveError extends Error {}

/** Opens a line to Miu. `onDrop` runs only if the line goes dead by itself, not after close(). */
export async function openLine(ask: LiveAsk, onMessage: (m: LiveServerMessage) => void, onDrop: () => void): Promise<LiveLine> {
  const r = await fetch("/api/speak/live", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(ask),
    signal: AbortSignal.timeout(CONNECT_TIMEOUT_MS),
  });
  const data = (await r.json().catch(() => ({}))) as { token?: string; error?: string };
  if (!r.ok || !data.token) throw new LiveError(data.error ?? "Chưa nối máy được, bạn thử lại nhé.");
  const { GoogleGenAI, Modality } = await import("@google/genai");
  const ai = new GoogleGenAI({ apiKey: data.token, httpOptions: { apiVersion: "v1alpha" } });
  let over = false;
  const connecting = ai.live.connect({
    model: LIVE_MODEL,
    config: { responseModalities: [Modality.AUDIO] },
    callbacks: {
      onmessage: (m) => {
        if (!over) onMessage(m);
      },
      onerror: () => {},
      onclose: (e) => {
        if (over) return;
        over = true;
        console.warn("[live] closed", e.code, e.reason);
        onDrop();
      },
    },
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const session = await Promise.race([connecting, new Promise<null>((resolve) => (timer = setTimeout(() => resolve(null), CONNECT_TIMEOUT_MS)))]);
  clearTimeout(timer);
  if (!session) {
    over = true;
    void connecting.then((s) => s.close()).catch(() => {});
    throw new Error("connecting took too long");
  }
  return {
    session,
    close: () => {
      over = true;
      session.close();
    },
  };
}
