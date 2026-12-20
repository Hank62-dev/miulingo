import "server-only";
import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { reminderMessage } from "@/features/reminders/lib/message";
import { makePushKeys, sendPush } from "@/features/reminders/lib/web-push";
import type { Database } from "@/shared/supabase/database.types";

const Claim = z.object({
  public_key: z.string().nullable(),
  private_key: z.string().nullable(),
  due: z.array(z.object({ endpoint: z.url(), p256dh: z.string(), auth: z.string(), streak: z.number(), cards: z.number(), mistakes: z.number() })),
});

/** Called by the database when reminders are due. The secret it sends is checked by the database itself. */
export async function handleReminders(request: NextRequest) {
  const secret = request.headers.get("authorization")?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
  if (!secret) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const supabase = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.rpc("claim_reminders", { p_secret: secret });
  if (error) {
    const refused = error.code === "42501";
    if (!refused) console.error("[reminders] not claimed", error.message);
    return NextResponse.json({ error: refused ? "forbidden" : "unavailable" }, { status: refused ? 403 : 502 });
  }
  const { public_key, private_key, due } = Claim.parse(data);
  if (!public_key || !private_key) {
    const keys = makePushKeys();
    const { error: lost } = await supabase.rpc("set_push_keys", { p_secret: secret, p_public: keys.publicKey, p_private: keys.privateKey });
    if (lost) console.error("[reminders] keys not kept", lost.message);
    return NextResponse.json({ ready: !lost });
  }

  const keys = { publicKey: public_key, privateKey: private_key };
  const contact = request.nextUrl.origin;
  const results = await Promise.all(due.map(async (d) => ({ endpoint: d.endpoint, result: await sendPush(d, JSON.stringify(reminderMessage(d)), keys, contact) })));
  const gone = results.filter((r) => r.result === "gone").map((r) => r.endpoint);
  if (gone.length) await supabase.rpc("drop_push_devices", { p_secret: secret, p_endpoints: gone });
  const sent = results.filter((r) => r.result === "sent").length;
  console.info(`[reminders] ${sent}/${results.length} sent, ${gone.length} gone`);
  return NextResponse.json({ sent, gone: gone.length, failed: results.length - sent - gone.length });
}
