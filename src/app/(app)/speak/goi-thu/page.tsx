import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LiveCall } from "@/features/speak/components/live-call";
import { SpeakRoomSkeleton } from "@/features/speak/components/room-skeleton";
import { LIVE_SCENARIO } from "@/features/speak/lib/live";
import { getScenario } from "@/features/speak/lib/scenarios-db";
import { hasGemini } from "@/shared/ai/gemini";
import { ClientOnly } from "@/shared/components/client-only";

export const metadata: Metadata = { title: "Gọi trực tiếp (thử)" };

export default async function LiveCallPage() {
  const scenario = await getScenario(LIVE_SCENARIO);
  if (!scenario) notFound();
  return (
    <ClientOnly fallback={<SpeakRoomSkeleton />}>
      <LiveCall scenario={scenario} aiReady={hasGemini()} />
    </ClientOnly>
  );
}
