import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { assessRequest } from "@/lib/domain/classifier";
import {
  addMessage,
  addNotification,
  addTimelineEvent,
  listNotificationsForCustomer,
  listOperatingRules,
  listRequestsForCustomer,
  recordAuditLog,
  saveEscalation,
  saveProposal,
  saveRequest,
} from "@/lib/store/repository";
import { RequestAttachment, ServiceProposal, ServiceRequest } from "@/types/domain";

const AttachmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  size: z.number(),
  type: z.string(),
  contentPreview: z.string().max(4000).optional(),
});

const CreateRequestSchema = z.object({
  prompt: z.string().min(5, "Please describe what you need in a bit more detail.").max(4000),
  attachments: z.array(AttachmentSchema).max(5).optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const [requests, notifications] = await Promise.all([
      listRequestsForCustomer(user.id),
      listNotificationsForCustomer(user.id),
    ]);
    return NextResponse.json({ requests, notifications });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = CreateRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request." },
        { status: 400 }
      );
    }

    const prompt = parsed.data.prompt.trim();
    const attachments: RequestAttachment[] = parsed.data.attachments ?? [];
    const attachmentContext =
      attachments.length > 0
        ? `\n\n[Attached files: ${attachments
            .map((a) => `${a.name}${a.contentPreview ? ` — ${a.contentPreview.slice(0, 400)}` : ""}`)
            .join("; ")}]`
        : "";

    const now = new Date().toISOString();
    const requestId = crypto.randomUUID();
    const operatingRules = await listOperatingRules(user.id);
    const assessment = await assessRequest(`${prompt}${attachmentContext}`, {}, operatingRules);
    const title = assessment.interpretedTitle;
    const { capability, serviceMode, missingInputs, clarificationMessage, rationale } = assessment;

    let status: ServiceRequest["status"] = "proposed";
    if (capability.category === "C") {
      status = "unsupported";
    } else if (missingInputs.length > 0) {
      status = "clarifying";
    }

    const newRequest: ServiceRequest = {
      id: requestId,
      customerId: user.id,
      title,
      rawPrompt: prompt,
      status,
      capabilityCategory: capability.category,
      capabilityId: capability.id,
      serviceMode,
      intentType: serviceMode === "ongoing" ? "ongoing_responsibility" : "deliverable",
      attachments,
      structuredContext: {},
      createdAt: now,
      updatedAt: now,
    };

    await saveRequest(newRequest);
    await addTimelineEvent({
      requestId,
      stage: "request_received",
      label: "Request received",
      detail: `Classified as Category ${capability.category}.`,
      actor: user.email,
    });

    await addMessage({
      id: crypto.randomUUID(),
      requestId,
      senderType: "customer",
      content: prompt,
      createdAt: now,
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "request.created",
      entityType: "request",
      entityId: requestId,
      details: {
        capabilityId: capability.id,
        category: capability.category,
        status,
      },
    });

    if (capability.category === "C") {
      await addMessage({
        id: crypto.randomUUID(),
        requestId,
        senderType: "pleroma",
        content: `I cannot reliably complete this request. ${rationale} Pleroma never pretends an unsupported service can be delivered.`,
        createdAt: new Date().toISOString(),
      });
      return NextResponse.json({ request: newRequest }, { status: 201 });
    }

    if (status === "clarifying" && clarificationMessage) {
      await addTimelineEvent({
        requestId,
        stage: "clarification_required",
        label: "Clarification requested",
        detail: `${missingInputs.length} question(s) asked.`,
        actor: "system",
      });
      await addMessage({
        id: crypto.randomUUID(),
        requestId,
        senderType: "pleroma",
        content: `${rationale}\n\n${clarificationMessage}`,
        createdAt: new Date().toISOString(),
      });
      return NextResponse.json({ request: newRequest }, { status: 201 });
    }

    // Otherwise create proposal directly
    const proposal: ServiceProposal = {
      id: crypto.randomUUID(),
      requestId,
      scopeSummary: capability.description,
      recommendedCadence: serviceMode === "ongoing" ? "retainer" : "one_time",
      cadenceRationale:
        serviceMode === "ongoing"
          ? "Best handled as an ongoing retainer with scheduled check-ins."
          : "Bounded one-off outcome with clear completion criteria.",
      includedItems: [
        "Context & requirement structuring",
        capability.executionMode === "human_assisted"
          ? "Founder-led scoping & consultation"
          : "Bounded execution & verification checks",
        "Final outcome delivery with completion summary",
      ],
      excludedItems: [
        "Unapproved external account modifications",
        capability.category === "B"
          ? "Final execution prior to agreed quotation"
          : "Ongoing recurring runs unless separately enabled",
      ],
      deliverables: [
        capability.category === "B"
          ? "Consultation & scoped execution plan"
          : "Verified outcome deliverable",
      ],
      verificationCriteria: capability.verificationRules,
      approachSteps: [
        "Confirm scope and constraints",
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
      quotationStatus: capability.category === "B" ? "draft" : "not_required",
      approvalStatus: "pending",
      paymentStatus: capability.category === "B" ? "pending_quote" : "not_required",
      createdAt: now,
    };

    await saveProposal(proposal);
    await addTimelineEvent({
      requestId,
      stage: "proposal_prepared",
      label: "Proposal prepared & awaiting approval",
      detail: proposal.priceDisplay,
      actor: "system",
    });

    if (capability.category === "B") {
      await saveEscalation({
        id: crypto.randomUUID(),
        requestId,
        customerId: user.id,
        customerEmail: user.email,
        reason: rationale,
        status: "open",
        createdAt: now,
        updatedAt: now,
      });
    }

    await addNotification({
      id: crypto.randomUUID(),
      customerId: user.id,
      requestId,
      title: "Proposal ready for your review",
      body: `Pleroma prepared a scope and proposal for "${title}".`,
      read: false,
      createdAt: now,
    });

    return NextResponse.json({ request: newRequest, proposal }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create request." },
      { status: 500 }
    );
  }
}
