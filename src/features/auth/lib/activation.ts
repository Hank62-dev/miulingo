import "server-only";
import { cache } from "react";
import { createClient } from "@/shared/supabase/server";

/**
 * True when the signed-in account still has to enter its activation code. Cached per request.
 * The database enforces this too (restrictive policies), so this only decides which page to show.
 */
export const needsActivation = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("needs_activation");
  if (error) console.error("[activation]", error.message);
  return data === true;
});
