"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, getUser } from "@/shared/supabase/server";

export type ActivateState = { error: string } | undefined;

/** Checks the activation code the admin gave this learner, then opens the app. */
export async function activateAccount(_: ActivateState, form: FormData): Promise<ActivateState> {
  if (!(await getUser())) redirect("/login");
  const code = String(form.get("code") ?? "").trim().toLowerCase();
  if (!/^[a-z0-9]{6}$/.test(code)) return { error: "Mã kích hoạt gồm đúng 6 ký tự, chỉ có chữ cái và số." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("activate_account", { p_code: code });
  if (error) {
    console.error("[activation]", error.message);
    return { error: "Chưa kiểm tra được mã, bạn thử lại nhé." };
  }
  if (data === "locked") return { error: "Bạn nhập sai quá 5 lần. Đợi 15 phút rồi thử lại nhé." };
  if (data === "expired") return { error: "Mã này đã quá hạn 7 ngày. Bạn xin quản trị viên mã mới nhé." };
  if (data !== "ok") return { error: "Mã chưa đúng. Mã này chỉ dùng được cho đúng tài khoản của bạn." };
  revalidatePath("/", "layout");
  redirect("/home?welcome=1");
}
