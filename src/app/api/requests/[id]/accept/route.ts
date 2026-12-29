import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import {
  addMessage,
  addTimelineEvent,
  getRequestBundle,
  recordAuditLog,
  saveEscalation,
  saveOperatingRule,
  saveRequest,
} from "@/lib/store/repository";

const AcceptSchema = z.object({
  decision: z.enum(["accept", "request_correction"]),
  notes: z.string().max(2000).optional(),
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
    if (bundle.request.customerId !== user.id && user.role !== "founder") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (bundle.request.status !== "completed") {
      return NextResponse.json(
        { error: "Only completed outcomes can be accepted or sent for correction." },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = AcceptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid acceptance payload." }, { status: 400 });
    }

    const now = new Date().toISOString();

    if (parsed.data.decision === "accept") {
      const updated = await saveRequest({
        ...bundle.request,
        acceptanceStatus: "accepted",
        acceptanceNotes: parsed.data.notes?.trim() || undefined,
        acceptedAt: now,
        updatedAt: now,
      });

      await addTimelineEvent({
        requestId: id,
        stage: "delivery_accepted",
        label: "Outcome accepted by customer",
        actor: user.email,
      });

      await recordAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "delivery.accepted",
        entityType: "request",
        entityId: id,
        details: {},
      });

      return NextResponse.json({ request: updated });
    }

    const notes =
      parsed.data.notes?.trim() || "Customer requested a correction to the delivered outcome.";

    const updated = await saveRequest({
      ...bundle.request,
      status: "escalated",
      acceptanceStatus: "correction_requested",
      acceptanceNotes: notes,
      updatedAt: now,
    });

    await addMessage({
      id: crypto.randomUUID(),
      requestId: id,
      senderType: "customer",
      content: `Requested correction: ${notes}`,
      createdAt: now,
    });
    await saveOperatingRule({
      id: crypto.randomUUID(),
      customerId: bundle.request.customerId,
      category: "general",
      ruleText: `Quality preference learned from delivery feedback: ${notes.slice(0, 240)}`,
      active: true,
      createdAt: now,
    });

    await saveEscalation({
      id: crypto.randomUUID(),
      requestId: id,
      customerId: bundle.request.customerId,
      customerEmail: user.email,
      reason: `Delivery correction requested: ${notes}`,
      status: "open",
      createdAt: now,
      updatedAt: now,
    });

    await addTimelineEvent({
      requestId: id,
      stage: "correction_requested",
      label: "Correction requested — routed to team",
      detail: notes,
      actor: user.email,
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "delivery.correction_requested",
      entityType: "request",
      entityId: id,
      details: { notes },
    });

    return NextResponse.json({ request: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to record acceptance." }, { status: 500 });
  }
}
