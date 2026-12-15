import { describe, expect, it, vi } from "vitest";
import { hedge } from "./hedge";

const after = <T,>(ms: number, value: T) => () => new Promise<T>((r) => setTimeout(() => r(value), ms));
const failing = (msg: string) => () => Promise.reject(new Error(msg));

describe("hedge", () => {
  it("uses only the first attempt when it is quick", async () => {
    const second = vi.fn(after(1, "b"));
    expect(await hedge([after(5, "a"), second], { afterMs: 60 })).toBe("a");
    expect(second).not.toHaveBeenCalled();
  });
  it("lets a later attempt overtake a hanging one, and cancels the loser", async () => {
    let cancelled = false;
    const hang = (signal: AbortSignal) =>
      new Promise<string>(() => signal.addEventListener("abort", () => (cancelled = true)));
    expect(await hedge([hang, after(5, "b")], { afterMs: 10 })).toBe("b");
    expect(cancelled).toBe(true);
  });
  it("moves on at once after a failure", async () => {
    expect(await hedge([failing("503"), after(1, "b")], { afterMs: 60_000 })).toBe("b");
  });
  it("fails when all fail, and stops early on a final error", async () => {
    await expect(hedge([failing("x"), failing("y")], { afterMs: 10 })).rejects.toThrow("y");
    const second = vi.fn(after(1, "b"));
    await expect(hedge([failing("API key"), second], { afterMs: 10, shouldStop: () => true })).rejects.toThrow("API key");
    expect(second).not.toHaveBeenCalled();
  });
});
