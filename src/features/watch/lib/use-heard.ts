"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// The browser's own speech recognition. It is not in TypeScript's DOM types yet.
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

function recognitionClass(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

// Once recognition turns out not to work here (some phones have it but never answer), stop offering it.
let broken = false;
export const canHear = () => !broken && recognitionClass() !== null;

/** "unusable": this browser can't do it, so the page should offer recording instead. */
export type HeardOutcome = { transcripts: string[] } | { error: "denied" | "silent" | "unusable" | "cancelled" };

const QUIET_MS = 1800; // silence after the last word that ends the turn
const FIRST_MS = 7000; // waiting for the first word
const MAX_MS = 25_000;
const PERMISSION_MS = 20_000; // the first time, the learner also has to answer the microphone question
const ALTERNATIVES = 3;

/** Listens to the learner once and gives back what the browser heard. Nothing is recorded or stored. */
export function useHeard() {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const active = useRef<{ stop: () => void; cancel: () => void } | null>(null);

  useEffect(() => () => active.current?.cancel(), []);

  /** `enough` ends the turn early, as soon as the whole line was heard. */
  const listen = useCallback((enough: (transcripts: string[]) => boolean): Promise<HeardOutcome> => {
    active.current?.cancel();
    const Cls = recognitionClass();
    if (!Cls || broken) return Promise.resolve({ error: "unusable" });
    return new Promise((resolve) => {
      const rec = new Cls();
      rec.lang = "en-US";
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = ALTERNATIVES;
      let transcripts: string[] = [];
      let settled = false;
      let timer: ReturnType<typeof setTimeout>;
      const limit = setTimeout(() => end(), MAX_MS);
      const settle = (out: HeardOutcome) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        clearTimeout(limit);
        active.current = null;
        setListening(false);
        setInterim("");
        resolve(out);
      };
      const result = (): HeardOutcome => (transcripts.some((t) => t.trim()) ? { transcripts } : { error: "silent" });
      /** Asks the browser to finish; if it never confirms, what was heard so far counts. */
      const end = () => {
        clearTimeout(timer);
        try {
          rec.stop();
        } catch {}
        timer = setTimeout(() => settle(result()), 1200);
      };
      rec.onstart = () => {
        clearTimeout(timer);
        timer = setTimeout(end, FIRST_MS);
      };
      rec.onresult = (e) => {
        const parts = Array.from(e.results);
        transcripts = Array.from({ length: ALTERNATIVES }, (_, k) => parts.map((p) => (p[k] ?? p[0]).transcript).join(" "));
        setInterim(transcripts[0]);
        clearTimeout(timer);
        if (enough(transcripts)) end();
        else timer = setTimeout(end, QUIET_MS);
      };
      rec.onerror = (e) => {
        if (e.error === "no-speech") settle({ error: "silent" });
        else if (e.error === "not-allowed") settle({ error: "denied" });
        else if (e.error === "aborted") settle({ error: "cancelled" });
        else {
          broken = true;
          settle({ error: "unusable" });
        }
      };
      rec.onend = () => settle(result());
      active.current = {
        stop: end,
        cancel: () => {
          settle({ error: "cancelled" });
          try {
            rec.abort();
          } catch {}
        },
      };
      timer = setTimeout(() => {
        broken = true;
        settle({ error: "unusable" });
        try {
          rec.abort();
        } catch {}
      }, PERMISSION_MS);
      setListening(true);
      try {
        rec.start();
      } catch {
        broken = true;
        settle({ error: "unusable" });
      }
    });
  }, []);

  const stop = useCallback(() => active.current?.stop(), []);
  const cancel = useCallback(() => active.current?.cancel(), []);
  return { listening, interim, listen, stop, cancel };
}
