import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOutToLanding } from "@/features/auth/actions";
import { Mascot } from "@/features/mascot/components/mascot";
import { lockedUntil } from "@/features/security/lib/lock-text";
import { getAccountLock } from "@/features/security/lib/watch";
import { Logo } from "@/features/shell/components/logo";
import { ThemeButton } from "@/shared/components/theme-toggle";
import { getUser } from "@/shared/supabase/server";
import { Button } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Tài khoản tạm khóa" };

const CONTACT = "hihi.admin6226@gmail.com";

export default async function LockedPage() {
  const user = await getUser();
  if (!user) redirect("/login");
  const lock = await getAccountLock();
  if (!lock) redirect("/home");
  return (
    <main className="bg-dots relative grid min-h-dvh place-items-center p-6">
      <div className="absolute right-4 top-4 z-10">
        <ThemeButton />
      </div>
      <div className="w-full max-w-md py-14">
        <div className="mb-8">
          <Logo />
        </div>
        <Mascot mood="sad" size={110} />
        <h1 className="mt-4 text-balance font-display text-3xl font-extrabold sm:text-4xl">Tài khoản đang tạm khóa</h1>
        <p className="mt-3 text-lg font-bold">Khóa {lockedUntil(lock.until)}.</p>
        <p className="mt-2 text-ink-soft">
          Thường là do tài khoản gửi quá nhiều yêu cầu trong thời gian ngắn. Điểm, từ vựng và lộ trình của bạn vẫn còn nguyên.
          {lock.until && " Hết giờ khóa, bạn tải lại trang là học tiếp được."}
        </p>
        <p className="mt-3 text-ink-soft">
          Nếu bạn nghĩ đây là nhầm lẫn, hãy gửi thư tới{" "}
          <a href={`mailto:${CONTACT}`} className="break-all font-bold text-pink-text underline underline-offset-4">
            {CONTACT}
          </a>
          {user.email && (
            <>
              {" "}
              từ địa chỉ <span className="break-all font-bold text-ink">{user.email}</span>
            </>
          )}
          .
        </p>
        <form action={signOutToLanding} className="mt-6">
          <Button type="submit" variant="secondary" className="w-full">
            Đăng xuất
          </Button>
        </form>
      </div>
    </main>
  );
}
