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

function englishVoices() {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  // Prefer natural-sounding US/UK voices first.
  return voices.sort((a, b) => Number(/Natural|Google|Neural/i.test(b.name)) - Number(/Natural|Google|Neural/i.test(a.name)));
}

/** A stable voice + pitch per speaker, so dialogue lines sound like different people. */
export function voiceForSpeaker(speaker: string | undefined, cast: string[]) {
  const idx = speaker ? Math.max(0, cast.indexOf(speaker)) : 0;
  return { voiceIndex: idx, pitch: [1, 1.15, 0.9, 1.25][idx % 4] };
}

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Speaks English text with the browser's TTS. Resolves when finished. */
export function speak(
  text: string,
  opts: {
    rate?: number;
    audioUrl?: string | null;
    voiceIndex?: number;
    pitch?: number;
    /** Called with the character index of each word as it is spoken (only some voices report it). */
    onWord?: (charIndex: number) => void;
  } = {},
) {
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
    let voice = pickVoice();
    if (opts.voiceIndex) {
      const list = englishVoices();
      if (list.length > 1) voice = list[opts.voiceIndex % list.length];
    }
    if (voice) u.voice = voice;
    if (opts.pitch) u.pitch = opts.pitch;
    if (opts.onWord) {
      const onWord = opts.onWord;
      u.onboundary = (e) => {
        if (e.name === "word" || e.name === undefined) onWord(e.charIndex);
      };
    }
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
