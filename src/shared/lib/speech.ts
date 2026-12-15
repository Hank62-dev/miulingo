"use client";

import { isNatural, rankVoices } from "@/shared/lib/voices";

// The voice the learner picked, remembered on this device (voices differ between devices).
const VOICE_KEY = "pl-voice";
const NO_VOICES: SpeechSynthesisVoice[] = [];
let ranked = NO_VOICES;
const listeners = new Set<() => void>();

/** English voices on this device, best first. The same array is returned until the list changes. */
export function englishVoices() {
  if (ranked.length === 0 && canSpeak()) {
    const found = rankVoices(window.speechSynthesis.getVoices());
    if (found.length > 0) ranked = found;
  }
  return ranked;
}

export const noVoices = () => NO_VOICES;

export function subscribeVoices(cb: () => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}

/** voiceURI of the voice in use: the learner's pick if this device still has it, else the best one. */
export function currentVoiceURI() {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(VOICE_KEY);
  } catch {}
  const voices = englishVoices();
  return (voices.find((v) => v.voiceURI === saved) ?? voices[0])?.voiceURI ?? null;
}

export function chooseVoice(uri: string) {
  try {
    localStorage.setItem(VOICE_KEY, uri);
  } catch {}
  listeners.forEach((l) => l());
}

function voiceAt(index = 0) {
  const voices = englishVoices();
  const uri = currentVoiceURI();
  const main = voices.find((v) => v.voiceURI === uri) ?? null;
  if (!index || voices.length < 2) return main;
  // Other speakers in a dialogue get the next best voices.
  const others = voices.filter((v) => v !== main);
  return others[(index - 1) % others.length];
}

/** A stable voice + pitch per speaker, so dialogue lines sound like different people. */
export function voiceForSpeaker(speaker: string | undefined, cast: string[]) {
  const idx = speaker ? Math.max(0, cast.indexOf(speaker)) : 0;
  return { voiceIndex: idx, pitch: [1, 1.1, 0.95, 1.2][idx % 4] };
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
    const voice = voiceAt(opts.voiceIndex);
    if (voice) u.voice = voice;
    // Older built-in voices sound flat and low, so they are lifted a little.
    u.pitch = (opts.pitch ?? 1) * (voice && isNatural(voice) ? 1 : 1.12);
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
    ranked = NO_VOICES;
    listeners.forEach((l) => l());
  };
}
