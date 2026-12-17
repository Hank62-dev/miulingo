"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Wand2, X } from "lucide-react";
import { aiGenerateScenario, deleteScenario, saveScenario } from "@/features/admin/actions";
import { Advanced, AiPanel, Btn, ConfirmDelete, EditorBar, Field, Input, Select, Textarea, useAdminAction, useToast } from "./ui";
import { EmojiField, EmojiImg } from "./emoji-picker";
import { SortableList } from "./sortable";
import { slugifyClient } from "./slug";
import { cn } from "@/shared/lib/utils";
import type { Level } from "@/features/admin/lib/admin";
import { useConfirm } from "@/shared/ui/confirm-dialog";

type S = { id: string; title: string; emoji: string; level: string; role: string; setting: string; mission: string[]; opening_en: string; opening_vi: string; is_public: boolean };
type Mission = { key: number; text: string };

let seq = 0;
const toMissions = (m: string[]) => m.map((text) => ({ key: ++seq, text }));

export function ScenarioEditor({ initial, originalId, aiReady }: { initial: S; originalId?: string; aiReady: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const { pending, exec } = useAdminAction();
  const gen = useAdminAction();
  const [s, setRaw] = useState<S>(initial);
  const [missions, setMissionsRaw] = useState<Mission[]>(() => toMissions(initial.mission));
  const [base, setBase] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [idTouched, setIdTouched] = useState(Boolean(originalId));
  const [brief, setBrief] = useState({ text: "", missions: 4 });
  const set = (p: Partial<S>) => (setRaw((x) => ({ ...x, ...p })), setDirty(true));
  const setMissions = (m: Mission[]) => (setMissionsRaw(m), setDirty(true));
  const hasContent = Boolean(s.role || s.setting || s.opening_en || missions.some((m) => m.text.trim()));

  async function draft() {
    if (brief.text.trim().length < 3) return void toast(false, "Mô tả tình huống dài hơn một chút nhé.");
    if (hasContent) {
      const ok = await confirm({
        title: "Thay nội dung bằng bản AI viết?",
        description: "Tên, vai, bối cảnh, câu mở đầu và nhiệm vụ đang có sẽ được thay. Chưa có gì được lưu cho tới khi bạn bấm Lưu.",
        confirmLabel: "Viết lại",
      });
      if (!ok) return;
    }
    gen.exec(
      () => aiGenerateScenario({ brief: brief.text, level: s.level as Level, missions: brief.missions }),
      "AI đã soạn xong. Đọc lại, sửa nếu cần rồi bấm Lưu.",
      (d) => {
        if (!d) return;
        // A new scenario takes its code from the title, unless it was typed by hand.
        set({ ...d, id: idTouched ? s.id : slugifyClient(d.title) });
        if (d.mission.length) setMissions(toMissions(d.mission));
      },
    );
  }

  function save() {
    const mission = missions.map((m) => m.text.trim()).filter(Boolean);
    if (!s.title.trim()) return toast(false, "Tình huống cần có tên hiển thị.");
    if (!mission.length) return toast(false, "Cần ít nhất 1 nhiệm vụ cho học viên.");
    exec(
      () => saveScenario({ ...s, level: s.level as Level, mission, originalId }),
      originalId ? "Đã lưu tình huống" : "Đã tạo tình huống",
      (id) => {
        setDirty(false);
        setBase({ ...s, mission });
        if (id && id !== originalId) router.replace(`/admin/scenarios/${id}`);
        else router.refresh();
      },
    );
  }

  return (
    <div className="space-y-6 pb-28">
      <div>
        <Link href="/admin/scenarios" className="inline-flex items-center gap-1 text-sm font-bold text-ink-soft hover:text-pink">
          <ArrowLeft className="h-4 w-4" /> Tình huống luyện nói
        </Link>
        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          <EmojiImg emoji={s.emoji} className="mr-2 h-9 w-9 align-[-0.3em] text-3xl" />
          {s.title || "Tình huống mới"}
        </h1>
      </div>

      {aiReady && (
        <AiPanel title={hasContent ? "Nhờ AI viết lại tình huống" : "Nhờ AI soạn tình huống"} pending={gen.pending}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              value={brief.text}
              onChange={(e) => setBrief({ ...brief, text: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && !gen.pending && void draft()}
              placeholder="Ví dụ: trả lại món hàng bị lỗi ở cửa hàng điện máy"
              aria-label="Mô tả tình huống"
              className="flex-1"
            />
            <label className="flex shrink-0 items-center gap-2 text-sm font-bold text-ink-soft">
              <Select
                value={String(brief.missions)}
                onChange={(e) => setBrief({ ...brief, missions: Number(e.target.value) })}
                options={[2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: `${n} nhiệm vụ` }))}
                aria-label="Số nhiệm vụ"
                className="h-11 w-36"
              />
            </label>
            <Btn tone="pink" busy={gen.pending} onClick={() => void draft()} className="shrink-0">
              <Wand2 className="h-4 w-4" /> {hasContent ? "Viết lại" : "Soạn"}
            </Btn>
          </div>
          <p className="mt-2 text-xs font-semibold text-muted">Trình độ lấy theo ô Trình độ bên dưới.</p>
        </AiPanel>
      )}

      <div className="grid gap-3 sm:grid-cols-[5rem_1fr] lg:grid-cols-[5rem_1fr_11rem]">
        <EmojiField value={s.emoji} onChange={(v) => set({ emoji: v })} />
        <Field label="Tên hiển thị">
          <Input
            value={s.title}
            onChange={(e) => set({ title: e.target.value, id: idTouched ? s.id : slugifyClient(e.target.value) })}
            placeholder="Gọi đồ ở quán cà phê"
          />
        </Field>
        <Field label="Trình độ" className="sm:col-span-2 lg:col-span-1">
          <Select value={s.level} onChange={(e) => set({ level: e.target.value })} options={["Beginner", "Intermediate", "Advanced"]} />
        </Field>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-extrabold">AI đóng vai gì</h2>
        <Field label="Vai (tiếng Anh)" hint="Ai, ở đâu, tính cách thế nào">
          <Input value={s.role} onChange={(e) => set({ role: e.target.value })} placeholder="a friendly barista at a cozy coffee shop in London" />
        </Field>
        <Field label="Bối cảnh (tiếng Anh)" hint="Học viên là ai, chuyện gì đang xảy ra, có tình tiết gì khó">
          <Textarea value={s.setting} onChange={(e) => set({ setting: e.target.value })} className="min-h-20" />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Câu mở đầu của AI (tiếng Anh)">
            <Textarea value={s.opening_en} onChange={(e) => set({ opening_en: e.target.value })} className="min-h-20" />
          </Field>
          <Field label="Dịch câu mở đầu">
            <Textarea value={s.opening_vi} onChange={(e) => set({ opening_vi: e.target.value })} className="min-h-20" />
          </Field>
        </div>
      </section>

      <section>
        <h2 className="font-display text-lg font-extrabold">Nhiệm vụ cho học viên</h2>
        <p className="text-sm font-semibold text-ink-soft">Viết bằng tiếng Việt, 1-6 việc cần làm trong cuộc nói chuyện. Kéo ⠿ để đổi thứ tự.</p>
        <SortableList as="ol" items={missions} getKey={(m) => String(m.key)} label="nhiệm vụ" onChange={setMissions} className="mt-2 space-y-1">
          {(m, grip, i) => (
            <div className="flex items-center gap-1.5">
              {grip}
              <span className="w-4 text-right text-sm font-bold tabular text-muted">{i + 1}</span>
              <Input
                value={m.text}
                onChange={(e) => setMissions(missions.map((x) => (x.key === m.key ? { ...x, text: e.target.value } : x)))}
                aria-label={`Nhiệm vụ ${i + 1}`}
                placeholder="Ví dụ: hỏi giá một món"
              />
              <Btn type="button" tone="ghost" size="sm" aria-label={`Bỏ nhiệm vụ ${i + 1}`} onClick={() => setMissions(missions.filter((x) => x.key !== m.key))}>
                <X className="h-4 w-4" />
              </Btn>
            </div>
          )}
        </SortableList>
        {missions.length < 6 && (
          <Btn type="button" size="sm" className={cn("mt-2", missions.length === 0 && "mt-3")} onClick={() => setMissions([...missions, { key: ++seq, text: "" }])}>
            <Plus className="h-4 w-4" /> Thêm nhiệm vụ
          </Btn>
        )}
      </section>

      <Advanced>
        <div className="space-y-4">
          <Field label="Mã trong đường dẫn" hint="Tự tạo từ tên. Chỉ chữ thường không dấu, số và dấu gạch, ví dụ: tra-hang-loi" className="max-w-sm">
            <Input pattern="[a-z0-9-]{2,48}" value={s.id} onChange={(e) => (setIdTouched(true), set({ id: e.target.value }))} />
          </Field>
          {originalId && (
            <ConfirmDelete
              size="md"
              label="Xoá tình huống này"
              what={s.title}
              onConfirm={async () => {
                const r = await deleteScenario(originalId);
                if (!r.ok) return void toast(false, r.error);
                setDirty(false);
                toast(true, "Đã xoá tình huống");
                router.push("/admin/scenarios");
              }}
            />
          )}
        </div>
      </Advanced>

      <EditorBar
        dirty={dirty}
        isNew={!originalId}
        saving={pending}
        onSave={save}
        isPublic={s.is_public}
        onPublicChange={(v) => set({ is_public: v })}
        onDiscard={() => {
          setRaw(base);
          setMissionsRaw(toMissions(base.mission));
          setDirty(false);
        }}
      />
    </div>
  );
}
