import { LIVE_IN_RATE } from "./live";

/** Turns a running stream of samples into 16 kHz, averaging so that nothing is lost between blocks. */
export function downsampler(from: number, to = LIVE_IN_RATE) {
  const step = from / to;
  if (step <= 1) return (block: Float32Array) => block; // already at or below the target: sent as it is
  let sum = 0;
  let count = 0;
  let pos = 0; // samples taken so far towards the current output sample
  return (block: Float32Array): Float32Array => {
    const out: number[] = [];
    for (const s of block) {
      sum += s;
      count++;
      pos++;
      if (pos >= step) {
        out.push(sum / count);
        pos -= step;
        sum = 0;
        count = 0;
      }
    }
    return Float32Array.from(out);
  };
}

export function rms(samples: Float32Array) {
  let a = 0;
  for (const s of samples) a += s * s;
  return samples.length ? Math.sqrt(a / samples.length) : 0;
}

/** Bar heights (0..1) for drawing a voice message; its loudest moment fills the height. */
export function barsOf(samples: Float32Array, n = 30): number[] {
  const size = Math.max(1, Math.floor(samples.length / n));
  const raw = Array.from({ length: n }, (_, i) => rms(samples.subarray(i * size, (i + 1) * size)));
  const top = Math.max(...raw, 0.01);
  return raw.map((v) => Math.round((v / top) * 100) / 100);
}

// Hands microphone samples to the page in blocks of about 40ms.
const WORKLET = `registerProcessor("mic-tap", class extends AudioWorkletProcessor {
  constructor() { super(); this.block = new Float32Array(2048); this.n = 0; }
  process(inputs) {
    const ch = inputs[0][0];
    if (ch) for (const s of ch) {
      this.block[this.n++] = s;
      if (this.n === this.block.length) { this.port.postMessage(this.block.slice()); this.n = 0; }
    }
    return true;
  }
});`;
const loaded = new WeakMap<AudioContext, Promise<void>>();

export const VOICE_CAPTURE: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 };

/** Sends the stream's sound to `onBlock` as 16 kHz samples with their loudness. Returns a function that stops it. */
export async function tapMic(ac: AudioContext, stream: MediaStream, onBlock: (samples: Float32Array, level: number) => void) {
  if (!loaded.has(ac)) {
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
    loaded.set(ac, ac.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url)));
  }
  await loaded.get(ac);
  const source = ac.createMediaStreamSource(stream);
  const tap = new AudioWorkletNode(ac, "mic-tap");
  // Some browsers only run nodes that lead to the speakers, so it goes there muted.
  const mute = ac.createGain();
  mute.gain.value = 0;
  source.connect(tap).connect(mute).connect(ac.destination);
  const down = downsampler(ac.sampleRate);
  tap.port.onmessage = (e: MessageEvent<Float32Array>) => onBlock(down(e.data), Math.min(1, rms(e.data) * 6));
  return () => {
    tap.port.onmessage = null;
    [source, tap, mute].forEach((n) => n.disconnect());
  };
}

export const OUT_RATE = 24_000;

/** Plays a voice as it streams in, back to back, and knows how loud it is right now. */
export class VoicePlayer {
  private nodes = new Set<AudioBufferSourceNode>();
  private at = 0;
  private meter: AnalyserNode;
  private wave: Float32Array<ArrayBuffer>;

  constructor(
    private ac: AudioContext,
    private onIdle: () => void,
  ) {
    this.meter = ac.createAnalyser();
    this.meter.fftSize = 1024;
    this.wave = new Float32Array(this.meter.fftSize);
    this.meter.connect(ac.destination);
  }

  get playing() {
    return this.nodes.size > 0;
  }

  push(samples: Float32Array<ArrayBuffer>, rate = OUT_RATE) {
    if (!samples.length) return;
    const buffer = this.ac.createBuffer(1, samples.length, rate);
    buffer.copyToChannel(samples, 0);
    const node = this.ac.createBufferSource();
    node.buffer = buffer;
    node.connect(this.meter);
    this.at = Math.max(this.at, this.ac.currentTime + 0.05);
    node.start(this.at);
    this.at += buffer.duration;
    this.nodes.add(node);
    node.onended = () => {
      this.nodes.delete(node);
      if (!this.nodes.size) this.onIdle();
    };
  }

  /** Cuts the voice off; onIdle is not called. */
  stop() {
    for (const n of this.nodes) {
      n.onended = null;
      n.stop();
    }
    this.nodes.clear();
    this.at = 0;
  }

  /** Loudness right now, 0..1. */
  level() {
    if (!this.nodes.size) return 0;
    this.meter.getFloatTimeDomainData(this.wave);
    return Math.min(1, rms(this.wave) * 6);
  }
}
