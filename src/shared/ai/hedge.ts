/**
 * Runs attempts side by side with a head start: the next one begins when the previous has not answered
 * within `afterMs`, or at once when one fails. The first success wins and the rest are cancelled.
 */
export function hedge<T>(
  attempts: ((signal: AbortSignal) => Promise<T>)[],
  opts: { afterMs: number; shouldStop?: (e: unknown) => boolean },
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const cancel = new AbortController();
    let next = 0;
    let running = 0;
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const finish = (end: () => void) => {
      settled = true;
      clearTimeout(timer);
      end();
      cancel.abort();
    };
    const launch = () => {
      clearTimeout(timer);
      if (settled || next >= attempts.length) return;
      const attempt = attempts[next++];
      running++;
      timer = setTimeout(launch, opts.afterMs);
      attempt(cancel.signal).then(
        (value) => {
          if (!settled) finish(() => resolve(value));
        },
        (e) => {
          running--;
          if (settled) return;
          if (opts.shouldStop?.(e) || (running === 0 && next >= attempts.length)) finish(() => reject(e));
          else launch();
        },
      );
    };
    if (attempts.length === 0) reject(new Error("no model available"));
    else launch();
  });
}
