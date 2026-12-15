/** Gemini Live: speech in, speech out, over one open connection. */
export const LIVE_MODEL = "gemini-4-live";

/** Sample rate the learner's voice is sent in. */
export const LIVE_IN_RATE = 16_000;

/** Built-in Live voices the learner can pick from. */
export const LIVE_VOICES = [
  { id: "Leda", note: "trẻ trung" },
  { id: "Zephyr", note: "tươi sáng" },
  { id: "Aoede", note: "nhẹ nhàng" },
  { id: "Kore", note: "rõ, chắc" },
] as const;

export const LIVE_VOICE_IDS = ["Leda", "Zephyr", "Aoede", "Kore"] as const;

/** Audio-only Live sessions end after 15 minutes; the pass to open one is valid a little less. */
export const LIVE_MAX_MINUTES = 14;

/** Float samples (-1..1) to the 16-bit PCM the Live API takes, as base64. */
export function floatToPcmBase64(samples: Float32Array): string {
  const pcm = new DataView(new ArrayBuffer(samples.length * 2));
  samples.forEach((s, i) => {
    const v = Math.max(-1, Math.min(1, s));
    pcm.setInt16(i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
  });
  const bytes = new Uint8Array(pcm.buffer);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(bin);
}

/** Mono samples as a 16-bit WAV file, for the coach to listen to. */
export function floatToWav(samples: Float32Array, rate: number): Blob {
  const v = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // one channel
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  text(36, "data");
  v.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return new Blob([v.buffer], { type: "audio/wav" });
}

/** Base64 16-bit PCM from the Live API to float samples. */
export function pcmBase64ToFloat(data: string): Float32Array<ArrayBuffer> {
  const bin = atob(data);
  const view = new DataView(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) view.setUint8(i, bin.charCodeAt(i));
  const out = new Float32Array(bin.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = view.getInt16(i * 2, true) / 0x8000;
  return out;
}
