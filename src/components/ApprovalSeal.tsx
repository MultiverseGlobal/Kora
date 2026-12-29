"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * Tegaki-inspired hand-drawn SVG check/seal animation for proposal approvals
 * and delivery acceptance.
 */
export function ApprovalSeal({ label = "Approved" }: { label?: string }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-800">
      <svg viewBox="0 0 24 24" className="h-4 w-4 text-emerald-600" fill="none">
        <motion.path
          d="M4.5 12.5L9.5 17.5L19.5 6.5"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={prefersReducedMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <span>{label}</span>
    </span>
  );
}
