import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { findCapabilityById } from "@/lib/capabilities/registry";
import { assessRequest } from "@/lib/domain/classifier";
import {
  addMessage,
  addNotification,
  getRequestBundle,
  recordAuditLog,
  saveEscalation,
  saveOperatingRule,
  saveProposal,
  saveRequest,
} from "@/lib/store/repository";
import { ServiceProposal } from "@/types/domain";

const MessageSchema = z.object({
  content: z.string().min(1).max(4000),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const bundle = await getRequestBundle(id);

    if (!bundle) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }
    if (
      bundle.request.customerId !== user.id &&
      user.role !== "founder" &&
      user.role !== "operator"
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = MessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Message content is required." }, { status: 400 });
    }

    const now = new Date().toISOString();
    const content = parsed.data.content.trim();
    const senderType =
      user.role === "founder" && bundle.request.customerId !== user.id
        ? "founder"
        : "customer";

    await addMessage({
      id: crypto.randomUUID(),
      requestId: id,
      senderType,
      content,
      createdAt: now,
    });

    const request = { ...bundle.request, updatedAt: now };

    // If customer is answering clarification questions, populate missing required inputs
    if (senderType === "customer" && request.status === "clarifying") {
      const cap = findCapabilityById(request.capabilityId);
      const updatedContext = { ...request.structuredContext };
      if (cap) {
        const missing = cap.requiredInputs.filter((inp) => !updatedContext[inp.key]?.trim());
        if (missing.length > 0) {
          // Store customer's clarification response against remaining missing fields
          missing.forEach((m) => {
            updatedContext[m.key] = content;
          });
        }
      }
      request.structuredContext = updatedContext;
      await saveOperatingRule({
        id: crypto.randomUUID(),
        customerId: bundle.request.customerId,
        category: "general",
        ruleText: `Context shared by customer: ${content.slice(0, 240)}`,
        active: true,
        createdAt: now,
      });

      const reAssessment = await assessRequest(request.rawPrompt, updatedContext);
      const capability = reAssessment.capability;

      request.status = capability.category === "B" ? "proposed" : "proposed";
      await saveRequest(request);

      const proposal: ServiceProposal = {
        id: crypto.randomUUID(),
        requestId: id,
        scopeSummary: capability.description,
        approachSteps:
          capability.category === "B"
            ? [
                "Package your clarified requirements for founder review",
                "Hold brief consultation to confirm scope, pricing, and permissions",
                "Coordinate human-assisted delivery",
              ]
            : [
                "Validate clarified context",
                capability.executionMode === "simulated"
                  ? "Run MVP simulation & produce blueprint"
                  : "Execute capability & run verification checks",
                "Deliver verified outcome",
              ],
        estimatedTime: capability.estimatedTurnaround,
        requiredPermissions: capability.requiredPermissions,
        commercialModel: capability.category === "B" ? "consultation_required" : "free_pilot",
        priceDisplay:
          capability.category === "B"
            ? "Founder consultation (custom quote)"
            : "Free Pilot ($0 — manual invoicing deferred)",
        approvalStatus: "pending",
        paymentStatus: capability.category === "B" ? "pending_quote" : "not_required",
        createdAt: now,
      };

      await saveProposal(proposal);

      await addMessage({
        id: crypto.randomUUID(),
        requestId: id,
        senderType: "pleroma",
        content:
          capability.category === "B"
            ? "Thank you. Because this requires human judgment and custom coordination, I've prepared a proposal recommending a founder consultation. Approve below to send it to the escalation inbox."
            : "Thank you—I have everything I need. I've prepared a clear proposal below with scope, estimated time, cost, and permissions. Please review and approve to begin.",
        createdAt: new Date().toISOString(),
      });

      if (capability.category === "B") {
        await saveEscalation({
          id: crypto.randomUUID(),
          requestId: id,
          customerId: request.customerId,
          customerEmail: user.email,
          reason: reAssessment.rationale,
          status: "open",
          createdAt: now,
          updatedAt: now,
        });
      }

      await addNotification({
        id: crypto.randomUUID(),
        customerId: request.customerId,
        requestId: id,
        title: "Proposal ready",
        body: `Your proposal for "${request.title}" is ready for approval.`,
        read: false,
        createdAt: now,
      });

      await recordAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "proposal.created",
        entityType: "request",
        entityId: id,
        details: { category: capability.category, capabilityId: capability.id },
      });
    } else {
      await saveRequest(request);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to post message." }, { status: 500 });
  }
}
