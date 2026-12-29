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
          "You are Pleroma's request interpreter and capability assessor.",
          "Classify the user's request strictly against the provided Capability Registry.",
          "Never invent capabilities that are not in the registry.",
          "Category A = independently executable; Category B = human-assisted (founder consultation); Category C = unsupported.",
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

  // Honest non-AI fallback when OPENAI_API_KEY is not configured:
  // Match deterministic built-in capabilities (lead triage or webhook workflow) when clear,
  // otherwise route to human-assisted review without fabricating AI claims.
  const lower = rawPrompt.toLowerCase();
  const isLeadEnquiry = ["lead", "enquiry", "enquiries", "inquiry", "inquiries"].some((k) =>
    lower.includes(k)
  );
  const isWebhookWorkflow = ["webhook", "zapier", "make", "n8n", "slack"].some((k) =>
    lower.includes(k)
  );

  const chosen = isLeadEnquiry
    ? findCapabilityById("cap_lead_enquiry_triage")!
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
              ? "AI model key (OPENAI_API_KEY) is not configured yet, so I am routing this for human-assisted scoping."
              : `To set up ${chosen.name}, I just need:`,
            ...missingInputs.map((m, i) => `${i + 1}. ${m.question}`),
          ].join("\n\n")
        : null,
    rationale:
      chosen.category === "B"
        ? "AI interpretation is not configured (OPENAI_API_KEY missing). Routed to human-assisted review so no capability is guessed or fabricated."
        : `Matched ${chosen.name} (${chosen.availability}).`,
    interpretedTitle: rawPrompt.length > 72 ? `${rawPrompt.slice(0, 69)}...` : rawPrompt,
    aiPowered: false,
  };
}
