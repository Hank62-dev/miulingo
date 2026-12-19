"use client";

import { useState } from "react";
import { emojiUrl } from "@/shared/lib/emoji";
import { cn } from "@/shared/lib/utils";

/** The picture for a deck, scenario or dialogue icon (stored as an emoji). Falls back to the plain character. */
export function ArtIcon({ emoji, alt = "", className }: { emoji: string; alt?: string; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!emoji || failed === emoji)
    return (
      <span aria-hidden={!alt} className={cn("inline-grid place-items-center leading-none", className)}>
        {emoji}
      </span>
    );
  return (
    // A plain <img>: these are small vector files, next/image would only add a round trip.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={emojiUrl(emoji)} alt={alt} loading="lazy" decoding="async" draggable={false} onError={() => setFailed(emoji)} className={cn("inline-block object-contain", className)} />
  );
}
