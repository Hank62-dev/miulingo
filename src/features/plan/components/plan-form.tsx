"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowRight, ClipboardCheck, Sparkles, Wand2 } from "lucide-react";
import { createPlan } from "@/features/plan/actions";
import { FOCUS, PLAN_MINUTES, PLAN_WEEKS, WEEKDAYS, type Focus, type PlanPrefs } from "@/features/plan/lib/tasks";
import { Mascot } from "@/features/mascot/components/mascot";
import { useUser } from "@/features/shell/components/store-hydrator";
import type { PlacementResult } from "@/features/plan/lib/placement";
import { safeAction } from "@/shared/lib/safe-action";
import { cn } from "@/shared/lib/utils";

const GOALS = [
  "Giao tiếp khi đi du lịch: gọi món, hỏi đường, nhận phòng",
  "Tự tin trả lời phỏng vấn xin việc bằng tiếng Anh",
  "Giao tiếp ở công sở: họp, email, nói chuyện với đồng nghiệp",
  "Nghe hiểu video và phim không cần phụ đề tiếng Việt",
  "Xây nền tảng từ đầu: từ vựng và ngữ pháp cơ bản",
];

const LEVELS: { id: PlanPrefs["level"]; label: string }[] = [
  { id: "unknown", label: "Để Miu đoán" },
  { id: "Beginner", label: "Cơ bản" },
  { id: "Intermediate", label: "Trung cấp" },
  { id: "Advanced", label: "Nâng cao" },
];

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "h-10 rounded-full border-2 px-4 font-display text-[15px] font-bold transition-colors",
        on ? "border-line bg-obsidian text-white dark:bg-white dark:text-obsidian" : "border-line/15 bg-surface text-ink-soft hover:border-pink hover:text-pink",
      )}
    >
      {children}
    </button>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t-2 border-line/10 pt-5">
      <legend className="float-left mb-3 w-full font-display text-lg font-extrabold">
        {label}
        {hint && <span className="ml-2 text-sm font-bold text-muted">{hint}</span>}
      </legend>
      <div className="clear-left flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/** "What do you want?": goal, time, focus. The AI does the rest. */
export function PlanForm({ onCancel, placement }: { onCancel?: () => void; placement?: PlacementResult | null }) {
  const router = useRouter();
  const config = useUser()?.mascot;
  const [goal, setGoal] = useState("");
  const [minutes, setMinutes] = useState(20);
  const [weekdays, setWeekdays] = useState([1, 2, 3, 4, 5]);
  const [weeks, setWeeks] = useState(4);
  const [focus, setFocus] = useState<Focus[]>([]);
  const [level, setLevel] = useState<PlanPrefs["level"]>(placement ? "placement" : "unknown");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const submit = () =>
    start(async () => {
      setError(null);
      const r = await safeAction(createPlan({ goal, minutes, weekdays, weeks, focus, level }));
      if (!r.ok) return setError(r.error);
      router.refresh();
    });

  if (pending) {
    return (
      <div className="flex flex-col items-center py-16 text-center" role="status">
        <Mascot mood="thinking" config={config} size={170} />
        <p className="mt-4 font-display text-2xl font-extrabold">Miu đang xếp lộ trình…</p>
        <p className="mt-2 max-w-sm font-semibold text-ink-soft">
          Xem bạn đã học những gì, chọn bài hợp mục tiêu rồi chia vào từng ngày. Mất khoảng nửa phút.
        </p>
      </div>
    );
  }

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div>
        <label htmlFor="plan-goal" className="font-display text-lg font-extrabold">
          Bạn muốn học tiếng Anh để làm gì?
        </label>
        <textarea
          id="plan-goal"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder="Ví dụ: tháng sau mình đi Nhật, muốn tự gọi món, hỏi đường và nói chuyện với người bản xứ."
          className="mt-3 w-full resize-none rounded-2xl border-2 border-line bg-surface p-4 font-semibold outline-none placeholder:text-muted focus:border-pink"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {GOALS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGoal(g)}
              className="rounded-full bg-pink-faint px-3 py-1.5 text-left text-sm font-bold text-pink hover:bg-pink hover:text-white dark:bg-white/[0.06]"
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <Row label="Mỗi ngày học">
        {PLAN_MINUTES.map((m) => (
          <Chip key={m} on={minutes === m} onClick={() => setMinutes(m)}>
            {m} phút
          </Chip>
        ))}
      </Row>

      <Row label="Học vào" hint={`${weekdays.length} ngày một tuần`}>
        {WEEKDAYS.map((d) => (
          <Chip key={d.day} on={weekdays.includes(d.day)} onClick={() => setWeekdays(toggle(weekdays, d.day))}>
            {d.short}
          </Chip>
        ))}
      </Row>

      <Row label="Trong">
        {PLAN_WEEKS.map((w) => (
          <Chip key={w} on={weeks === w} onClick={() => setWeeks(w)}>
            {w} tuần
          </Chip>
        ))}
      </Row>

      <Row label="Muốn giỏi phần nào hơn" hint="không chọn thì học đều">
        {FOCUS.map((f) => (
          <Chip key={f.id} on={focus.includes(f.id)} onClick={() => setFocus(toggle(focus, f.id))}>
            {f.label}
          </Chip>
        ))}
      </Row>

      <Row label="Trình độ hiện tại">
        {placement && (
          <Chip on={level === "placement"} onClick={() => setLevel("placement")}>
            Theo bài kiểm tra ({placement.overall})
          </Chip>
        )}
        {LEVELS.map((l) => (
          <Chip key={l.id} on={level === l.id} onClick={() => setLevel(l.id)}>
            {l.label}
          </Chip>
        ))}
      </Row>

      {!placement && (
        <Link
          href="/lo-trinh/kiem-tra"
          className="group flex items-center gap-3 rounded-2xl bg-[#f5f0ff] px-4 py-3 dark:bg-[#26213a]"
        >
          <ClipboardCheck className="h-5 w-5 shrink-0 text-[#7a5cf0] dark:text-[#b7a3ff]" />
          <span className="min-w-0 flex-1 text-sm font-bold">
            Chưa chắc trình độ? Làm bài kiểm tra 5–7 phút để Miu xếp bài vừa sức hơn.
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#7a5cf0] transition-transform group-hover:translate-x-1 dark:text-[#b7a3ff]" />
        </Link>
      )}

      {error && (
        <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 font-bold text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t-2 border-line/10 pt-6">
        <button
          type="submit"
          disabled={goal.trim().length < 3 || !weekdays.length}
          className="key-3d inline-flex h-14 items-center gap-2 rounded-2xl bg-pink px-7 font-display text-lg font-extrabold text-white disabled:opacity-50"
        >
          <Wand2 className="h-5 w-5" /> Tạo lộ trình
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="h-14 px-4 font-display font-bold text-ink-soft hover:text-pink">
            Để sau
          </button>
        )}
        <p className="flex items-center gap-1.5 text-sm font-semibold text-muted">
          <Sparkles className="h-4 w-4" /> Dùng 1 lượt Miu AI
        </p>
      </div>
    </form>
  );
}
