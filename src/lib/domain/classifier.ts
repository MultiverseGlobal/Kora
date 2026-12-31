import { completeJson, isAIConfigured } from "@/lib/ai/client";
import { CAPABILITY_REGISTRY, findCapabilityById } from "@/lib/capabilities/registry";
import { CapabilityDefinition, OperatingRule, ServiceMode } from "@/types/domain";

export interface ClassificationResult {
  capability: CapabilityDefinition;
  serviceMode: ServiceMode;
  missingInputs: { key: string; label: string; question: string }[];
  clarificationMessage: string | null;
  rationale: string;
  interpretedTitle: string;
  aiPowered: boolean;
}

interface AIClassificationPayload {
  capabilityId: string;
  serviceMode: "one_time" | "ongoing";
  interpretedTitle: string;
  rationale: string;
  clarifyingQuestions: { key: string; label: string; question: string }[];
}

/**
 * Assesses a customer's natural-language request against the actual Capability Registry.
 * Uses the configured LLM when OPENAI_API_KEY is present; otherwise falls back to an
 * honest, non-AI structural route (escalation or capability selection) without faking AI.
 */
export async function assessRequest(
  rawPrompt: string,
  structuredContext: Record<string, string> = {},
  operatingRules: OperatingRule[] = []
): Promise<ClassificationResult> {
  if (isAIConfigured()) {
    try {
      const registrySummary = CAPABILITY_REGISTRY.filter((c) => c.active).map((c) => ({
        id: c.id,
        name: c.name,
        category: c.category,
        executionMode: c.executionMode,
        description: c.description,
        requiredInputs: c.requiredInputs,
        supportsOngoing: c.supportsOngoing,
      }));

      const aiResult = await completeJson<AIClassificationPayload>({
        systemPrompt: [
          "You are Kora, a warm, sharp, outcome-driven service partner.",
          "Classify the user's request strictly against the provided Capability Registry.",
          "Never invent capabilities that are not in the registry. If someone asks for a website, custom software, or physical/human coordination, classify it as Category B (human-assisted) unless it purely asks for a written brief/plan.",
          "Category A = independently executable; Category B = human-assisted (founder/team consultation); Category C = unsupported.",
          "Write `rationale` in natural, friendly, plain English directly to the customer (e.g., 'I can help scope and build this with our team...'), never robotic system jargon like 'Matched X (AVAILABLE)'.",
          "Ask ONLY the minimum clarifying questions needed that are not already answered in structuredContext.",
          "Return valid JSON matching: { capabilityId, serviceMode: 'one_time' | 'ongoing', interpretedTitle, rationale, clarifyingQuestions: [{ key, label, question }] }",
        ].join(" "),
        userPrompt: JSON.stringify({
          rawPrompt,
          structuredContext,
          operatingRules: operatingRules
            .filter((r) => r.active)
            .map((r) => `[${r.category}] ${r.ruleText}`),
          capabilities: registrySummary,
        }),
      });

      const capability =
        findCapabilityById(aiResult.capabilityId) ??
        CAPABILITY_REGISTRY.find((c) => c.category === "B")!;

      const missingInputs = (aiResult.clarifyingQuestions ?? []).filter(
        (q) => !structuredContext[q.key]?.trim()
      );

      const clarificationMessage =
        missingInputs.length > 0
          ? [
              `To scope this accurately, I need ${
                missingInputs.length === 1 ? "one detail" : `${missingInputs.length} details`
              }:`,
              ...missingInputs.map((m, i) => `${i + 1}. ${m.question}`),
            ].join("\n")
          : null;

      return {
        capability,
        serviceMode: aiResult.serviceMode === "ongoing" ? "ongoing" : "one_time",
        missingInputs,
        clarificationMessage,
        rationale: aiResult.rationale,
        interpretedTitle:
          aiResult.interpretedTitle?.trim() ||
          (rawPrompt.length > 72 ? `${rawPrompt.slice(0, 69)}...` : rawPrompt),
        aiPowered: true,
      };
    } catch {
      // Fall through to honest unconfigured/fallback routing
    }
  }

  // Honest non-AI fallback when AI key is not configured or unavailable:
  const lower = rawPrompt.toLowerCase();
  const isLeadEnquiry = ["lead", "enquiry", "enquiries", "inquiry", "inquiries"].some((k) =>
    lower.includes(k)
  );
  const isWebhookWorkflow =
    ["webhook", "zapier", "make.com", "n8n", "slack"].some((k) => lower.includes(k)) &&
    !lower.includes("website");
  const isCustomBuild = [
    "make a website",
    "build a website",
    "landing page",
    "web app",
    "mobile app",
    "logo",
    "call ",
    "phone ",
    "negotiate",
  ].some((k) => lower.includes(k));
  const isResearch =
    /https?:\/\//i.test(rawPrompt) ||
    ["research", "compare", "competitor", "positioning", "market", "analyze", "analyse"].some((k) =>
      lower.includes(k)
    );
  const isBriefOrPlan = [
    "brief",
    "checklist",
    "launch",
    "notes",
    "summary",
    "audit",
    "report",
    "plan ",
  ].some((k) => lower.includes(k));

  const chosen = isCustomBuild
    ? CAPABILITY_REGISTRY.find((c) => c.category === "B")!
    : isLeadEnquiry
    ? findCapabilityById("cap_lead_enquiry_triage")!
    : isResearch
    ? findCapabilityById("cap_web_research_brief")!
    : isBriefOrPlan
    ? findCapabilityById("cap_operational_brief")!
    : isWebhookWorkflow
    ? findCapabilityById("cap_workflow_automation")!
    : CAPABILITY_REGISTRY.find((c) => c.category === "B")!;

  const missingInputs = chosen.requiredInputs.filter(
    (input) => !structuredContext[input.key]?.trim()
  );

  return {
    capability: chosen,
    serviceMode: isLeadEnquiry ? "ongoing" : "one_time",
    missingInputs,
    clarificationMessage:
      missingInputs.length > 0
        ? [
            chosen.category === "B"
              ? "To get this scoped properly with our team, could you share:"
              : "To get this set up cleanly, I just need:",
            ...missingInputs.map((m, i) => `${i + 1}. ${m.question}`),
          ].join("\n\n")
        : null,
    rationale:
      chosen.category === "B"
        ? "This involves custom design or human judgment beyond automated workflows, so I'm bringing in our team to scope and deliver it with you."
        : `I can handle ${chosen.name.toLowerCase()} for you directly.`,
    interpretedTitle: rawPrompt.length > 72 ? `${rawPrompt.slice(0, 69)}...` : rawPrompt,
    aiPowered: false,
  };
}
