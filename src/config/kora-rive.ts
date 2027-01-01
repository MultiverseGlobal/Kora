import { KoraBaseState, KoraExpression, KoraGesture } from "@/lib/kora/behaviour-engine";

/**
 * Rive (.riv) State Machine Contract for Kora.
 * When a bespoke `kora.riv` asset is placed at `public/kora/kora.riv` (or configured
 * via NEXT_PUBLIC_KORA_RIVE_URL), a Rive runtime adapter binds directly to these inputs.
 */
export const KORA_RIVE_CONFIG = {
  src: process.env.NEXT_PUBLIC_KORA_RIVE_URL?.trim() || "/kora/kora.riv",
  stateMachine: "KoraMain",
  inputs: {
    baseState: "baseState",
    expression: "expression",
    gesture: "gesture",
    isDiscreet: "isDiscreet",
    isPeeking: "isPeeking",
    pointerX: "pointerX",
    pointerY: "pointerY",
  },
} as const;

export const RIVE_BASE_STATE_INDEX: Record<KoraBaseState, number> = {
  idle: 0,
  attentive: 1,
  thinking: 2,
  focused: 3,
  waiting: 4,
  discreet: 5,
  concerned: 6,
  celebrating: 7,
  resting: 8,
  away: 9,
};

export const RIVE_EXPRESSION_INDEX: Record<KoraExpression, number> = {
  neutral: 0,
  happy: 1,
  curious: 2,
  thoughtful: 3,
  focused: 4,
  surprised: 5,
  concerned: 6,
  reassuring: 7,
  playful: 8,
};

export const RIVE_GESTURE_INDEX: Record<KoraGesture, number> = {
  rest: 0,
  wave: 1,
  head_tilt: 2,
  turn_away: 3,
  cover_eyes: 4,
  peek: 5,
  point: 6,
  present: 7,
  nod: 8,
  stretch: 9,
  celebrate: 10,
  look_around: 11,
};
