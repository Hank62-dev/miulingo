import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getScenario } from "@/lib/scenarios-db";
import { hasGemini } from "@/lib/gemini";
import { ClientOnly } from "@/components/client-only";
import { SpeakingRoom } from "@/components/speak/speaking-room";
import { SpeakRoomSkeleton } from "@/components/speak/room-skeleton";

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
