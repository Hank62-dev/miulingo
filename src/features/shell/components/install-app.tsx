"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Download, Loader2, Share, Smartphone, SquarePlus } from "lucide-react";
import { cn } from "@/shared/lib/utils";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

// The event is captured by installCaptureScript (lib/pwa) before React loads.
type InstallWindow = Window & { __miuInstall?: InstallEvent | null; __miuInstalled?: boolean };
const w = () => window as InstallWindow;
function subscribe(cb: () => void) {
  window.addEventListener("miu-install", cb);
  return () => window.removeEventListener("miu-install", cb);
}
const notify = () => window.dispatchEvent(new Event("miu-install"));

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/**
 * "Install MiuLingo": one tap opens the browser's native install dialog where it exists
 * (Chrome, Edge, Samsung Internet on Android). Safari on iPhone has no such API, so it shows the 2 steps.
 */
export function InstallApp() {
  const prompt = useSyncExternalStore(subscribe, () => w().__miuInstall ?? null, () => null);
  const done = useSyncExternalStore(subscribe, () => !!w().__miuInstalled, () => false);
  const [help, setHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  if (typeof window === "undefined" || isStandalone()) return null;
  const ios = isIOS();

  async function install() {
    if (!prompt) return setHelp((h) => !h);
    setBusy(true);
    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === "accepted") w().__miuInstalled = true;
    } finally {
      w().__miuInstall = null;
      setBusy(false);
      notify();
    }
  }

  if (done) {
    return (
      <div className="mt-3 flex items-center gap-3 rounded-2xl border-2 border-line bg-success-soft p-3 font-bold">
        <span className="grid h-10 w-10 place-items-center rounded-xl border-2 border-line bg-success text-white">
          <Check className="h-5 w-5" strokeWidth={3} />
        </span>
        Đã cài MiuLingo! Mở từ màn hình chính nhé.
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-2xl border-2 border-line bg-gradient-to-r from-[#ffe1ec] to-[#efe6ff] p-3 dark:from-[#3a1f2c] dark:to-[#2a2440]">
      <button type="button" onClick={install} disabled={busy} className="flex w-full items-center gap-3 text-left">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-line bg-pink text-white">
          <Smartphone className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display font-extrabold">Cài MiuLingo lên điện thoại</span>
          <span className="block text-xs font-semibold text-ink-soft">Mở nhanh từ màn hình chính, toàn màn hình như app.</span>
        </span>
        <span
          className={cn(
            "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border-2 border-line px-3 text-sm font-extrabold shadow-brut-sm",
            prompt ? "bg-pink text-white" : "bg-surface",
          )}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {prompt ? "Cài ngay" : "Cài"}
        </span>
      </button>
      {help && (
        <div className="mt-3 space-y-2 text-sm font-semibold">
          {ios ? (
            <>
              <p className="text-ink-soft">iPhone chỉ cho cài từ Safari, chỉ 2 bước:</p>
              <Step n={1}>
                Bấm nút <Share className="mx-1 inline h-4 w-4 align-[-3px] text-[#2a86e6]" /> <b>Chia sẻ</b> ở thanh dưới của Safari
              </Step>
              <Step n={2}>
                Chọn <SquarePlus className="mx-1 inline h-4 w-4 align-[-3px]" /> <b>Thêm vào MH chính</b> rồi bấm <b>Thêm</b>
              </Step>
            </>
          ) : (
            <>
              <p className="text-ink-soft">Trình duyệt này chưa hỗ trợ cài bằng một chạm. Làm nhanh thế này:</p>
              <Step n={1}>
                Bấm nút menu <b>⋮</b> của trình duyệt
              </Step>
              <Step n={2}>
                Chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>
              </Step>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-xl border-2 border-line bg-surface px-3 py-2">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-pink font-display text-xs font-extrabold text-white">{n}</span>
      <span>{children}</span>
    </p>
  );
}
