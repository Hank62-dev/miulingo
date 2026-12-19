export type SecurityEvent = {
  id: number;
  user_id: string;
  display_name: string | null;
  email: string | null;
  kind: "burst" | "quota" | "activation_guess" | "admin_guess";
  level: number;
  hits: number;
  ip: string;
  last_at: string;
  seen: boolean;
};

export type SecurityReport = {
  hours: { at: string; hits: number; blocked: number }[];
  accounts: { user_id: string; display_name: string | null; email: string | null; admin: boolean; hits: number; blocked: number; peak: number }[];
  ips: { ip: string; hits: number; accounts: number }[];
  locks: { user_id: string; display_name: string | null; email: string | null; until: string | null; auto: boolean; created_at: string }[];
  events: SecurityEvent[];
  discord: boolean;
};

const PENALTY = ["Không khóa vì là tài khoản quản trị", "Đã khóa 15 phút", "Tái phạm, đã khóa 24 giờ", "Tái phạm lần 3, khóa tới khi bạn mở"];

/** What happened, and what was done about it, in plain words. */
export function eventText(e: Pick<SecurityEvent, "kind" | "level" | "hits">): { what: string; done: string } {
  switch (e.kind) {
    case "burst":
      return { what: `Gửi ${e.hits} yêu cầu trong một phút`, done: PENALTY[e.level] ?? "" };
    case "quota":
      return { what: `Hết lượt AI mà vẫn thử tiếp ${e.hits} lần`, done: "Chỉ ghi nhận" };
    case "activation_guess":
      return { what: `Nhập sai mã kích hoạt ${e.hits} lần`, done: "Phải chờ 15 phút mới nhập tiếp được" };
    case "admin_guess":
      return { what: `Nhập sai mật khẩu quản trị ${e.hits} lần`, done: "Phải chờ 15 phút. Nếu không phải bạn, hãy đổi mật khẩu tài khoản ngay" };
  }
}
