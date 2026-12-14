"use client";

import { startTransition, useActionState, useEffect } from "react";
import { Check, Loader2 } from "lucide-react";
import { updateProfile, type ProfileState } from "@/features/profile/actions";
import { Button } from "@/shared/ui/button";
import { useUserStore } from "@/features/profile/store/useUserStore";
import { useConfirm } from "@/shared/ui/confirm-dialog";

const GOALS = [
  { xp: 20, label: "Thong thả", note: "~5 phút" },
  { xp: 50, label: "Đều đặn", note: "~10 phút" },
  { xp: 100, label: "Chăm chỉ", note: "~20 phút" },
  { xp: 150, label: "Cày cuốc", note: "~30 phút" },
];

export function SettingsForm({ displayName, dailyGoal }: { displayName: string; dailyGoal: number }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, {});
  const patch = useUserStore((s) => s.patch);
  const confirm = useConfirm();

  useEffect(() => {
    // Keep the top bar in sync after a successful save.
    if (state.ok) useUserStore.getState().say("happy", "Đã lưu cài đặt!", 2000);
  }, [state]);

  return (
    <form
      onSubmit={async (e) => {
        // Ask first; the form is only sent once the learner confirms.
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const ok = await confirm({
          title: "Lưu cài đặt?",
          description: `Tên hiển thị “${String(fd.get("displayName") ?? "").trim()}”, mục tiêu ${fd.get("dailyGoal")} XP mỗi ngày.`,
          confirmLabel: "Lưu",
        });
        if (!ok) return;
        patch({ displayName: String(fd.get("displayName") ?? "").trim(), dailyGoalXp: Number(fd.get("dailyGoal")) });
        startTransition(() => action(fd));
      }}
      className="card space-y-5 p-6"
    >
      <h2 className="font-display text-xl font-extrabold">Cài đặt</h2>
      <label className="block text-sm font-extrabold">
        Tên hiển thị
        <input
          name="displayName"
          defaultValue={displayName}
          required
          minLength={2}
          maxLength={30}
          className="mt-1.5 h-12 w-full rounded-xl border-2 border-line bg-surface px-3 font-semibold outline-none focus:shadow-brut-pink"
        />
        <span className="mt-1 block text-xs font-semibold text-muted">Tên này hiện trên bảng xếp hạng cho mọi người thấy.</span>
      </label>
      <fieldset>
        <legend className="text-sm font-extrabold">Mục tiêu mỗi ngày</legend>
        <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {GOALS.map((g) => (
            <label
              key={g.xp}
              className="cursor-pointer rounded-xl border-2 border-line bg-surface p-3 text-center has-[:checked]:bg-pink has-[:checked]:text-white"
            >
              <input type="radio" name="dailyGoal" value={g.xp} defaultChecked={dailyGoal === g.xp} className="sr-only" />
              <span className="block font-display font-extrabold">{g.xp} XP</span>
              <span className="block text-xs font-semibold opacity-80">
                {g.label} · {g.note}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {state.error && (
        <p role="alert" className="rounded-xl border-2 border-line bg-danger-soft px-3 py-2 text-sm font-bold text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {state.ok && !pending ? "Đã lưu" : "Lưu thay đổi"}
      </Button>
    </form>
  );
}
