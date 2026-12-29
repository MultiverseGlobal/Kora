import { NextResponse } from "next/server";
import { z } from "zod";
import { requireFounder } from "@/lib/auth/session";
import {
  addMessage,
  addNotification,
  addTimelineEvent,
  getRequestBundle,
  listAllRequests,
  listAllResponsibilities,
  listAuditLogs,
  listEscalations,
  recordAuditLog,
  saveEscalation,
  saveProposal,
  saveRequest,
} from "@/lib/store/repository";

const UpdateEscalationSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["open", "in_review", "awaiting_customer", "resolved"]),
  founderNotes: z.string().max(2000).optional(),
  customerReply: z.string().max(2000).optional(),
  priceDisplay: z.string().max(200).optional(),
  quotationStatus: z.enum(["not_required", "draft", "sent", "accepted", "declined"]).optional(),
  paymentStatus: z
    .enum(["not_required", "pending_quote", "unpaid", "invoiced_manually", "paid", "waived"])
    .optional(),
  finalOutcomeSummary: z.string().max(4000).optional(),
});

export async function GET() {
  try {
    await requireFounder();
    const [escalations, requests, responsibilities, auditLogs] = await Promise.all([
      listEscalations(),
      listAllRequests(),
      listAllResponsibilities(),
      listAuditLogs(40),
    ]);
    return NextResponse.json({ escalations, requests, responsibilities, auditLogs });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Founder access required" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load founder dashboard." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const founder = await requireFounder();
    const body = await req.json().catch(() => null);
    const parsed = UpdateEscalationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid escalation update." }, { status: 400 });
    }

    const escalations = await listEscalations();
    const existing = escalations.find((e) => e.id === parsed.data.id);
    if (!existing) {
      return NextResponse.json({ error: "Escalation not found." }, { status: 404 });
    }

    const now = new Date().toISOString();
    const updated = {
      ...existing,
      status: parsed.data.status,
      founderNotes: parsed.data.founderNotes ?? existing.founderNotes,
      updatedAt: now,
    };
    await saveEscalation(updated);

    if (parsed.data.priceDisplay || parsed.data.quotationStatus || parsed.data.paymentStatus) {
      const bundle = await getRequestBundle(existing.requestId);
      if (bundle?.proposal) {
        await saveProposal({
          ...bundle.proposal,
          priceDisplay: parsed.data.priceDisplay ?? bundle.proposal.priceDisplay,
          quotationStatus: parsed.data.quotationStatus ?? bundle.proposal.quotationStatus,
          paymentStatus: parsed.data.paymentStatus ?? bundle.proposal.paymentStatus,
        });
        await addTimelineEvent({
          requestId: existing.requestId,
          stage: "awaiting_approval",
          label: parsed.data.paymentStatus
            ? `Payment status updated: ${parsed.data.paymentStatus}`
            : "Quotation updated by founder",
          detail: parsed.data.priceDisplay ?? bundle.proposal.priceDisplay,
          actor: founder.email,
        });
      }
    }

    if (parsed.data.finalOutcomeSummary?.trim()) {
      const bundle = await getRequestBundle(existing.requestId);
      if (bundle?.request) {
        await saveRequest({
          ...bundle.request,
          status: "completed",
          completionSummary: parsed.data.finalOutcomeSummary.trim(),
          updatedAt: now,
        });
        await addTimelineEvent({
          requestId: existing.requestId,
          stage: "completed",
          label: "Outcome recorded & closed by founder",
          detail: parsed.data.finalOutcomeSummary.trim(),
          actor: founder.email,
        });
      }
    }

    if (parsed.data.customerReply?.trim()) {
      await addMessage({
        id: crypto.randomUUID(),
        requestId: existing.requestId,
        senderType: "founder",
        content: parsed.data.customerReply.trim(),
        createdAt: now,
      });
      await addNotification({
        id: crypto.randomUUID(),
        customerId: existing.customerId,
        requestId: existing.requestId,
        title: "Founder update on your request",
        body: parsed.data.customerReply.trim(),
        read: false,
        createdAt: now,
      });
    }

    await recordAuditLog({
      actorId: founder.id,
      actorRole: founder.role,
      action: "escalation.updated",
      entityType: "escalation",
      entityId: updated.id,
      details: { status: updated.status },
    });

    return NextResponse.json({ escalation: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Founder access required" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update escalation." }, { status: 500 });
  }
}
