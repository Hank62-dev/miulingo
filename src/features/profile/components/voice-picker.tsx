"use client";

import { useSyncExternalStore } from "react";
import { Check, Volume2 } from "lucide-react";
import { chooseVoice, currentVoiceURI, englishVoices, noVoices, speak, subscribeVoices } from "@/shared/lib/speech";
import { cn } from "@/shared/lib/utils";
import { voiceLabel, voiceNote } from "@/shared/lib/voices";

const SAMPLE = "Hi! I'm Miu. Let's practice English together!";
const SHOWN = 8;

/** Picks the reading voice; tapping one plays a sample and keeps it on this device. */
export function VoicePicker() {
  const voices = useSyncExternalStore(subscribeVoices, englishVoices, noVoices);
  const current = useSyncExternalStore(subscribeVoices, currentVoiceURI, () => null);

  return (
    <section className="card p-6">
      <h2 className="font-display text-xl font-extrabold">Giọng đọc</h2>
      <p className="mt-1 text-sm font-semibold text-ink-soft">Nhấn vào một giọng để nghe thử và dùng luôn. Lựa chọn được lưu trên máy này.</p>
      {voices.length === 0 ? (
        <p className="mt-3 text-sm font-semibold text-muted">Trình duyệt này chưa có giọng tiếng Anh nào.</p>
      ) : (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {voices.slice(0, SHOWN).map((v) => {
            const on = v.voiceURI === current;
            return (
              <li key={v.voiceURI} className="min-w-0">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    chooseVoice(v.voiceURI);
                    void speak(SAMPLE, { rate: 0.95 });
                  }}
                  className={cn(
                    "flex min-h-12 w-full items-center gap-3 rounded-xl border-2 border-line px-3 py-2 text-left",
                    on ? "bg-pink text-white" : "bg-surface",
                  )}
                >
                  {on ? <Check className="h-5 w-5 shrink-0" /> : <Volume2 className="h-5 w-5 shrink-0" />}
                  <span className="min-w-0">
                    <span className="block truncate font-extrabold">{voiceLabel(v)}</span>
                    <span className="block text-xs font-semibold opacity-80">{voiceNote(v)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
