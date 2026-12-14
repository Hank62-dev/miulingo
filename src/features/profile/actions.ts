"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getUser } from "@/shared/supabase/server";

export type ProfileState = { ok?: boolean; error?: string };

const ProfileInput = z.object({
  displayName: z.string().trim().min(2, "Tên cần ít nhất 2 ký tự").max(30, "Tên tối đa 30 ký tự"),
  dailyGoal: z.coerce.number().int().refine((n) => [20, 50, 100, 150].includes(n), "Mục tiêu không hợp lệ"),
});

export async function updateProfile(_: ProfileState, formData: FormData): Promise<ProfileState> {
  const parsed = ProfileInput.safeParse({ displayName: formData.get("displayName"), dailyGoal: formData.get("dailyGoal") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const user = await getUser();
  if (!user) return { error: "Bạn cần đăng nhập lại." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName, daily_goal_xp: parsed.data.dailyGoal })
    .eq("id", user.id);
  if (error) return { error: "Không lưu được, thử lại nhé." };
  revalidatePath("/", "layout");
  return { ok: true };
}
