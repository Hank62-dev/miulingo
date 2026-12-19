import { redirect } from "next/navigation";
import { needsActivation } from "@/features/auth/lib/activation";
import { getAccountLock } from "@/features/security/lib/watch";
import { getUserStats } from "@/features/profile/lib/user-stats";
import { Sidebar, MobileNav } from "@/features/shell/components/sidebar";
import { Topbar } from "@/features/shell/components/topbar";
import { MascotDock } from "@/features/shell/components/mascot-dock";
import { RewardOverlay } from "@/features/shell/components/reward-overlay";
import { StoreHydrator } from "@/features/shell/components/store-hydrator";
import { AppRefresh } from "@/features/shell/components/app-refresh";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [user, waiting, lock] = await Promise.all([getUserStats(), needsActivation(), getAccountLock()]);
  if (!user) redirect("/login");
  if (lock) redirect("/tam-khoa");
  if (waiting) redirect("/kich-hoat");

  return (
    <StoreHydrator user={user}>
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="app-canvas flex min-w-0 flex-1 flex-col overflow-x-clip">
        <Topbar />
        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 pb-28 pt-6 lg:px-8 lg:pb-12">{children}</main>
      </div>
      <MobileNav />
      <MascotDock />
      <RewardOverlay />
      <AppRefresh />
    </div>
    </StoreHydrator>
  );
}
