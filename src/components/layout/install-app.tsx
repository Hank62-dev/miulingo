"use client";

import { useState, useSyncExternalStore } from "react";
import { Download, Share, Smartphone, SquarePlus } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

// beforeinstallprompt fires once, early: capture it at module load so the button can use it later.
let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    notify();
  });
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/** "Install MiuLingo" card: native prompt where supported, step-by-step help on iOS and elsewhere. */
export function InstallApp() {
  const prompt = useSyncExternalStore(subscribe, () => deferred, () => null);
  const [help, setHelp] = useState(false);
  if (typeof window === "undefined" || isStandalone()) return null;
  const ios = isIOS();

  async function install() {
    if (!prompt) return setHelp((h) => !h);
    await prompt.prompt();
    await prompt.userChoice;
    deferred = null;
    notify();
  }

  return (
    <div className="mt-3 rounded-2xl border-2 border-line bg-gradient-to-r from-[#ffe1ec] to-[#efe6ff] p-3 dark:from-[#3a1f2c] dark:to-[#2a2440]">
      <button type="button" onClick={install} className="flex w-full items-center gap-3 text-left">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-line bg-pink text-white">
          <Smartphone className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display font-extrabold">Cài MiuLingo lên điện thoại</span>
          <span className="block text-xs font-semibold text-ink-soft">Mở nhanh từ màn hình chính, toàn màn hình như app.</span>
        </span>
        <Download className="h-5 w-5 shrink-0 text-pink" />
      </button>
      {help && (
        <ol className="mt-3 space-y-1.5 text-sm font-semibold text-ink-soft">
          {ios ? (
            <>
              <li className="flex items-center gap-2">
                1. Mở trang này bằng Safari, bấm <Share className="h-4 w-4 text-ink" /> <b className="text-ink">Chia sẻ</b>
              </li>
              <li className="flex items-center gap-2">
                2. Chọn <SquarePlus className="h-4 w-4 text-ink" /> <b className="text-ink">Thêm vào MH chính</b>
              </li>
            </>
          ) : (
            <>
              <li>1. Bấm nút menu ⋮ của trình duyệt</li>
              <li>
                2. Chọn <b className="text-ink">Cài đặt ứng dụng</b> hoặc <b className="text-ink">Thêm vào màn hình chính</b>
              </li>
            </>
          )}
        </ol>
      )}
    </div>
  );
}
