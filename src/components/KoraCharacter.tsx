"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { MascotState } from "@/config/brand";
import {
  KoraAppEvent,
  KoraExpression,
  KoraGesture,
  KoraVisibilityMode,
  resolveKoraBehaviour,
} from "@/lib/kora/behaviour-engine";
import { KORA_RIVE_CONFIG } from "@/config/kora-rive";

interface KoraCharacterProps {
  state?: MascotState;
  event?: KoraAppEvent;
  expression?: KoraExpression;
  gesture?: KoraGesture;
  visibilityMode?: KoraVisibilityMode;
  size?: number;
  trackCursor?: boolean;
  asDecorative?: boolean;
  onPoke?: () => void;
}

/**
 * Living Kora mascot rig:
 * - Driven by the deterministic Contextual Behaviour Engine
 * - Supports 9 expressions, 12 gestures, and 5 visibility modes
 * - Enforces Discreet Privacy Pose (cover_eyes, no peeking) on sensitive fields
 * - Strictly respects prefers-reduced-motion
 */
export function KoraCharacter({
  state = "discovery",
  event,
  expression,
  gesture,
  visibilityMode,
  size = 96,
  trackCursor = true,
  asDecorative = false,
  onPoke,
}: KoraCharacterProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [pupilOffset, setPupilOffset] = useState({ x: 0, y: 0 });
  const [waving, setWaving] = useState(false);
  const [blinking, setBlinking] = useState(false);
  const [peeking, setPeeking] = useState(false);

  const behaviour = resolveKoraBehaviour({
    event,
    state,
    overrideExpression: expression,
    overrideGesture: gesture,
    overrideVisibility: visibilityMode,
  });

  const isDiscreet =
    behaviour.baseState === "discreet" ||
    behaviour.gesture === "cover_eyes" ||
    behaviour.gesture === "turn_away";

  const shouldTrack =
    trackCursor && behaviour.allowCursorTracking && !isDiscreet && !prefersReducedMotion;

  // Playful cheeky peek while covering eyes with ball-paws
  useEffect(() => {
    if (!isDiscreet || prefersReducedMotion) {
      setPeeking(false);
      return;
    }
    const peekTimer = setInterval(() => {
      setPeeking(true);
      setTimeout(() => setPeeking(false), 750);
    }, 2800);
    return () => clearInterval(peekTimer);
  }, [isDiscreet, prefersReducedMotion]);

  // Natural periodic blink (disabled in discreet cover-eyes mode)
  useEffect(() => {
    if (prefersReducedMotion || isDiscreet) return;
    const interval = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 140);
    }, 4200);
    return () => clearInterval(interval);
  }, [prefersReducedMotion, isDiscreet]);

  // Cursor-tracking pupils
  useEffect(() => {
    if (!shouldTrack) {
      setPupilOffset({ x: 0, y: 0 });
      return;
    }

    function handleMouseMove(e: MouseEvent) {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxOffset = 3.2;
      const factor = Math.min(1, dist / 220);
      setPupilOffset({
        x: (dx / dist) * maxOffset * factor,
        y: (dy / dist) * maxOffset * factor,
      });
    }

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [shouldTrack]);

  if (behaviour.visibilityMode === "hidden") {
    return null;
  }

  const bodyFill =
    behaviour.baseState === "concerned"
      ? state === "escalated"
        ? "#FDE68A"
        : "#FECDD3"
      : behaviour.baseState === "discreet"
      ? "#A7F3D0"
      : "#6EE7B7";

  const bodyShade =
    behaviour.baseState === "concerned"
      ? state === "escalated"
        ? "#F59E0B"
        : "#FB7185"
      : "#10B981";

  const headTilt =
    prefersReducedMotion
      ? 0
      : behaviour.gesture === "head_tilt"
      ? -6
      : behaviour.gesture === "celebrate"
      ? 3
      : 0;

  const isWaveActive = waving || behaviour.gesture === "wave" || behaviour.gesture === "celebrate";

  return (
    <motion.div
      ref={containerRef as React.RefObject<HTMLDivElement>}
      role={asDecorative ? undefined : "button"}
      tabIndex={asDecorative ? undefined : 0}
      onClick={() => {
        if (asDecorative || isDiscreet) return;
        setWaving(true);
        setTimeout(() => setWaving(false), 650);
        onPoke?.();
      }}
      onKeyDown={(e) => {
        if (asDecorative || isDiscreet) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setWaving(true);
          setTimeout(() => setWaving(false), 650);
          onPoke?.();
        }
      }}
      animate={
        prefersReducedMotion
          ? { rotate: 0, scaleX: 1, scaleY: 1 }
          : isDiscreet
          ? {
              y: [0, -10, 0],
              rotate: peeking ? [0, -4, 0] : [0, 1.5, -1.5, 0],
              scaleY: [1, 1.04, 0.97, 1],
              scaleX: [1, 0.97, 1.03, 1],
            }
          : behaviour.baseState === "celebrating"
          ? {
              y: [0, -10, 0],
              rotate: [-3, 4, -2, 0],
              scaleY: [1, 1.06, 0.96, 1],
              scaleX: [1, 0.96, 1.04, 1],
            }
          : behaviour.baseState === "focused"
          ? {
              y: [0, -4, 0],
              rotate: [-1.5, 1.5, -1.5],
              scaleY: [1, 1.02, 1],
            }
          : {
              y: [0, -3.5, 0],
              rotate: headTilt !== 0 ? [headTilt - 1.5, headTilt + 1.5, headTilt - 1.5] : [-1.8, 1.8, -1.8],
              scaleY: [1, 1.025, 1],
              scaleX: [1, 0.985, 1],
            }
      }
      transition={{
        duration: isDiscreet ? 0.55 : behaviour.baseState === "celebrating" ? 1.1 : 2.8,
        repeat: isDiscreet ? 0 : Infinity,
        ease: "easeInOut",
      }}
      whileHover={prefersReducedMotion || isDiscreet || asDecorative ? undefined : { scale: 1.07, y: -3 }}
      whileTap={prefersReducedMotion || isDiscreet || asDecorative ? undefined : { scale: 0.94 }}
      style={{ width: size, height: size }}
      data-kora-state={behaviour.baseState}
      data-kora-expression={behaviour.expression}
      data-kora-gesture={behaviour.gesture}
      data-kora-rive-machine={KORA_RIVE_CONFIG.stateMachine}
      className={`group relative inline-flex shrink-0 items-center justify-center focus:outline-none ${
        asDecorative ? "" : "cursor-pointer"
      }`}
      aria-label={
        asDecorative
          ? undefined
          : isDiscreet
          ? "Kora mascot (privacy mode: eyes covered)"
          : "Kora mascot"
      }
      aria-hidden={asDecorative ? true : undefined}
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full drop-shadow-[0_8px_16px_rgba(17,17,16,0.08)]"
      >
        {/* Ground shadow */}
        <ellipse cx="60" cy="109" rx="30" ry="5" fill="#111110" fillOpacity="0.08" />

        {/* Left & Right Ear Tufts */}
        <path
          d="M36 33C30 18 42 13 48 26"
          fill={bodyFill}
          stroke="#111110"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M84 33C90 18 78 13 72 26"
          fill={bodyFill}
          stroke="#111110"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Main Pebble Body */}
        <rect
          x="22"
          y="24"
          width="76"
          height="78"
          rx="36"
          fill={bodyFill}
          stroke="#111110"
          strokeWidth="3.5"
        />

        {/* Bottom tactile shading */}
        <path
          d="M28 76C34 91 46 98 60 98C74 98 86 91 92 76C86 86 74 91 60 91C46 91 34 86 28 76Z"
          fill={bodyShade}
          fillOpacity="0.35"
        />

        {/* Specular highlight */}
        <ellipse
          cx="41"
          cy="39"
          rx="9"
          ry="4.5"
          transform="rotate(-22 41 39)"
          fill="#FFFFFF"
          fillOpacity="0.6"
        />

        {/* Eyes Layer (Both eyes peek over the ball-paws when peeking=true!) */}
        {isDiscreet && !peeking ? (
          <>
            <path d="M35 56H53" stroke="#111110" strokeWidth="3" strokeLinecap="round" />
            <path d="M67 56H85" stroke="#111110" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : isDiscreet && peeking ? (
          <>
            <circle cx="44" cy="56" r="10.5" fill="#FFFFFF" stroke="#111110" strokeWidth="3" />
            <circle cx="46" cy="57" r="4.5" fill="#111110" />
            <circle cx="47.5" cy="55" r="1.5" fill="#FFFFFF" />

            <circle cx="76" cy="56" r="10.5" fill="#FFFFFF" stroke="#111110" strokeWidth="3" />
            <circle cx="78" cy="57" r="4.5" fill="#111110" />
            <circle cx="79.5" cy="55" r="1.5" fill="#FFFFFF" />
          </>
        ) : blinking ? (
          <>
            <path d="M35 56H53" stroke="#111110" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M67 56H85" stroke="#111110" strokeWidth="3.2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="44" cy="56" r="10.5" fill="#FFFFFF" stroke="#111110" strokeWidth="3" />
            <motion.circle
              cx={44 + pupilOffset.x}
              cy={56 + pupilOffset.y}
              r={behaviour.expression === "happy" ? 4.8 : 4.2}
              fill="#111110"
            />
            <circle
              cx={45.5 + pupilOffset.x * 0.6}
              cy={54 + pupilOffset.y * 0.6}
              r="1.5"
              fill="#FFFFFF"
            />

            <circle cx="76" cy="56" r="10.5" fill="#FFFFFF" stroke="#111110" strokeWidth="3" />
            <motion.circle
              cx={76 + pupilOffset.x}
              cy={56 + pupilOffset.y}
              r={
                behaviour.expression === "curious" || behaviour.expression === "playful" ? 5 : 4.2
              }
              fill="#111110"
            />
            <circle
              cx={77.5 + pupilOffset.x * 0.6}
              cy={54 + pupilOffset.y * 0.6}
              r="1.5"
              fill="#FFFFFF"
            />
          </>
        )}

        {/* Expression Eyebrows */}
        {!isDiscreet && (behaviour.expression === "curious" || behaviour.expression === "playful") && (
          <path
            d="M68 41C73 38 79 38 84 41"
            stroke="#111110"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}
        {!isDiscreet && behaviour.expression === "focused" && (
          <>
            <path d="M36 42L51 44" stroke="#111110" strokeWidth="3" strokeLinecap="round" />
            <path d="M84 42L69 44" stroke="#111110" strokeWidth="3" strokeLinecap="round" />
          </>
        )}
        {!isDiscreet && behaviour.expression === "concerned" && (
          <>
            <path d="M36 44L50 41" stroke="#111110" strokeWidth="3" strokeLinecap="round" />
            <path d="M84 44L70 41" stroke="#111110" strokeWidth="3" strokeLinecap="round" />
          </>
        )}

        {/* Mouth Expressions */}
        {isDiscreet ? (
          peeking ? (
            <path
              d="M53 74C57 79 64 78 68 73"
              stroke="#111110"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          ) : (
            <path d="M55 75H65" stroke="#111110" strokeWidth="3" strokeLinecap="round" />
          )
        ) : behaviour.expression === "happy" || behaviour.expression === "playful" ? (
          <path
            d="M49 74C53 81 67 81 71 74"
            stroke="#111110"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        ) : behaviour.expression === "concerned" ? (
          <path
            d="M51 78C55 74 65 74 69 78"
            stroke="#111110"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        ) : behaviour.expression === "curious" || behaviour.expression === "surprised" ? (
          <circle cx="60" cy="76" r="3.5" fill="#111110" />
        ) : behaviour.expression === "thoughtful" || behaviour.expression === "focused" ? (
          <path d="M53 75H67" stroke="#111110" strokeWidth="3.2" strokeLinecap="round" />
        ) : (
          <path
            d="M51 74C55 78.5 65 78.5 69 74"
            stroke="#111110"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        )}

        {/* Limbs / Ball-Paws: Both ball-paws cover eyes, then both drop down together to peek */}
        {isDiscreet ? (
          <g>
            <motion.circle
              cx="45"
              cy="56"
              r="11.5"
              fill={bodyFill}
              stroke="#111110"
              strokeWidth="3.2"
              initial={prefersReducedMotion ? false : { cy: 84, scale: 0.7 }}
              animate={{
                cy: peeking ? 75 : 56,
                cx: peeking ? 41 : 45,
                scale: 1,
              }}
              transition={{ type: "spring", stiffness: 360, damping: 20 }}
            />
            <motion.circle
              cx="75"
              cy="56"
              r="11.5"
              fill={bodyFill}
              stroke="#111110"
              strokeWidth="3.2"
              initial={prefersReducedMotion ? false : { cy: 84, scale: 0.7 }}
              animate={{
                cy: peeking ? 75 : 56,
                cx: peeking ? 79 : 75,
                scale: 1,
              }}
              transition={{ type: "spring", stiffness: 360, damping: 20 }}
            />
          </g>
        ) : (
          <motion.g
            animate={
              isWaveActive && !prefersReducedMotion
                ? { rotate: [0, -22, 16, -14, 0] }
                : { rotate: 0 }
            }
            transition={{ duration: 0.6 }}
            style={{ originX: "96px", originY: "70px" }}
          >
            <circle
              cx="100"
              cy="68"
              r="8.5"
              fill={bodyFill}
              stroke="#111110"
              strokeWidth="3.2"
            />
          </motion.g>
        )}
      </svg>
    </motion.div>
  );
}
