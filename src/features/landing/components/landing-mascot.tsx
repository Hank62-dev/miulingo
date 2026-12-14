"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Mascot } from "@/features/mascot/components/mascot";
import type { MascotMood } from "@/features/mascot/lib/mascot-data";

const CARDS = [
  { text: "apple 🍎", sub: "quả táo", pos: "left-0 top-6", rot: -8 },
  { text: "+25 XP", sub: "Combo x5!", pos: "right-0 top-16", rot: 6 },
  { text: "🔥 12 ngày", sub: "chuỗi học", pos: "left-4 bottom-10", rot: 5 },
];

const MOODS: MascotMood[] = ["wave", "happy", "listening", "thinking"];
const LINES = ["Hi there! 👋", "Yay! Đúng rồi!", "Mình đang nghe…", "Hmm, từ này là gì nhỉ?"];

export function LandingMascot() {
  const [i, setI] = useState(0);
  return (
    <div className="relative mx-auto flex h-[420px] w-full max-w-md items-center justify-center">
      <div className="absolute h-80 w-80 rounded-full border-2 border-line bg-pink-soft" aria-hidden />
      <div className="absolute h-80 w-80 translate-x-3 translate-y-3 rounded-full border-2 border-dashed border-line/40" aria-hidden />
      {CARDS.map((c, idx) => (
        <motion.div
          key={c.text}
          className={`absolute ${c.pos} z-10 rounded-2xl border-2 border-line bg-surface px-4 py-2 shadow-brut`}
          style={{ rotate: c.rot }}
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 3 + idx * 0.7, repeat: Infinity, ease: "easeInOut" }}
        >
          <p className="font-display font-extrabold">{c.text}</p>
          <p className="text-xs font-semibold text-ink-soft">{c.sub}</p>
        </motion.div>
      ))}
      <button
        type="button"
        className="relative z-0 cursor-pointer"
        onClick={() => setI((v) => (v + 1) % MOODS.length)}
        aria-label="Chạm để Miu đổi biểu cảm"
      >
        <Mascot mood={MOODS[i]} size={240} message={LINES[i]} />
      </button>
    </div>
  );
}
