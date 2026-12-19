import { unstable_rethrow } from "next/navigation";

/**
 * Waits for a server action that answers `{ ok, error }`. If the request itself fails (the server ran out
 * of time, the network dropped), that becomes an ordinary error to show, instead of taking the page down.
 */
export async function safeAction<T>(action: Promise<T>): Promise<T | { ok: false; error: string }> {
  try {
    return await action;
  } catch (e) {
    unstable_rethrow(e); // redirects must go through
    console.error("[action]", e);
    return { ok: false, error: "Máy chủ chưa trả lời được. Bạn kiểm tra mạng rồi thử lại sau một phút nhé." };
  }
}
