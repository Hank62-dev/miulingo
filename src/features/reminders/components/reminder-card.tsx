"use client";

import { useEffect, useState } from "react";
import { BellRing, Loader2 } from "lucide-react";
import { getReminder, saveReminder, stopReminder } from "@/features/reminders/actions";
import { DEFAULT_TIME, REMINDER_TIMES } from "@/features/reminders/lib/message";
import { safeAction } from "@/shared/lib/safe-action";
import { Button } from "@/shared/ui/button";

type View = "loading" | "hidden" | "unsupported" | "needs-install" | "blocked" | "ready";

const ABOUT: Record<Exclude<View, "loading" | "hidden">, string> = {
  ready: "Tới giờ bạn chọn mà hôm đó chưa học, Miu gửi một thông báo tới máy này.",
  blocked: "Thông báo từ MiuLingo đang bị chặn. Bạn mở cài đặt trang web của trình duyệt, cho phép thông báo rồi tải lại trang này.",
  unsupported: "Trình duyệt này chưa nhận được thông báo. Bạn mở MiuLingo bằng Chrome, Edge hoặc Firefox nhé.",
  "needs-install":
    "Trên iPhone, bạn thêm MiuLingo vào màn hình chính trước: bấm nút Chia sẻ trong Safari, chọn Thêm vào MH chính. Sau đó mở MiuLingo từ biểu tượng mới rồi bật nhắc học ở đây.",
};

const decodeKey = (key: string) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** What this browser can do, and what is set already. */
async function look(): Promise<{ view: View; key?: string; on?: boolean; at?: string | null }> {
  // On iPhone the push API only exists in the installed app.
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return { view: isIOS() ? "needs-install" : "unsupported" };
  const worker = await navigator.serviceWorker.getRegistration("/");
  const device = await worker?.pushManager.getSubscription();
  const state = await getReminder(device?.endpoint ?? null);
  if (!state?.key) return { view: "hidden" };
  const allowed = Notification.permission;
  return { view: allowed === "denied" ? "blocked" : "ready", key: state.key, on: state.here && allowed === "granted", at: state.at };
}

/** One notification a day at a chosen hour, switched on separately for each device. */
export function ReminderCard() {
  const [view, setView] = useState<View>("loading");
  const [key, setKey] = useState("");
  const [on, setOn] = useState(false);
  const [at, setAt] = useState(DEFAULT_TIME);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    look()
      .catch((e): Awaited<ReturnType<typeof look>> => {
        console.error("[reminders]", e);
        return { view: "hidden" };
      })
      .then((s) => {
        if (!alive) return;
        setKey(s.key ?? "");
        setOn(Boolean(s.on));
        if (s.at && REMINDER_TIMES.includes(s.at)) setAt(s.at);
        setView(s.view);
      });
    return () => {
      alive = false;
    };
  }, []);

  /** Switches on, or changes the hour when already on. */
  async function save(time: string) {
    setBusy(true);
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission === "denied") return setView("blocked");
      if (permission !== "granted") return setMessage({ ok: false, text: "Bạn cần cho phép thông báo thì Miu mới nhắc được." });
      const worker = await navigator.serviceWorker.ready;
      const device = (await worker.pushManager.getSubscription()) ?? (await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(key) }));
      const { keys } = device.toJSON();
      const r = await safeAction(saveReminder({ at: time, endpoint: device.endpoint, p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "" }));
      if (!r.ok) return setMessage({ ok: false, text: r.error });
      setAt(time);
      setMessage({ ok: true, text: `Miu sẽ nhắc bạn lúc ${time} nếu hôm đó bạn chưa học.` });
      // Shown once, so the learner sees that notifications really reach this device.
      if (!on) void worker.showNotification("Đã bật nhắc học", { body: `Miu sẽ nhắc bạn lúc ${time}.`, icon: "/icons/icon-192.png", tag: "nhac-hoc" });
      setOn(true);
    } catch (e) {
      console.error("[reminders] not switched on", e);
      setMessage({ ok: false, text: "Trình duyệt chưa bật được thông báo. Bạn kiểm tra mạng rồi thử lại nhé." });
    } finally {
      setBusy(false);
    }
  }

  async function stop() {
    setBusy(true);
    setMessage(null);
    try {
      const worker = await navigator.serviceWorker.ready;
      const device = await worker.pushManager.getSubscription();
      if (device) {
        const r = await safeAction(stopReminder(device.endpoint));
        if (!r.ok) return setMessage({ ok: false, text: r.error });
        await device.unsubscribe();
      }
      setOn(false);
      setMessage({ ok: true, text: "Đã tắt nhắc học trên máy này." });
    } catch (e) {
      console.error("[reminders] not switched off", e);
      setMessage({ ok: false, text: "Chưa tắt được nhắc học. Bạn thử lại nhé." });
    } finally {
      setBusy(false);
    }
  }

  if (view === "loading" || view === "hidden") return null;

  return (
    <section className="card p-6">
      <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
        <BellRing className="h-5 w-5 text-pink" aria-hidden /> Nhắc học mỗi ngày
      </h2>
      <p className="mt-1 text-sm font-semibold text-ink-soft">{ABOUT[view]}</p>
      {view === "ready" && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 font-bold">
            Lúc
            <select
              value={at}
              disabled={busy}
              onChange={(e) => (on ? void save(e.target.value) : setAt(e.target.value))}
              className="tabular h-12 rounded-xl border-2 border-line bg-surface px-3 font-display text-lg font-extrabold outline-none focus:shadow-brut-pink"
            >
              {REMINDER_TIMES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <Button variant={on ? "secondary" : "primary"} disabled={busy} onClick={() => void (on ? stop() : save(at))}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} {on ? "Tắt nhắc học" : "Bật nhắc học"}
          </Button>
        </div>
      )}
      <p role="status" className={message ? `mt-3 text-sm font-bold ${message.ok ? "text-success" : "text-danger"}` : "sr-only"}>
        {message?.text}
      </p>
    </section>
  );
}
