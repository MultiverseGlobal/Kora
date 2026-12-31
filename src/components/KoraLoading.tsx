"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { KoraCharacter } from "@/components/KoraCharacter";

const DEFAULT_LINES = [
  "Pulling up your latest updates...",
  "Checking what's in progress...",
  "Almost there...",
];

interface KoraLoadingProps {
  lines?: string[];
  compact?: boolean;
}

export function KoraLoading({ lines = DEFAULT_LINES, compact = false }: KoraLoadingProps) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (lines.length <= 1) return;
    const timer = setInterval(() => {
      setIdx((prev) => (prev + 1) % lines.length);
    }, 1800);
    return () => clearInterval(timer);
  }, [lines]);

  return (
    <div
      className={`flex items-center gap-4 rounded-2xl border border-[#E6E4DD] bg-white ${
        compact ? "p-4" : "mx-auto my-12 max-w-md p-6 shadow-[0_4px_20px_rgba(17,17,16,0.04)]"
      }`}
    >
      <KoraCharacter event="execution_started" size={compact ? 52 : 68} trackCursor={false} />
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-700">
          Kora is checking
        </p>
        <AnimatePresence mode="wait">
          <motion.p
            key={lines[idx]}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.16 }}
            className="mt-1 text-sm text-slate-600"
          >
            {lines[idx]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
