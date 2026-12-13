import { redirect } from "next/navigation";
import { getUserStats } from "@/lib/data";
import { Sidebar, MobileNav } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { MascotDock } from "@/components/layout/mascot-dock";
import { RewardOverlay } from "@/components/layout/reward-overlay";
import { StoreHydrator } from "@/components/layout/store-hydrator";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await getUserStats();
  if (!user) redirect("/login");

  return (
    <StoreHydrator user={user}>
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="bg-dots flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 overflow-x-clip px-4 pb-28 pt-6 lg:px-8 lg:pb-12">{children}</main>
      </div>
      <MobileNav />
      <MascotDock />
      <RewardOverlay />
    </div>
    </StoreHydrator>
  );
}
