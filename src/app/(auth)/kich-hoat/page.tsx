import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { signOutToLanding } from "@/features/auth/actions";
import { ActivationForm } from "@/features/auth/components/activation-form";
import { needsActivation } from "@/features/auth/lib/activation";
import { Logo } from "@/features/shell/components/logo";
import { ThemeButton } from "@/shared/components/theme-toggle";
import { getUser } from "@/shared/supabase/server";

export const metadata: Metadata = { title: "Kích hoạt tài khoản" };

export default async function ActivationPage() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (!(await needsActivation())) redirect("/home");
  return (
    <main className="bg-dots relative grid min-h-dvh place-items-center p-6">
      <form action={signOutToLanding} className="absolute left-4 top-4 z-10">
        <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-2xl border-2 border-line bg-surface px-4 font-display font-bold hover:text-pink-text">
          <ArrowLeft className="h-5 w-5" aria-hidden /> Về trang chủ
        </button>
      </form>
      <div className="absolute right-4 top-4 z-10">
        <ThemeButton />
      </div>
      <div className="w-full max-w-md py-14">
        <div className="mb-8">
          <Logo />
        </div>
        <ActivationForm email={user.email} />
      </div>
    </main>
  );
}
