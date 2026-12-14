import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import type { Database, Tables } from "./database.types";

/** httpOnly cookie holding this device's admin unlock token (see admin_unlock in the DB). */
export const ADMIN_UNLOCK_COOKIE = "nl_admin_unlock";

export async function createClient() {
  const cookieStore = await cookies();
  const unlock = cookieStore.get(ADMIN_UNLOCK_COOKIE)?.value;
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      // The database checks this token in is_admin(), so admin access needs the passcode, not just the role.
      ...(unlock && /^[0-9a-f]{64}$/.test(unlock) ? { global: { headers: { "x-admin-unlock": unlock } } } : {}),
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component: the proxy refreshes the session instead.
          }
        },
      },
    },
  );
}

/**
 * The signed-in user, from the session JWT. getClaims verifies the token's signature
 * (locally with the project's published keys), so no round trip to Supabase Auth per page.
 * Data access is still enforced by RLS. Cached per request.
 */
export const getUser = cache(async (): Promise<{ id: string; email?: string } | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  return sub ? { id: sub, email: data.claims.email as string | undefined } : null;
});

export const getProfile = cache(async (): Promise<Tables<"profiles"> | null> => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return data;
});
