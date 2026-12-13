"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Save, X } from "lucide-react";
import { deleteScenario, saveScenario } from "@/app/actions/admin";
import { Btn, ConfirmDelete, Field, Input, Select, Textarea, Toggle, useAdminAction, useToast } from "@/components/admin/ui";
import { slugifyClient } from "@/components/admin/slug";
import type { Level } from "@/lib/admin";
import { useConfirm } from "@/components/ui/confirm-dialog";

type S = { id: string; title: string; emoji: string; level: string; role: string; setting: string; mission: string[]; opening_en: string; opening_vi: string; is_public: boolean; position: number };

export function ScenarioEditor({ initial, originalId }: { initial: S; originalId?: string }) {
  const router = useRouter();
  const toast = useToast();
  const { pending, exec } = useAdminAction();
  const confirm = useConfirm();
  const [s, setS] = useState<S>(initial);
  const [idTouched, setIdTouched] = useState(Boolean(originalId));

  return (
    <form
      className="space-y-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await confirm({
          title: originalId ? "Lưu thay đổi tình huống?" : "Tạo tình huống mới?",
          description: `“${s.title || "Tình huống chưa đặt tên"}”${s.is_public ? " sẽ hiện ngay cho học viên." : " đang ẩn với học viên."}`,
          confirmLabel: "Lưu",
        });
        if (!ok) return;
        exec(
          () => saveScenario({ ...s, level: s.level as Level, mission: s.mission.filter((m) => m.trim()), originalId }),
          "Đã lưu tình huống",
          (id) => {
            if (id && id !== originalId) router.replace(`/admin/scenarios/${id}`);
            else router.refresh();
          },
        );
      }}
    >
      <Link href="/admin/scenarios" className="inline-flex items-center gap-1 text-sm font-bold text-ink-soft hover:text-pink">
        <ArrowLeft className="h-4 w-4" /> Tình huống luyện nói
      </Link>
      <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
        {s.emoji} {s.title || "Tình huống mới"}
      </h1>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Tên hiển thị" className="lg:col-span-2">
          <Input
            required
            value={s.title}
            onChange={(e) => setS({ ...s, title: e.target.value, id: idTouched ? s.id : slugifyClient(e.target.value) })}
            placeholder="Gọi đồ ở quán cà phê"
          />
        </Field>
        <Field label="Mã (trong đường dẫn)" hint="Chữ thường, số, dấu gạch">
          <Input required pattern="[a-z0-9-]{2,48}" value={s.id} onChange={(e) => (setIdTouched(true), setS({ ...s, id: e.target.value }))} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Biểu tượng">
            <Input value={s.emoji} maxLength={8} onChange={(e) => setS({ ...s, emoji: e.target.value })} />
          </Field>
          <Field label="Thứ tự">
            <Input type="number" min={0} value={s.position} onChange={(e) => setS({ ...s, position: Number(e.target.value) || 0 })} />
          </Field>
        </div>
        <Field label="Trình độ">
          <Select value={s.level} onChange={(e) => setS({ ...s, level: e.target.value })} options={["Beginner", "Intermediate", "Advanced"]} />
        </Field>
        <Field label="Vai AI đóng (tiếng Anh)" hint="Ai, ở đâu, tính cách thế nào" className="sm:col-span-2 lg:col-span-3">
          <Input required value={s.role} onChange={(e) => setS({ ...s, role: e.target.value })} placeholder="a friendly barista at a cozy coffee shop in London" />
        </Field>
        <Field label="Bối cảnh (tiếng Anh)" hint="Học viên là ai, chuyện gì đang xảy ra, có tình tiết gì khó" className="sm:col-span-2 lg:col-span-4">
          <Textarea required value={s.setting} onChange={(e) => setS({ ...s, setting: e.target.value })} className="min-h-20" />
        </Field>
        <Field label="Câu mở đầu của AI (tiếng Anh)" className="sm:col-span-2">
          <Textarea required value={s.opening_en} onChange={(e) => setS({ ...s, opening_en: e.target.value })} className="min-h-20" />
        </Field>
        <Field label="Dịch câu mở đầu" className="sm:col-span-2">
          <Textarea required value={s.opening_vi} onChange={(e) => setS({ ...s, opening_vi: e.target.value })} className="min-h-20" />
        </Field>
      </div>

      <section>
        <h2 className="font-display text-lg font-extrabold">Nhiệm vụ cho học viên</h2>
        <p className="text-sm font-semibold text-ink-soft">Viết bằng tiếng Việt, 1-6 việc cần làm trong cuộc nói chuyện.</p>
        <ol className="mt-2 space-y-2">
          {s.mission.map((m, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="w-5 text-right text-sm font-bold text-muted">{i + 1}</span>
              <Input value={m} onChange={(e) => setS({ ...s, mission: s.mission.map((x, j) => (j === i ? e.target.value : x)) })} aria-label={`Nhiệm vụ ${i + 1}`} />
              <Btn type="button" tone="ghost" size="sm" aria-label={`Bỏ nhiệm vụ ${i + 1}`} onClick={() => setS({ ...s, mission: s.mission.filter((_, j) => j !== i) })}>
                <X className="h-4 w-4" />
              </Btn>
            </li>
          ))}
        </ol>
        {s.mission.length < 6 && (
          <Btn type="button" size="sm" className="mt-2" onClick={() => setS({ ...s, mission: [...s.mission, ""] })}>
            <Plus className="h-4 w-4" /> Thêm nhiệm vụ
          </Btn>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-line/10 pt-5">
        <Toggle checked={s.is_public} onChange={(v) => setS({ ...s, is_public: v })} label={s.is_public ? "Đang hiện cho học viên" : "Bản nháp"} />
        <div className="flex gap-2">
          {originalId && (
            <ConfirmDelete
              size="md"
              what={s.title}
              onConfirm={async () => {
                const r = await deleteScenario(originalId);
                if (!r.ok) return void toast(false, r.error);
                toast(true, "Đã xoá tình huống");
                router.push("/admin/scenarios");
              }}
            />
          )}
          <Btn tone="pink" busy={pending}>
            <Save className="h-4 w-4" /> Lưu
          </Btn>
        </div>
      </div>
    </form>
  );
}
