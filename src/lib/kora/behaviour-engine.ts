import { MascotState } from "@/config/brand";

export type KoraBaseState =
  | "idle"
  | "attentive"
  | "thinking"
  | "focused"
  | "waiting"
  | "discreet"
  | "concerned"
  | "celebrating"
  | "resting"
  | "away";

export type KoraExpression =
  | "neutral"
  | "happy"
  | "curious"
  | "thoughtful"
  | "focused"
  | "surprised"
  | "concerned"
  | "reassuring"
  | "playful";

export type KoraGesture =
  | "wave"
  | "head_tilt"
  | "turn_away"
  | "cover_eyes"
  | "peek"
  | "point"
  | "present"
  | "nod"
  | "stretch"
  | "celebrate"
  | "rest"
  | "look_around";

export type KoraVisibilityMode =
  | "full"
  | "contextual"
  | "compact"
  | "discreet"
  | "hidden";

export type KoraAppEvent =
  | "user_session_started"
  | "request_submitted"
  | "request_understood"
  | "clarification_requested"
  | "sensitive_field_focused"
  | "sensitive_field_blurred"
  | "proposal_ready"
  | "proposal_approved"
  | "proposal_declined"
  | "execution_started"
  | "execution_milestone_completed"
  | "customer_decision_required"
  | "execution_blocked"
  | "verification_started"
  | "verification_passed"
  | "verification_failed"
  | "deliverable_ready"
  | "delivery_accepted"
  | "responsibility_started"
  | "responsibility_paused"
  | "permission_revoked";

export interface KoraBehaviourSpec {
  baseState: KoraBaseState;
  expression: KoraExpression;
  gesture: KoraGesture;
  visibilityMode: KoraVisibilityMode;
  priority: number;
  loop: boolean;
  durationMs: number;
  cooldownMs: number;
  allowCursorTracking: boolean;
}

