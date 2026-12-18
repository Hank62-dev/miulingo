"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getUser } from "@/shared/supabase/server";
import { getMemory } from "./lib/learner-db";
import { addNotes, looksPrivate, MAX_NOTE_LENGTH, MAX_NOTES, type Note } from "./lib/notes";

type Memory = { enabled: boolean; notes: Note[] };
type Result = ({ ok: true } & Memory) | { ok: false; error: string };
const FAILED = { ok: false as const, error: "Chưa lưu được, bạn thử lại nhé." };

async function change(edit: (m: Memory) => Memory): Promise<Result> {
  const [user, memory] = await Promise.all([getUser(), getMemory()]);
  if (!user || !memory) return FAILED;
  const next = edit(memory);
  const supabase = await createClient();
  const { error } = await supabase.from("learner_memory").upsert({ user_id: user.id, ...next, updated_at: new Date().toISOString() });
  if (error) return FAILED;
  revalidatePath("/profile/miu-nho");
  return { ok: true, ...next };
}

export async function setMemoryEnabled(on: boolean): Promise<Result> {
  return change((m) => ({ ...m, enabled: on === true }));
}

export async function forgetNote(id: string): Promise<Result> {
  return change((m) => ({ ...m, notes: m.notes.filter((n) => n.id !== id) }));
}

export async function forgetAll(): Promise<Result> {
  return change((m) => ({ ...m, notes: [] }));
}

/** A note the learner writes themselves. */
export async function tellMiu(text: string): Promise<Result> {
  const parsed = z.string().trim().min(2).max(MAX_NOTE_LENGTH).safeParse(text);
  if (!parsed.success) return { ok: false, error: `Viết từ 2 đến ${MAX_NOTE_LENGTH} ký tự nhé.` };
  if (looksPrivate(parsed.data)) return { ok: false, error: "Đừng ghi email, số điện thoại hay đường link ở đây nhé." };
  const memory = await getMemory();
  if (memory && memory.notes.length >= MAX_NOTES && memory.notes.every((n) => n.by === "me"))
    return { ok: false, error: `Miu nhớ tối đa ${MAX_NOTES} điều. Bạn xóa bớt một điều rồi thêm nhé.` };
  return change((m) => ({ ...m, notes: addNotes(m.notes, [{ text: parsed.data, replaces: -1 }], "me", Date.now(), () => crypto.randomUUID()).notes }));
}
