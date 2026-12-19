import { describe, expect, it, vi } from "vitest";
import { safeAction } from "./safe-action";

describe("safeAction", () => {
  it("passes answers through and turns a failed request into an error to show", async () => {
    expect(await safeAction(Promise.resolve({ ok: true as const }))).toEqual({ ok: true });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await safeAction(Promise.reject(new Error("504")))).toMatchObject({ ok: false, error: expect.stringContaining("thử lại") });
    log.mockRestore();
  });
});
