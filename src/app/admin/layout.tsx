import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAdmin, isAdminUnlocked } from "@/features/admin/lib/admin";
import { AdminLock } from "@/features/admin/components/admin-lock";
import { getUserStats } from "@/features/profile/lib/user-stats";
import { StoreHydrator } from "@/features/shell/components/store-hydrator";
import { AdminNav } from "@/features/admin/components/admin-nav";
import { ToastProvider } from "@/features/admin/components/ui";
import { createClient } from "@/shared/supabase/server";

export const metadata: Metadata = { title: { template: "%s · Quản trị MiuLingo", default: "Quản trị" }, robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const [admin, user] = await Promise.all([isAdmin(), getUserStats()]);
  // Not "forbidden": a learner should not even learn that this area exists.
  if (!admin || !user) notFound();
  if (!(await isAdminUnlocked())) return <AdminLock />;
  const supabase = await createClient();
  const [{ count: pendingDrafts }, { data: alerts }] = await Promise.all([
    supabase.from("content_drafts").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.rpc("admin_security_unseen"),
  ]);
  return (
    <StoreHydrator user={user}>
      <ToastProvider>
        <div className="min-h-dvh lg:flex">
          <AdminNav pendingDrafts={pendingDrafts ?? 0} alerts={alerts ?? 0} />
          <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 pb-16 pt-5 lg:px-8 lg:pt-8">{children}</main>
        </div>
      </ToastProvider>
    </StoreHydrator>
  );
}