const EVENT_BEHAVIOUR_MAP: Record<KoraAppEvent, KoraBehaviourSpec> = {
  sensitive_field_focused: {
    baseState: "discreet",
    expression: "neutral",
    gesture: "cover_eyes",
    visibilityMode: "discreet",
    priority: 100,
    loop: false,
    durationMs: 0,
    cooldownMs: 0,
    allowCursorTracking: false,
  },
  verification_failed: {
    baseState: "concerned",
    expression: "concerned",
    gesture: "rest",
    visibilityMode: "contextual",
    priority: 90,
    loop: false,
    durationMs: 0,
    cooldownMs: 1000,
    allowCursorTracking: true,
  },
  execution_blocked: {
    baseState: "concerned",
    expression: "concerned",
    gesture: "rest",
    visibilityMode: "contextual",
    priority: 90,
    loop: false,
    durationMs: 0,
    cooldownMs: 1000,
    allowCursorTracking: true,
  },
  permission_revoked: {
    baseState: "resting",
    expression: "neutral",
    gesture: "turn_away",
    visibilityMode: "discreet",
    priority: 85,
    loop: false,
    durationMs: 1200,
    cooldownMs: 1000,
    allowCursorTracking: false,
  },
  customer_decision_required: {
    baseState: "attentive",
    expression: "reassuring",
    gesture: "present",
    visibilityMode: "contextual",
    priority: 75,
    loop: false,
    durationMs: 900,
    cooldownMs: 1500,
    allowCursorTracking: true,
  },
  proposal_ready: {
    baseState: "attentive",
    expression: "reassuring",
    gesture: "present",
    visibilityMode: "contextual",
    priority: 75,
    loop: false,
    durationMs: 900,
    cooldownMs: 1500,
    allowCursorTracking: true,
  },
  delivery_accepted: {
    baseState: "celebrating",
    expression: "happy",
    gesture: "celebrate",
    visibilityMode: "contextual",
    priority: 70,
    loop: false,
    durationMs: 1400,
    cooldownMs: 3000,
    allowCursorTracking: true,
  },
  verification_passed: {
    baseState: "celebrating",
    expression: "happy",
    gesture: "nod",
    visibilityMode: "contextual",
    priority: 70,
    loop: false,
    durationMs: 1000,
    cooldownMs: 2500,
    allowCursorTracking: true,
  },
  deliverable_ready: {
    baseState: "celebrating",
    expression: "playful",
    gesture: "present",
    visibilityMode: "contextual",
    priority: 65,
    loop: false,
    durationMs: 1200,
    cooldownMs: 2500,
    allowCursorTracking: true,
  },
  execution_started: {
    baseState: "focused",
    expression: "focused",
    gesture: "nod",
    visibilityMode: "contextual",
    priority: 60,
    loop: true,
    durationMs: 2400,
    cooldownMs: 0,
    allowCursorTracking: false,
  },
  verification_started: {
    baseState: "focused",
    expression: "focused",
    gesture: "look_around",
    visibilityMode: "contextual",
    priority: 60,
    loop: true,
    durationMs: 2000,
    cooldownMs: 0,
    allowCursorTracking: false,
  },
  execution_milestone_completed: {
    baseState: "attentive",
    expression: "happy",
    gesture: "nod",
    visibilityMode: "compact",
    priority: 58,
    loop: false,
    durationMs: 800,
    cooldownMs: 2000,
    allowCursorTracking: true,
  },
  clarification_requested: {
    baseState: "thinking",
    expression: "curious",
    gesture: "head_tilt",
    visibilityMode: "contextual",
    priority: 55,
    loop: false,
    durationMs: 900,
    cooldownMs: 1000,
    allowCursorTracking: true,
  },
  request_submitted: {
    baseState: "attentive",
    expression: "thoughtful",
    gesture: "nod",
    visibilityMode: "contextual",
    priority: 50,
    loop: false,
    durationMs: 800,
    cooldownMs: 500,
    allowCursorTracking: true,
  },
  request_understood: {
    baseState: "attentive",
    expression: "reassuring",
    gesture: "nod",
    visibilityMode: "contextual",
    priority: 50,
    loop: false,
    durationMs: 800,
    cooldownMs: 500,
    allowCursorTracking: true,
  },
  proposal_approved: {
    baseState: "attentive",
    expression: "reassuring",
    gesture: "nod",
    visibilityMode: "contextual",
    priority: 50,
    loop: false,
    durationMs: 900,
    cooldownMs: 1000,
    allowCursorTracking: true,
  },
  responsibility_started: {
    baseState: "focused",
    expression: "reassuring",
    gesture: "nod",
    visibilityMode: "contextual",
    priority: 48,
    loop: false,
    durationMs: 900,
    cooldownMs: 1000,
    allowCursorTracking: true,
  },
  proposal_declined: {
    baseState: "resting",
    expression: "reassuring",
    gesture: "rest",
    visibilityMode: "compact",
    priority: 45,
    loop: false,
    durationMs: 800,
    cooldownMs: 1000,
    allowCursorTracking: true,
  },
  responsibility_paused: {
    baseState: "resting",
    expression: "neutral",
    gesture: "rest",
    visibilityMode: "compact",
    priority: 45,
    loop: false,
    durationMs: 800,
    cooldownMs: 1000,
    allowCursorTracking: false,
  },
  user_session_started: {
    baseState: "attentive",
    expression: "happy",
    gesture: "wave",
    visibilityMode: "full",
    priority: 40,
    loop: false,
    durationMs: 1000,
    cooldownMs: 4000,
    allowCursorTracking: true,
  },
  sensitive_field_blurred: {
    baseState: "idle",
    expression: "neutral",
    gesture: "rest",
    visibilityMode: "contextual",
    priority: 30,
    loop: false,
    durationMs: 500,
    cooldownMs: 0,
    allowCursorTracking: true,
  },
};

export function mapLegacyMascotStateToEvent(state: MascotState): KoraAppEvent {
  switch (state) {
    case "clarifying":
      return "clarification_requested";
    case "proposed":
      return "proposal_ready";
    case "approved":
      return "proposal_approved";
    case "executing":
      return "execution_started";
    case "verifying":
      return "verification_started";
    case "completed":
      return "deliverable_ready";
    case "escalated":
      return "execution_blocked";
    case "unsupported":
    case "failed":
      return "verification_failed";
    case "onboarding":
    case "discovery":
    case "intake":
    default:
      return "user_session_started";
  }
}

export function resolveKoraBehaviour(params: {
  event?: KoraAppEvent;
  state?: MascotState;
  overrideExpression?: KoraExpression;
  overrideGesture?: KoraGesture;
  overrideVisibility?: KoraVisibilityMode;
}): KoraBehaviourSpec {
  const event = params.event ?? mapLegacyMascotStateToEvent(params.state ?? "discovery");
  const base = EVENT_BEHAVIOUR_MAP[event];
  return {
    ...base,
    expression: params.overrideExpression ?? base.expression,
    gesture: params.overrideGesture ?? base.gesture,
    visibilityMode: params.overrideVisibility ?? base.visibilityMode,
  };
}
