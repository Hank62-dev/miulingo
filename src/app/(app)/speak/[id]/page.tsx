import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getScenario } from "@/lib/scenarios-db";
import { hasGemini } from "@/lib/gemini";
import { ClientOnly } from "@/components/client-only";
import { SpeakingRoom } from "@/components/speak/speaking-room";

export async function generateMetadata({ params }: PageProps<"/speak/[id]">): Promise<Metadata> {
  return { title: (await getScenario((await params).id))?.title ?? "Luyện nói AI" };
}

export default async function SpeakScenarioPage({ params }: PageProps<"/speak/[id]">) {
  const scenario = await getScenario((await params).id);
  if (!scenario) notFound();
  return (
    <ClientOnly fallback={<div className="mx-auto h-[70vh] max-w-5xl animate-pulse rounded-[1.25rem] bg-surface-2" aria-busy="true" />}>
      <SpeakingRoom scenario={scenario} aiReady={hasGemini()} />
    </ClientOnly>
  );
}
