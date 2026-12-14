"use client";

import { motion } from "framer-motion";
import { Mascot } from "@/features/mascot/components/mascot";

const BUBBLES = ["Hello! 👋", "Ready to play?", "Let's learn!"];

export function LoginHero() {
  return (
    <div className="relative mx-auto">
      <div className="absolute inset-0 -z-0 m-auto h-72 w-72 rounded-full border-2 border-white/50 bg-white/20" />
      {BUBBLES.map((b, i) => (
        <motion.span
          key={b}
          className="absolute z-10 whitespace-nowrap rounded-full bg-white px-3 py-1 font-display text-sm font-bold text-obsidian shadow-[0_6px_16px_-6px_rgba(0,0,0,0.35)]"
          style={{ top: `${10 + i * 30}%`, left: i % 2 ? "78%" : "-18%" }}
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 3 + i, repeat: Infinity, ease: "easeInOut" }}
        >
          {b}
        </motion.span>
      ))}
      <Mascot mood="wave" size={260} />
    </div>
  );
}
