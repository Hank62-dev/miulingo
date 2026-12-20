"use server";

import { z } from "zod";
import { REMINDER_TIMES } from "@/features/reminders/lib/message";
import { createClient } from "@/shared/supabase/server";

const Endpoint = z.url().max(1000);
const State = z.object({ at: z.string().nullable(), here: z.boolean(), key: z.string().nullable() });
export type ReminderState = z.infer<typeof State>;

/** The learner's reminder and whether this browser gets it; null when it cannot be read. */
export async function getReminder(endpoint: string | null): Promise<ReminderState | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_reminder", endpoint ? { p_endpoint: endpoint.slice(0, 1000) } : {});
  if (error) console.error("[reminders] not read", error.message);
  const parsed = State.safeParse(data);
  return parsed.success ? parsed.data : null;
}

const Save = z.object({ at: z.enum(REMINDER_TIMES), endpoint: Endpoint, p256dh: z.string().max(100), auth: z.string().max(40) });

export async function saveReminder(input: z.input<typeof Save>): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = Save.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Trình duyệt này chưa dùng được nhắc học." };
  const { at, endpoint, p256dh, auth } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_reminder", { p_at: at, p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth });
  if (!error) return { ok: true };
  console.error("[reminders] not saved", new URL(endpoint).host, error.message);
  return { ok: false, error: "Chưa lưu được giờ nhắc. Bạn thử lại sau một phút nhé." };
}

export async function stopReminder(endpoint: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!Endpoint.safeParse(endpoint).success) return { ok: false, error: "Chưa tắt được nhắc học." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("stop_reminder", { p_endpoint: endpoint });
  return error ? { ok: false, error: "Chưa tắt được nhắc học. Bạn thử lại nhé." } : { ok: true };
}
