import "server-only";
import { cache } from "react";
import { z } from "zod";
import { createClient, getProfile } from "@/shared/supabase/server";

export const LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
export type Level = (typeof LEVELS)[number];

/** True when the signed-in user has the admin role. Cached per request. */
export const isAdmin = cache(async () => (await getProfile())?.role === "admin");

/** True when this device has entered the admin passcode (checked by the database). Cached per request. */
export const isAdminUnlocked = cache(async () => {
  if (!(await isAdmin())) return false;
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_admin");
  return data === true;
});

/**
 * Every admin action starts here: it re-checks the role and the passcode unlock on the server
 * (the UI hiding a button is cosmetic) and returns a client whose writes RLS also limits to admins.
 */
export async function requireAdmin() {
  const profile = await getProfile();
  if (profile?.role !== "admin") throw new AdminError("Bạn không có quyền quản trị.");
  if (!(await isAdminUnlocked())) throw new AdminError("Khu quản trị đang khóa. Hãy tải lại trang và nhập mật khẩu quản trị.");
  return { supabase: await createClient(), userId: profile.id };
}

export class AdminError extends Error {}

type Supa = Awaited<ReturnType<typeof createClient>>;

/** Appends one line to the admin audit trail. Failures are logged, never hidden from the caller's result. */
export async function audit(supabase: Supa, action: "create" | "update" | "delete" | "import" | "generate", entity: string, entityId: string | null, summary: string) {
  const { error } = await supabase.from("admin_audit").insert({ action, entity, entity_id: entityId, summary: summary.slice(0, 300) });
  if (error) console.error("[admin audit]", error.message);
}

/** URL-safe slug from a Vietnamese or English title. */
export function slugify(input: string, max = 60) {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/, "");
}

/** ISO timestamp n days ago. */
export function daysAgoIso(n: number) {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

const FIELD_VI: Record<string, string> = {
  slug: "Mã (slug)",
  title: "Tên",
  description: "Mô tả",
  summary: "Tóm tắt",
  body: "Nội dung",
  topic: "Chủ đề",
  level: "Trình độ",
  category: "Danh mục",
  url: "Link",
  lines: "Các câu",
  word: "Từ",
  meaning_vi: "Nghĩa",
};

/** The first problem in a form, in plain Vietnamese: "Mã (slug) dài quá, tối đa 60 ký tự." */
function describeInvalid(e: z.ZodError) {
  const issue = e.issues[0];
  const key = [...issue.path].reverse().find((p) => typeof p === "string") as string | undefined;
  const field = (key && FIELD_VI[key]) ?? key ?? "Dữ liệu";
  if (issue.code === "too_big") return `${field} dài quá, tối đa ${String(issue.maximum)} ký tự.`;
  if (issue.code === "too_small") return `${field} ngắn quá, cần ít nhất ${String(issue.minimum)} ký tự.`;
  return `${field} chưa hợp lệ.`;
}

export type ActionResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

/** Runs an admin action body and turns failures into a readable result instead of a crash. */
export async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof AdminError) return { ok: false, error: e.message };
    if (e instanceof z.ZodError) return { ok: false, error: describeInvalid(e) };
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[admin]", msg);
    if (/duplicate key/i.test(msg)) return { ok: false, error: "Đã tồn tại mục có cùng mã (slug/id). Hãy đổi tên khác." };
    if (/row-level security/i.test(msg)) return { ok: false, error: "Máy chủ từ chối: tài khoản không có quyền ghi." };
    return { ok: false, error: msg.slice(0, 200) };
  }
}
