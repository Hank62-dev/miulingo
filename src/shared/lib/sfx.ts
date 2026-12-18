"use client";

import { useSoundStore } from "@/shared/store/useSoundStore";

// Tiny synthesized sound effects: no audio files to download.
let ctx: AudioContext | null = null;

function audio() {
  if (typeof window === "undefined") return null;
  if (useSoundStore.getState().muted) return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", gain = 0.18) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  correct() {
    tone(880, 0, 0.12, "triangle");
    tone(1320, 0.08, 0.2, "triangle");
  },
  wrong() {
    tone(180, 0, 0.18, "square", 0.08);
    tone(140, 0.1, 0.22, "square", 0.08);
  },
  flip() {
    tone(520, 0, 0.06, "sine", 0.1);
    tone(780, 0.03, 0.06, "sine", 0.08);
  },
  pop() {
    tone(660, 0, 0.08, "sine", 0.12);
  },
  combo(level: number) {
    tone(660 + level * 80, 0, 0.1, "triangle", 0.14);
  },
  tick() {
    tone(1200, 0, 0.03, "square", 0.04);
  },
  /** One ring of an outgoing call. */
  ring() {
    [0, 0.4].forEach((at) => {
      tone(587, at, 0.3, "sine", 0.1);
      tone(740, at, 0.3, "sine", 0.08);
    });
  },
  hangUp() {
    [480, 360].forEach((f, i) => tone(f, i * 0.16, 0.16, "sine", 0.12));
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.25, "triangle", 0.16));
  },
  levelUp() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.3, "square", 0.08));
  },
  coin() {
    tone(988, 0, 0.08, "square", 0.07);
    tone(1319, 0.07, 0.25, "square", 0.07);
  },
};
