"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/shared/supabase/server";
import { safeNext } from "@/shared/lib/utils";

/** sentTo: the address a confirmation email just went to (sign-up without an instant session). */
export type AuthState = { error?: string; message?: string; sentTo?: string } | undefined;

async function siteUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
}

const Credentials = z.object({
  email: z.email("Email chưa đúng định dạng"),
  password: z.string().min(6, "Mật khẩu cần ít nhất 6 ký tự").max(72),
});

const ERRORS: Record<string, string> = {
  "Invalid login credentials": "Email hoặc mật khẩu chưa đúng",
  "Email not confirmed": "Bạn chưa xác nhận email. Hãy mở hộp thư để kích hoạt tài khoản.",
  "User already registered": "Email này đã có tài khoản, hãy đăng nhập nhé",
};

function vi(message: string) {
  if (/rate limit/i.test(message)) return "Bạn thao tác hơi nhanh, đợi một chút rồi thử lại nhé";
  if (/sending (confirmation|recovery|magic link)? ?email/i.test(message)) return "Miu chưa gửi được email tới địa chỉ này. Thử lại sau, hoặc tiếp tục với Google nhé";
  return ERRORS[message] ?? message;
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = Credentials.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: vi(error.message) };
  // Pages are kept in the browser for 30s; never show one account's pages to the next.
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next") as string | null));
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = Credentials.extend({
    name: z.string().trim().min(1, "Hãy cho Miu biết tên của bạn").max(50),
  }).safeParse({ email: form.get("email"), password: form.get("password"), name: form.get("name") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.name },
      emailRedirectTo: `${await siteUrl()}/auth/confirm`,
    },
  });
  if (error) return { error: vi(error.message) };
  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/home");
  }
  return { sentTo: parsed.data.email };
}

/** Sends the sign-up confirmation email again. */
export async function resendConfirmation(email: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = z.email().safeParse(email);
  if (!parsed.success) return { ok: false, error: "Email chưa đúng định dạng" };
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data,
    options: { emailRedirectTo: `${await siteUrl()}/auth/confirm` },
  });
  return error ? { ok: false, error: vi(error.message) } : { ok: true };
}

export async function signInWithGoogle(form: FormData) {
  const supabase = await createClient();
  const next = safeNext(form.get("next") as string | null);
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await siteUrl()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect(`/login?error=${encodeURIComponent("Chưa đăng nhập được bằng Google. Hãy thử email nhé.")}`);
  redirect(data.url);
}

async function endSession() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
}

export async function signOut() {
  await endSession();
  redirect("/login");
}

/** Leaves for the landing page. It needs signing out: a signed-in visitor of "/" is sent into the app. */
export async function signOutToLanding() {
  await endSession();
  redirect("/");
}
