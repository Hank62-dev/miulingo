import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getScenario, getThread } from "@/features/speak/lib/scenarios-db";
import { hasGemini } from "@/shared/ai/gemini";
import { ClientOnly } from "@/shared/components/client-only";
import { ChatRoom } from "@/features/speak/components/chat-room";
import { SpeakRoomSkeleton } from "@/features/speak/components/room-skeleton";

export async function generateMetadata({ params }: PageProps<"/speak/[id]">): Promise<Metadata> {
  return { title: (await getScenario((await params).id))?.title ?? "Luyện nói AI" };
}

export default async function SpeakScenarioPage({ params }: PageProps<"/speak/[id]">) {
  const { id } = await params;
  const [scenario, thread] = await Promise.all([getScenario(id), getThread(id)]);
  if (!scenario) notFound();
  return (
    <ClientOnly fallback={<SpeakRoomSkeleton />}>
      <ChatRoom scenario={scenario} thread={thread} aiReady={hasGemini()} />
    </ClientOnly>
  );
}
