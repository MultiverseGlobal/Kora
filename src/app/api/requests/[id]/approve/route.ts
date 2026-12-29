import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { findCapabilityById } from "@/lib/capabilities/registry";
import { assertExecutionAllowed } from "@/lib/domain/state-machine";
import { executeAndVerifyCapability } from "@/lib/execution/runner";
import { dispatchWebhookAction } from "@/lib/integrations/webhook";
import {
  addMessage,
  addNotification,
  addTimelineEvent,
  getRequestBundle,
  listConnectionsForCustomer,
  listOperatingRules,
  recordAuditLog,
  saveEscalation,
  saveExecutionRun,
  saveOperatingRule,
  saveProposal,
  saveRequest,
} from "@/lib/store/repository";

const ApproveSchema = z.object({
  decision: z.enum(["approve", "reject", "request_changes"]),
  changeNotes: z.string().max(2000).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const bundle = await getRequestBundle(id);

    if (!bundle || !bundle.proposal) {
      return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
    }
    if (bundle.request.customerId !== user.id && user.role !== "founder") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = ApproveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid decision." }, { status: 400 });
    }

    const now = new Date().toISOString();

    if (parsed.data.decision === "request_changes") {
      const notes = parsed.data.changeNotes?.trim() || "Customer requested scope adjustments.";
      await saveProposal({
        ...bundle.proposal,
        approvalStatus: "revision_requested",
        changeRequestNotes: notes,
      });
      await saveRequest({
        ...bundle.request,
        status: "clarifying",
        updatedAt: now,
      });
      await addMessage({
        id: crypto.randomUUID(),
        requestId: id,
        senderType: "customer",
        content: `Requested changes to proposal: ${notes}`,
        createdAt: now,
      });
      await addTimelineEvent({
        requestId: id,
        stage: "clarification_required",
        label: "Changes requested on proposal",
        detail: notes,
        actor: user.email,
      });
      await saveOperatingRule({
        id: crypto.randomUUID(),
        customerId: bundle.request.customerId,
        category: "general",
        ruleText: `Preference learned from proposal tweak: ${notes.slice(0, 240)}`,
        active: true,
        createdAt: now,
      });
      await recordAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "proposal.revision_requested",
        entityType: "proposal",
        entityId: bundle.proposal.id,
        details: { requestId: id, notes },
      });
      return NextResponse.json({ ok: true, status: "clarifying" });
    }

    if (parsed.data.decision === "reject") {
      await saveProposal({
        ...bundle.proposal,
        approvalStatus: "rejected",
      });
      await saveRequest({
        ...bundle.request,
        status: "cancelled",
        updatedAt: now,
      });
      await addMessage({
        id: crypto.randomUUID(),
        requestId: id,
        senderType: "system",
        content: "Proposal declined by customer. No execution occurred.",
        createdAt: now,
      });
      await recordAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "proposal.rejected",
        entityType: "proposal",
        entityId: bundle.proposal.id,
        details: { requestId: id },
      });
      return NextResponse.json({ ok: true, status: "cancelled" });
    }

    // Customer approved
    const approvedProposal = {
      ...bundle.proposal,
      approvalStatus: "approved" as const,
      approvedAt: now,
      approvedBy: user.id,
    };
    await saveProposal(approvedProposal);

    const approvedRequest = {
      ...bundle.request,
      status: "approved" as const,
      updatedAt: now,
    };
    await saveRequest(approvedRequest);

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "proposal.approved",
      entityType: "proposal",
      entityId: approvedProposal.id,
      details: { requestId: id, paymentStatus: approvedProposal.paymentStatus },
    });
    await addTimelineEvent({
      requestId: id,
      stage: "work_started",
      label: "Proposal approved — work started",
      actor: user.email,
    });

    const capability = findCapabilityById(approvedRequest.capabilityId);
    if (!capability) {
      return NextResponse.json({ error: "Capability not found" }, { status: 400 });
    }

    // Category B: route to founder escalation inbox
    if (capability.category === "B") {
      await saveRequest({
        ...approvedRequest,
        status: "escalated",
        updatedAt: new Date().toISOString(),
      });
      await saveEscalation({
        id: crypto.randomUUID(),
        requestId: id,
        customerId: approvedRequest.customerId,
        customerEmail: user.email,
        reason: "Customer approved consultation / human-assisted request.",
        status: "open",
        createdAt: now,
        updatedAt: now,
      });
      await addMessage({
        id: crypto.randomUUID(),
        requestId: id,
        senderType: "pleroma",
        content:
          "Approved. I've routed your request with full context to the Pleroma founder escalation inbox. You'll receive an update here shortly.",
        createdAt: new Date().toISOString(),
      });
      return NextResponse.json({ ok: true, status: "escalated" });
    }

    // Category A: verify hard gate and execute
    assertExecutionAllowed(approvedRequest.status, approvedProposal.approvalStatus);

    const [operatingRules, connections] = await Promise.all([
      listOperatingRules(approvedRequest.customerId),
      listConnectionsForCustomer(approvedRequest.customerId),
    ]);
    const { run, deliverable, assignments, completionSummary } =
      await executeAndVerifyCapability(
        approvedRequest,
        capability,
        operatingRules,
        connections
      );
    await saveExecutionRun(run);

    for (const assignment of assignments) {
      await addTimelineEvent({
        requestId: id,
        stage: assignment.role,
        label: assignment.customerFriendlyUpdate,
        detail: assignment.evidence,
        actor: "system",
      });
    }

    const finalStatus = run.verificationPassed ? "completed" : "failed";
    await saveRequest({
      ...approvedRequest,
      status: finalStatus,
      deliverable,
      completionSummary,
      updatedAt: new Date().toISOString(),
    });
    await addTimelineEvent({
      requestId: id,
      stage: finalStatus,
      label:
        finalStatus === "completed"
          ? "Verified & delivered"
          : "Execution failed verification",
      detail: completionSummary,
      actor: "system",
    });

    await addMessage({
      id: crypto.randomUUID(),
      requestId: id,
      senderType: "pleroma",
      content: completionSummary,
      createdAt: new Date().toISOString(),
    });

    await addNotification({
      id: crypto.randomUUID(),
      customerId: approvedRequest.customerId,
      requestId: id,
      title: finalStatus === "completed" ? "Outcome delivered & verified" : "Execution failed",
      body: completionSummary,
      read: false,
      createdAt: new Date().toISOString(),
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: "system",
      action: `execution.${finalStatus}`,
      entityType: "execution_run",
      entityId: run.id,
      details: {
        requestId: id,
        executionMode: run.executionMode,
        verificationPassed: run.verificationPassed,
      },
    });

    if (finalStatus === "completed") {
      const connections = await listConnectionsForCustomer(approvedRequest.customerId);
      const activeWebhooks = connections.filter(
        (c) => c.status === "connected" && Boolean(c.webhookUrl)
      );
      for (const conn of activeWebhooks) {
        const whResult = await dispatchWebhookAction(conn.webhookUrl!, "kora.outcome_delivered", {
          requestId: id,
          title: approvedRequest.title,
          summary: completionSummary,
        });
        await recordAuditLog({
          actorId: user.id,
          actorRole: "system",
          action: whResult.ok ? "webhook.dispatched" : "webhook.failed",
          entityType: "connection",
          entityId: conn.id,
          details: { event: "kora.outcome_delivered", detail: whResult.detail },
        });
      }
    }

    return NextResponse.json({ ok: true, status: finalStatus, run });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Approval failed." },
      { status: 500 }
    );
  }
}
