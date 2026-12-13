/**
 * Instant skeleton while a tab's data loads. Prefetched with links, so tapping a tab
 * responds immediately instead of waiting for the server.
 */
export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Đang tải">
      <div className="card relative overflow-hidden bg-gradient-to-br from-[#ffe1ec] via-[#fff1f5] to-[#efe6ff] p-6 dark:from-[#3a1f2c] dark:via-[#26202b] dark:to-[#2a2440] sm:p-8">
        <div className="flex items-center gap-6">
          <div className="flex-1 space-y-3">
            <Bar className="h-7 w-32 rounded-full" />
            <Bar className="h-10 w-3/4" />
            <Bar className="h-4 w-full max-w-md" />
            <div className="flex gap-2 pt-2">
              <Bar className="h-9 w-24 rounded-full" />
              <Bar className="h-9 w-28 rounded-full" />
            </div>
          </div>
          <div className="hidden h-40 w-36 animate-pulse rounded-[40%] bg-white/70 dark:bg-white/10 sm:block" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card space-y-3 p-5">
            <Bar className="h-24 w-full rounded-2xl" />
            <Bar className="h-5 w-2/3" />
            <Bar className="h-4 w-full" />
            <Bar className="h-3 w-full rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Bar({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-xl bg-ink/10 ${className}`} />;
}
