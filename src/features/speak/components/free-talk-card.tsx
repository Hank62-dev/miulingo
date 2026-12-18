"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Mascot } from "@/features/mascot/components/mascot";
import { useUser } from "@/features/shell/components/store-hydrator";
import { FREE_TALK_ID } from "@/features/speak/lib/scene";

/** The way into free talk: Miu leaning in with the last thing that was said between you. */
export function FreeTalkCard({ title, line, talked }: { title: string; line: { role: "ai" | "user"; en: string }; talked: boolean }) {
  const mascot = useUser()?.mascot;
  return (
    <Link href={`/speak/${FREE_TALK_ID}`} className="group relative flex items-end gap-3 overflow-hidden rounded-[2rem] bg-pink-soft pl-3 pr-4 sm:gap-6 sm:pl-8 sm:pr-8">
      {/* Cut off by the card's edge, as if popping up from below it */}
      <span className="-mb-10 mt-5 block shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-2 sm:-mb-14">
        <Mascot mood="wave" config={mascot} size={150} groundShadow={false} className="max-sm:!h-[132px] max-sm:!w-[112px]" />
      </span>
      <span className="min-w-0 flex-1 self-center py-5">
        <span className="block font-display text-xl font-extrabold leading-tight sm:text-2xl">{title}</span>
        <span className="mt-1 block text-sm font-semibold text-ink-soft sm:text-base">Không chủ đề, không nhiệm vụ. Muốn nói gì thì nói, như hai người bạn.</span>
        <span className="mt-3 flex items-center gap-3">
          <span className="min-w-0 rounded-2xl rounded-bl-md bg-surface-solid px-3.5 py-2 text-sm font-semibold">
            <span className="line-clamp-2">
              {line.role === "user" && "Bạn: "}
              {line.en}
            </span>
          </span>
          <span className="grid h-11 w-11 shrink-0 place-items-center max-sm:hidden rounded-full bg-pink text-white transition-transform group-hover:translate-x-1" title={talked ? "Nói tiếp" : "Bắt đầu"}>
            <ArrowRight className="h-5 w-5" aria-hidden />
            <span className="sr-only">{talked ? "Nói tiếp" : "Bắt đầu"}</span>
          </span>
        </span>
      </span>
    </Link>
  );
}
