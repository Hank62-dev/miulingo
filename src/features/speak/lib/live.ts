/** Trial of Gemini Live: speech in, speech out, over one open connection. */
export const LIVE_MODEL = "gemini-4-live";

/** The scenario used by the trial. */
export const LIVE_SCENARIO = "cafe";

/** Built-in Live voices offered in the trial. */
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

/** Base64 16-bit PCM from the Live API to float samples. */
export function pcmBase64ToFloat(data: string): Float32Array<ArrayBuffer> {
  const bin = atob(data);
  const view = new DataView(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) view.setUint8(i, bin.charCodeAt(i));
  const out = new Float32Array(bin.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = view.getInt16(i * 2, true) / 0x8000;
  return out;
}
