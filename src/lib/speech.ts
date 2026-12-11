"use client";

let cachedVoice: SpeechSynthesisVoice | null | undefined;

function pickVoice() {
  if (cachedVoice !== undefined && cachedVoice !== null) return cachedVoice;
  const voices = window.speechSynthesis.getVoices();
  cachedVoice =
    voices.find((v) => v.lang === "en-US" && /Google|Samantha|Aria|Jenny|Natural/i.test(v.name)) ??
    voices.find((v) => v.lang === "en-US") ??
    voices.find((v) => v.lang.startsWith("en")) ??
    null;
  return cachedVoice;
}

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Speaks English text with the browser's TTS. Resolves when finished. */
export function speak(text: string, opts: { rate?: number; audioUrl?: string | null } = {}) {
  return new Promise<void>((resolve) => {
    if (typeof window === "undefined") return resolve();
    if (opts.audioUrl) {
      const a = new Audio(opts.audioUrl);
      a.onended = () => resolve();
      a.onerror = () => speak(text, { rate: opts.rate }).then(resolve);
      void a.play().catch(() => speak(text, { rate: opts.rate }).then(resolve));
      return;
    }
    if (!canSpeak()) return resolve();
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = opts.rate ?? 0.92;
    const voice = pickVoice();
    if (voice) u.voice = voice;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = undefined;
  };
}
