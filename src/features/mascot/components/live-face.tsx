"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { MascotArt } from "@/features/mascot/lib/mascot-data";
import { eyePatch, mouthPatch, warp, type Patch } from "@/features/mascot/lib/face-warp";

/** Read on every frame: how open the mouth is (0 shut, 1 as painted, up to about 1.25). */
export type FaceState = { mouth: number };

const BLINK_MS = 190;

/** Laid exactly over the illustration: redraws only the mouth and the eyes, so Miu talks and blinks. */
export function LiveFace({ art, face }: { art: MascotArt; face: RefObject<FaceState> }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g) return;
    let raf = 0;
    let gone = false;
    const img = new window.Image();
    img.src = art.src;
    void img.decode().then(
      () => {
        if (gone) return;
        const page = document.createElement("canvas");
        page.width = art.w;
        page.height = art.h;
        const p = page.getContext("2d", { willReadFrequently: true });
        if (!p) return;
        p.drawImage(img, 0, 0, art.w, art.h);
        const part = (patch: Patch) => {
          const src = p.getImageData(patch.x, patch.y, patch.w, patch.h);
          const out = new ImageData(patch.w, patch.h);
          let last = -1;
          return (amount: number) => {
            if (Math.abs(amount - last) < 0.015) return;
            last = amount;
            warp(patch, amount, src.data, out.data);
            g.putImageData(out, patch.x, patch.y);
          };
        };
        const mouth = part(mouthPatch(art.face.mouth));
        const eyes = art.face.eyes.map((e) => part(eyePatch(e)));
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let open = 0;
        let blinkAt = performance.now() + 1500;
        const frame = (now: number) => {
          raf = requestAnimationFrame(frame);
          // Opens fast and closes a little slower, like a real mouth.
          const want = face.current.mouth;
          open += (want - open) * (want > open ? 0.55 : 0.3);
          mouth(open);
          if (now > blinkAt + BLINK_MS) blinkAt = now + (Math.random() < 0.18 ? 120 : 2200 + Math.random() * 3200);
          const t = (now - blinkAt) / BLINK_MS;
          const shut = still || t < 0 || t > 1 ? 0 : Math.sin(t * Math.PI);
          eyes.forEach((e) => e(shut));
        };
        raf = requestAnimationFrame(frame);
      },
      () => {}, // without it, the painted face simply stays still
    );
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
    };
  }, [art, face]);

  return <canvas ref={canvas} width={art.w} height={art.h} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}
