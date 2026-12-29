"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { BRAND, MASCOT_VOICE, MascotState } from "@/config/brand";
import { KoraCharacter } from "@/components/KoraCharacter";

interface MascotGuideProps {
  state: MascotState;
  customLine?: string;
  compact?: boolean;
}

const CHEEKY_POKES = [
  "Still here. Still not a generic chatbot.",
  "Whenever you're ready, hand me the messy work.",
  "No fluff—just tell me the outcome you need.",
];

export function MascotGuide({ state, customLine, compact = false }: MascotGuideProps) {
  const voice = MASCOT_VOICE[state];
  const [pokeIndex, setPokeIndex] = useState<number | null>(null);
  const message =
    pokeIndex !== null ? CHEEKY_POKES[pokeIndex % CHEEKY_POKES.length] : customLine ?? voice.line;

  const badgeStyle =
    state === "completed"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : state === "escalated" || state === "clarifying"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : state === "failed" || state === "unsupported"
      ? "bg-rose-50 text-rose-800 border-rose-200"
      : "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className={`flex items-center gap-4 rounded-2xl border border-[#E6E4DD] bg-white shadow-[0_1px_2px_rgba(17,17,16,0.04)] ${
        compact ? "p-3.5" : "p-4 sm:p-5"
      }`}
      aria-label={`${BRAND.mascot.name} status: ${voice.label}`}
    >
      <KoraCharacter
        state={state}
        size={compact ? 54 : 68}
        onPoke={() => setPokeIndex((prev) => (prev === null ? 0 : prev + 1))}
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider ${badgeStyle}`}
          >
            {voice.label}
          </span>
          <span className="font-mono text-[11px] text-slate-400">{BRAND.companyName}</span>
        </div>

        <AnimatePresence mode="wait">
          <motion.p
            key={message}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.16 }}
            className="mt-1.5 text-sm leading-relaxed text-slate-600"
          >
            {message}
          </motion.p>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
