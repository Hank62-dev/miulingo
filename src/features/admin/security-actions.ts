"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AdminError, audit, requireAdmin, run } from "@/features/admin/lib/admin";

const Hours = z.union([z.literal(24), z.literal(168), z.null()]);
const LENGTH = { 24: "24 giờ", 168: "7 ngày" } as const;

/** Locks a learner's account. hours null: until it is opened again. */
export async function lockAccount(userId: string, hours: 24 | 168 | null) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const id = z.uuid().parse(userId);
    const h = Hours.parse(hours);
    const { error } = await supabase.rpc("admin_lock_account", h === null ? { p_user: id } : { p_user: id, p_hours: h });
    if (error && /cannot_lock_admin/.test(error.message)) throw new AdminError("Không khóa được tài khoản quản trị.");
    if (error) throw error;
    await audit(supabase, "update", "account", id, h === null ? "khóa tới khi mở lại" : `khóa ${LENGTH[h]}`);
    revalidatePath("/admin", "layout");
  });
}

/** Opens an account and forgets its earlier floods, so the next one starts from 15 minutes again. */
export async function unlockAccount(userId: string) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const id = z.uuid().parse(userId);
    const { error } = await supabase.rpc("admin_unlock_account", { p_user: id });
    if (error) throw error;
    await audit(supabase, "update", "account", id, "mở khóa");
    revalidatePath("/admin", "layout");
  });
}

export async function markSecuritySeen() {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.rpc("admin_security_seen");
    if (error) throw error;
    revalidatePath("/admin", "layout");
  });
}

/** Saves the Discord webhook, or turns alerts off when empty. The address itself is never sent back to the browser. */
export async function setDiscordWebhook(url: string) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const address = z.string().trim().max(300).parse(url);
    if (address && !/^https:\/\/(discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(address))
      throw new AdminError("Link chưa đúng. Link webhook bắt đầu bằng https://discord.com/api/webhooks/");
    const { error } = await supabase.rpc("admin_set_discord", { p_url: address });
    if (error) throw error;
    await audit(supabase, "update", "security_alerts", null, address ? "bật" : "tắt");
    revalidatePath("/admin", "layout");
  });
}
