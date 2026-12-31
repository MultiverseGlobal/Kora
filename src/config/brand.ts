export type MascotState =
  | "discovery"
  | "onboarding"
  | "intake"
  | "clarifying"
  | "proposed"
  | "approved"
  | "executing"
  | "verifying"
  | "completed"
  | "escalated"
  | "unsupported"
  | "failed"
  | "ongoing";

export const BRAND = {
  /** Selected brand name — centralized here so all UI & metadata stay consistent. */
  companyName: "Kora",
  isWorkingName: false,
  parentOrg: "Multiverse",
  monogram: "K",
  tagline: "Less to carry. More to accomplish.",
  promise: "You have things to do. We've got things handled.",
  mascot: {
    /** Placeholder character label — swap here once final character art is locked. */
    name: "Kora",
    isPlaceholder: false,
    personality: "Capable, attentive, resourceful, and a little playful — never a generic chatbot",
  },
} as const;

export const MASCOT_VOICE: Record<
  MascotState,
  { label: string; line: string }
> = {
  discovery: {
    label: "Listening",
    line: "Tell me what you want off your plate.",
  },
  onboarding: {
    label: "Listening",
    line: "Tell me how you work—then hand me whatever is sitting on your plate.",
  },
  intake: {
    label: "Thinking",
    line: "I'm working out the cleanest way to handle this.",
  },
  clarifying: {
    label: "Needs clarification",
    line: "One quick question before I start.",
  },
  proposed: {
    label: "Waiting for approval",
    line: "I've prepared the plan. Nothing has been sent.",
  },
  approved: {
    label: "Working",
    line: "I'm on it.",
  },
  executing: {
    label: "Working",
    line: "I'm on it. I'll update you as soon as this is ready.",
  },
  verifying: {
    label: "Checking result",
    line: "Checking every detail against your criteria before handing it back.",
  },
  completed: {
    label: "Finished",
    line: "Done. Here's what's ready for you.",
  },
  escalated: {
    label: "Escalating",
    line: "This needs human judgment, so I've routed it to a specialist.",
  },
  unsupported: {
    label: "Unable",
    line: "I can't responsibly do that, but I can help with a safe alternative.",
  },
  failed: {
    label: "Blocked",
    line: "I couldn't complete that yet. Nothing was sent—here's what I need next.",
  },
  ongoing: {
    label: "On schedule",
    line: "Running on your schedule with clear reports and an off-switch anytime.",
  },
};
