import { CapabilityDefinition } from "@/types/domain";

/**
 * Kora Capability Registry
 *
 * Grounded source of truth for what Kora can actually deliver.
 * Availability states: AVAILABLE | HUMAN_ASSISTED | LIMITED | PLANNED | UNAVAILABLE.
 */
export const CAPABILITY_REGISTRY: CapabilityDefinition[] = [
  {
    id: "cap_workflow_automation",
    name: "Multi-Step Workflow & Webhook Automation",
    description:
      "Structures incoming operational data, applies your Operating Memory rules, dispatches verified payloads to your connected webhooks (Zapier, Make, n8n, Slack, CRM), and confirms delivery.",
    category: "A",
    availability: "AVAILABLE",
    executionMode: "live",
    keywords: [
      "workflow",
      "automate",
      "automation",
      "webhook",
      "zapier",
      "make",
      "n8n",
      "slack",
      "sync",
      "crm",
      "trigger",
      "pipeline",
      "connect",
    ],
    requiredInputs: [
      {
        key: "targetOutcome",
        label: "Trigger & desired action",
        question: "What event starts this workflow and what action should happen at the end?",
      },
    ],
    requiredPermissions: [
      "Active connected webhook in /app/connections (Authority Level 1+)",
    ],
    estimatedTurnaround: "Under 1 minute after approval",
    supportsOngoing: true,
    verificationRules: [
      "Structured payload validated against workflow schema",
      "Connected webhook(s) confirmed HTTP 2xx or explicitly flagged",
      "Audit log entry recorded",
    ],
    active: true,
  },
  {
    id: "cap_lead_enquiry_triage",
    name: "Lead & Enquiry Management",
    description:
      "Captures inbound enquiries via your hosted intake form (/app/enquiries), qualifies priority using your Operating Memory, drafts replies for approval, sends via Resend, and schedules 48h follow-ups.",
    category: "A",
    availability: "AVAILABLE",
    executionMode: "live",
    keywords: [
      "lead",
      "leads",
      "enquiry",
      "enquiries",
      "inquiry",
      "inquiries",
      "follow up",
      "follow-up",
      "sales",
      "prospect",
      "inbox",
    ],
    requiredInputs: [
      {
        key: "leadChannel",
        label: "Enquiry channel",
        question: "Where do your enquiries arrive (hosted Kora form, email, or website)?",
      },
      {
        key: "qualificationRule",
        label: "Qualification criteria",
        question: "What makes a lead high-priority vs. out of scope?",
      },
    ],
    requiredPermissions: [
      "Level 1: Ask before sending any outbound reply",
    ],
    estimatedTurnaround: "Immediate setup + real-time triage",
    supportsOngoing: true,
    verificationRules: [
      "Qualification criteria and draft template generated",
      "Hosted intake form route active at /app/enquiries",
      "48-hour follow-up tracking enabled",
    ],
    active: true,
  },
  {
    id: "cap_web_research_brief",
    name: "Web Research & Tool Comparison Brief",
    description:
      "Fetches live public web pages or URLs you provide, compares tools, vendors, or options against your constraints, and delivers a verified, cited brief.",
    category: "A",
    availability: "AVAILABLE",
    executionMode: "live",
    keywords: [
      "research",
      "compare",
      "comparison",
      "vendor",
      "vendors",
      "find",
      "evaluate",
      "market",
      "pricing",
      "competitor",
      "http",
      "url",
    ],
    requiredInputs: [
      {
        key: "constraints",
        label: "Decision criteria",
        question: "What budget, region, or must-have requirements should guide this research?",
      },
    ],
    requiredPermissions: ["Read-only public web fetch"],
    estimatedTurnaround: "Under 1 minute after approval",
    supportsOngoing: false,
    verificationRules: [
      "Directly addresses customer constraints",
      "Distinguishes verified fetched facts from assumptions",
      "Includes concrete recommendation",
    ],
    active: true,
  },
  {
    id: "cap_outcome_brief",
    name: "Operational Action Brief & Execution Plan",
    description:
      "Analyzes a business or personal goal, structures requirements, identifies risks/dependencies, and produces an independently verified action plan.",
    category: "A",
    availability: "AVAILABLE",
    executionMode: "live",
    keywords: [
      "plan",
      "brief",
      "audit",
      "sop",
      "process",
      "checklist",
      "document",
      "analyze",
      "analyse",
      "report",
      "strategy",
      "organize",
    ],
    requiredInputs: [
      {
        key: "businessContext",
        label: "Context",
        question: "Briefly describe your business or personal context.",
      },
      {
        key: "successCriteria",
        label: "Definition of done",
        question: "What specific decision or outcome do you need from this?",
      },
    ],
    requiredPermissions: ["Read-only access to the context you share"],
    estimatedTurnaround: "Under 1 minute after approval",
    supportsOngoing: false,
    verificationRules: [
      "Addresses the stated context",
      "Includes concrete next steps and risk checks",
      "Matches customer's stated definition of done",
    ],
    active: true,
  },
  {
    id: "cap_custom_ops_human",
    name: "Custom Operational & Multi-System Delivery",
    description:
      "Requests requiring human judgment, custom vendor/tool coordination, bespoke API integrations, or physical-world follow-through.",
    category: "B",
    availability: "HUMAN_ASSISTED",
    executionMode: "human_assisted",
    keywords: [
      "website",
      "appointment",
      "booking",
      "calendar",
      "support",
      "marketing",
      "social media",
      "online presence",
      "hire",
      "accounting",
      "bookkeeping",
      "restaurant",
      "contractor",
    ],
    requiredInputs: [
      {
        key: "desiredOutcome",
        label: "Desired operational outcome",
        question: "What would success look like 30 days after this is handled for you?",
      },
    ],
    requiredPermissions: [
      "Team consultation required before any system access is requested",
    ],
    estimatedTurnaround: "Team review within 24 hours",
    supportsOngoing: true,
    verificationRules: ["Escalated to team with full request context"],
    active: true,
  },
  {
    id: "cap_unsupported_regulated",
    name: "Regulated Legal, Medical, or Financial Execution",
    description:
      "Kora cannot act as a licensed attorney, physician, or execute regulated financial/trading transactions.",
    category: "C",
    availability: "UNAVAILABLE",
    executionMode: "unsupported",
    keywords: [
      "medical diagnosis",
      "prescribe",
      "legal representation",
      "sue",
      "court filing",
      "tax filing",
      "trade stocks",
      "wire money",
      "bank transfer",
    ],
    requiredInputs: [],
    requiredPermissions: [],
    estimatedTurnaround: "N/A",
    supportsOngoing: false,
    verificationRules: [],
    active: true,
  },
];

export function findCapabilityById(id: string | null): CapabilityDefinition | undefined {
  if (!id) return undefined;
  return CAPABILITY_REGISTRY.find((c) => c.id === id && c.active);
}
