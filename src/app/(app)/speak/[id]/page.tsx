import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getScenario } from "@/features/speak/lib/scenarios-db";
import { hasGemini } from "@/shared/ai/gemini";
import { ClientOnly } from "@/shared/components/client-only";
import { SpeakingRoom } from "@/features/speak/components/speaking-room";
import { SpeakRoomSkeleton } from "@/features/speak/components/room-skeleton";

export async function generateMetadata({ params }: PageProps<"/speak/[id]">): Promise<Metadata> {
  return { title: (await getScenario((await params).id))?.title ?? "Luyện nói AI" };
}

export default async function SpeakScenarioPage({ params }: PageProps<"/speak/[id]">) {
  const scenario = await getScenario((await params).id);
  if (!scenario) notFound();
  return (
    <ClientOnly fallback={<SpeakRoomSkeleton />}>
      <SpeakingRoom scenario={scenario} aiReady={hasGemini()} />
    </ClientOnly>
  );
}
