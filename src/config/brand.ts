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
    label: "We've got it",
    line: "You have things to do. Hand me what's sitting on your plate—I'll scope it, handle it, and tell you when it's done.",
  },
  onboarding: {
    label: "Quick setup",
    line: "A couple of details so I know how you work—then you can hand things off right away.",
  },
  intake: {
    label: "On it",
    line: "Tell me what needs to be done. I'll sort out the details and only ask if something actually affects the outcome.",
  },
  clarifying: {
    label: "One quick check",
    line: "Before I start, I need a couple of specifics so this lands right the first time.",
  },
  proposed: {
    label: "Ready for your go",
    line: "Here's the exact scope, timing, terms, and permissions. Give the word and it's off your mind.",
  },
  approved: {
    label: "In capable hands",
    line: "Got it. You don't need to watch this—I'll take it from here.",
  },
  executing: {
    label: "Handling it",
    line: "Work is underway. I'll keep you posted at meaningful milestones—no babysitting required.",
  },
  verifying: {
    label: "Verifying outcome",
    line: "Checking the result against your criteria before I call this done.",
  },
  completed: {
    label: "Handled",
    line: "It's done and verified. Everything you need is ready below.",
  },
  escalated: {
    label: "Specialist handoff",
    line: "This calls for real human judgment. I've packaged the full context and brought in our team.",
  },
  unsupported: {
    label: "Honest boundary",
    line: "I can't reliably deliver this one today—and I'd rather tell you straight than waste your time.",
  },
  failed: {
    label: "Needs attention",
    line: "Something didn't pass verification. Here's exactly what happened and the cleanest way to recover.",
  },
  ongoing: {
    label: "Handled on schedule",
    line: "Ongoing responsibilities stay off your mental plate—clear rules, clear reports, and an off-switch anytime.",
  },
};
