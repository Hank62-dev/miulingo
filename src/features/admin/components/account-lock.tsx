"use client";

import { useState } from "react";
import { Lock, LockOpen } from "lucide-react";
import { lockAccount, unlockAccount } from "@/features/admin/security-actions";
import { lockedUntil, type AccountLock } from "@/features/security/lib/lock-text";
import { useConfirm } from "@/shared/ui/confirm-dialog";
import { Btn, Select, useAdminAction } from "./ui";

export function UnlockButton({ userId, name }: { userId: string; name: string }) {
  const { pending, exec } = useAdminAction();
  return (
    <Btn size="sm" busy={pending} aria-label={`Mở khóa ${name}`} onClick={() => exec(() => unlockAccount(userId), `Đã mở khóa ${name}.`)}>
      {!pending && <LockOpen className="h-4 w-4" />} Mở khóa
    </Btn>
  );
}

/** On a learner's page: how the account stands, and the switch. */
export function AccountLockControl({ userId, name, lock }: { userId: string; name: string; lock: (AccountLock & { auto: boolean }) | null }) {
  const { pending, exec } = useAdminAction();
  const confirm = useConfirm();
  const [length, setLength] = useState("24");
  if (lock)
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-danger px-4 py-3">
        <p className="text-sm font-bold">
          Đang khóa {lockedUntil(lock.until)}
          <span className="block font-semibold text-ink-soft">{lock.auto ? "Tự khóa vì gửi quá nhiều yêu cầu" : "Do quản trị viên khóa"}</span>
        </p>
        <UnlockButton userId={userId} name={name} />
      </div>
    );
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={length}
        onChange={(e) => setLength(e.target.value)}
        aria-label="Khóa trong bao lâu"
        style={{ width: "auto" }}
        options={[
          { value: "24", label: "24 giờ" },
          { value: "168", label: "7 ngày" },
          { value: "", label: "Tới khi tôi mở lại" },
        ]}
      />
      <Btn
        tone="danger"
        busy={pending}
        onClick={async () => {
          const ok = await confirm({
            title: `Khóa tài khoản ${name}?`,
            description: "Người này sẽ không học được cho tới khi hết khóa. Điểm và tiến độ vẫn giữ nguyên.",
            confirmLabel: "Khóa",
            tone: "danger",
          });
          if (ok) exec(() => lockAccount(userId, length === "24" ? 24 : length === "168" ? 168 : null), `Đã khóa ${name}.`);
        }}
      >
        {!pending && <Lock className="h-4 w-4" />} Khóa tài khoản
      </Btn>
    </div>
  );
}
