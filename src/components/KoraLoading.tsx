"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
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

/**
 * Unbounded center-stage Kora loading presence:
 * Kora moves freely in the middle of the screen (never trapped inside a bar)
 * while cycling real status updates.
 */
export function KoraLoading({ lines = DEFAULT_LINES, compact = false }: KoraLoadingProps) {
  const [idx, setIdx] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (lines.length <= 1) return;
    const timer = setInterval(() => {
      setIdx((prev) => (prev + 1) % lines.length);
    }, 1800);
    return () => clearInterval(timer);
  }, [lines]);

  return (
    <div
      className={`flex w-full flex-col items-center justify-center text-center ${
        compact ? "min-h-[22vh] py-6" : "min-h-[56vh] py-12"
      }`}
    >
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: [0, 26, -24, 14, 0],
                y: [0, -10, -4, -12, 0],
                rotate: [0, 4, -4, 2, 0],
              }
        }
        transition={{
          duration: 4.8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        <KoraCharacter
          event="execution_started"
          size={compact ? 72 : 96}
          trackCursor={false}
        />
      </motion.div>

      <div className="mt-5 max-w-xs space-y-1">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-700">
          Kora is checking
        </p>
        <AnimatePresence mode="wait">
          <motion.p
            key={lines[idx]}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="text-sm text-slate-600"
          >
            {lines[idx]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
