export type AccountLock = { until: string | null };

const when = (iso: string) => new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "numeric", month: "numeric" });

/** "đến 14:30 20/12" or, with no end, "cho tới khi quản trị viên mở lại". */
export const lockedUntil = (until: string | null) => (until ? `đến ${when(until)}` : "cho tới khi quản trị viên mở lại");
