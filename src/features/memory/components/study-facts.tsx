import type { Learner } from "@/features/memory/lib/learner";

/** What Miu knows from the learner's studies. It follows the study data, so there is nothing to delete here. */
export function StudyFacts({ facts: f }: { facts: Omit<Learner, "notes"> }) {
  const rows: [string, string][] = [
    ["Mục tiêu", f.plan?.goal ?? ""],
    ["Lộ trình", f.plan ? `Tuần ${f.plan.week}/${f.plan.weeks}${f.plan.theme ? `: ${f.plan.theme}` : ""}` : ""],
    ["Hôm nay đã học", f.plan?.done.join(", ") ?? ""],
    ["Hôm nay còn", f.plan?.todo.join(", ") ?? ""],
    ["Vừa học xong", f.finished.join(", ")],
    ["Từ mới gặp", f.words.join(", ")],
    ["Từ hay quên", f.weak.join(", ")],
    ["Lỗi từng mắc", f.mistakes.map((m) => `${m.wrong} → ${m.right}`).join(", ")],
    ["Chuỗi ngày học", f.streak > 1 ? `${f.streak} ngày` : ""],
  ];
  const known = rows.filter(([, v]) => v);
  return (
    <section>
      <h2 className="font-display text-xl font-extrabold">Từ việc học của bạn</h2>
      {known.length === 0 ? (
        <p className="mt-2 font-semibold text-ink-soft">Chưa có gì. Bạn học vài từ hoặc tạo lộ trình là Miu biết ngay.</p>
      ) : (
        <dl className="mt-3 space-y-3">
          {known.map(([k, v]) => (
            <div key={k} className="sm:flex sm:gap-4">
              <dt className="shrink-0 text-sm font-semibold text-ink-soft sm:w-32 sm:pt-0.5">{k}</dt>
              <dd className="min-w-0 break-words font-bold">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
