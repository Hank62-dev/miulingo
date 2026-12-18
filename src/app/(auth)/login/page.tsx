import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/features/auth/components/login-form";
import { LoginHero } from "@/features/auth/components/login-hero";
import { ThemeButton } from "@/shared/components/theme-toggle";
import { Logo } from "@/features/shell/components/logo";

export const metadata: Metadata = { title: "Đăng nhập" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/home";
  const error = typeof sp.error === "string" ? sp.error : undefined;
  const mode = sp.mode === "signup" ? "signup" : "signin";

  return (
    <main className="bg-dots relative grid min-h-dvh lg:grid-cols-2">
      <div className="absolute right-4 top-4 z-10">
        <ThemeButton />
      </div>
      <LoginHero />
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 inline-block lg:hidden">
            <Logo />
          </Link>
          <LoginForm next={next} initialError={error} initialMode={mode} />
        </div>
      </section>
    </main>
  );
}

