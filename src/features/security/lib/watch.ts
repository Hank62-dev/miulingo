import "server-only";
import { cache } from "react";
import { NextResponse } from "next/server";
import { createClient } from "@/shared/supabase/server";
import { lockedUntil, type AccountLock } from "./lock-text";

/** This account's lock, or null when it is open. Cached per request. The database enforces it too. */
export const getAccountLock = cache(async (): Promise<AccountLock | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_account_lock");
  if (error) console.error("[security]", error.message);
  return (data as AccountLock | null) ?? null;
});

/**
 * Counts one signed-in API request. Returns the response to send when the account is locked, else null.
 * It never throws: if counting fails the request goes on, and the database still refuses locked accounts.
 */
export async function watchRequest(request: Request, route: "speak" | "live" | "review" | "dictionary"): Promise<NextResponse | null> {
  try {
    const supabase = await createClient();
    const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
    const { data, error } = await supabase.rpc("note_api_hit", { p_route: route, p_ip: ip });
    if (error) throw new Error(error.message);
    if (!data) return null;
    return NextResponse.json({ error: `Tài khoản đang tạm khóa ${lockedUntil((data as AccountLock).until)}.` }, { status: 403 });
  } catch (e) {
    console.error("[security] not counted:", e instanceof Error ? e.message : e);
    return null;
  }
}
