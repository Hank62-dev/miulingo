"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit, requireAdmin, run } from "@/features/admin/lib/admin";

/** Turns the activation-code requirement for new accounts on or off. */
export async function setActivationRequired(required: boolean) {
  return run(async () => {
    const { supabase } = await requireAdmin();
    const on = z.boolean().parse(required);
    const { error } = await supabase.rpc("admin_set_activation_required", { p_required: on });
    if (error) throw error;
    await audit(supabase, "update", "activation", null, on ? "bật" : "tắt");
    revalidatePath("/admin", "layout");
  });
}
