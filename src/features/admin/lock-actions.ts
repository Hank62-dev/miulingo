"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { isAdmin } from "@/features/admin/lib/admin";
import { ADMIN_UNLOCK_COOKIE, createClient } from "@/shared/supabase/server";

export type UnlockState = { error?: string } | undefined;

/** Checks the admin passcode in the database and keeps the returned token in an httpOnly cookie for 12 hours. */
export async function unlockAdmin(_prev: UnlockState, form: FormData): Promise<UnlockState> {
  if (!(await isAdmin())) return { error: "Bạn không có quyền quản trị." };
  const passcode = String(form.get("passcode") ?? "");
  if (!passcode) return { error: "Hãy nhập mật khẩu quản trị." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_unlock", { passcode });
  if (error) {
    if (/too_many_attempts/.test(error.message)) return { error: "Sai quá 5 lần. Hãy thử lại sau 15 phút." };
    console.error("[admin unlock]", error.message);
    return { error: "Không mở khóa được, hãy thử lại." };
  }
  if (!data) return { error: "Mật khẩu chưa đúng." };
  (await cookies()).set(ADMIN_UNLOCK_COOKIE, data, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 12 * 60 * 60,
  });
  revalidatePath("/admin", "layout");
  return undefined;
}

/** Locks the admin area on this device again. */
export async function lockAdmin() {
  const supabase = await createClient();
  await supabase.rpc("admin_lock");
  (await cookies()).delete(ADMIN_UNLOCK_COOKIE);
  // Re-render every admin page and drop any prefetched copies, so the lock screen shows at once.
  revalidatePath("/admin", "layout");
}
