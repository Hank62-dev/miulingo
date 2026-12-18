"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Mascot } from "@/features/mascot/components/mascot";
import { useUser } from "@/features/shell/components/store-hydrator";
import { FREE_TALK_ID } from "@/features/speak/lib/scene";

/** The way into free talk: Miu standing beside the last thing that was said between you. */
export function FreeTalkCard({ title, line, talked }: { title: string; line: { role: "ai" | "user"; en: string }; talked: boolean }) {
  const mascot = useUser()?.mascot;
  return (
    <Link href={`/speak/${FREE_TALK_ID}`} className="group relative flex items-center gap-4 rounded-[2rem] bg-pink-soft py-5 pl-5 pr-4 sm:gap-8 sm:pl-12 sm:pr-8">
      {/* Whole, with room on the left for the pet that stands beside it */}
      <span className="block shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-1">
        <Mascot mood="wave" config={mascot} size={150} className="max-sm:!h-[110px] max-sm:!w-[92px]" />
      </span>
      <span className="min-w-0 flex-1">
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
