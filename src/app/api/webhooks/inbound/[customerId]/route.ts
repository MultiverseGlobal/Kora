import { NextResponse } from "next/server";
import {
  addMessage,
  addNotification,
  listResponsibilitiesForCustomer,
  recordAuditLog,
  saveRequest,
} from "@/lib/store/repository";
import { dispatchDurableJob } from "@/lib/workflows/durable";
import { ServiceRequest } from "@/types/domain";

/**
 * Inbound Event Trigger Endpoint.
 * External services (Gmail, Slack, HubSpot, Zapier, Make, n8n, custom apps)
 * can POST JSON events here to wake Kora up autonomously.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ customerId: string }> }
) {
  const { customerId } = await params;
  if (!customerId) {
    return NextResponse.json({ error: "Missing customerId" }, { status: 400 });
  }

  const configuredSecret = process.env.INBOUND_WEBHOOK_SECRET?.trim();
  const providedSecret =
    req.headers.get("x-kora-secret") ??
    new URL(req.url).searchParams.get("secret");

  if (configuredSecret && providedSecret !== configuredSecret) {
    return NextResponse.json({ error: "Invalid inbound webhook secret." }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Expected JSON event payload." }, { status: 400 });
  }

  const source = String((body as Record<string, unknown>).source ?? "external_webhook");
  const event = String((body as Record<string, unknown>).event ?? "event.received");
  const summary = String(
    (body as Record<string, unknown>).summary ??
      (body as Record<string, unknown>).message ??
      (body as Record<string, unknown>).title ??
      `Inbound ${source} event (${event})`
  );

  const now = new Date().toISOString();
  const responsibilities = await listResponsibilitiesForCustomer(customerId);
  const activeResponsibilities = responsibilities.filter((r) => r.status === "active");

  const requestId = crypto.randomUUID();
  const request: ServiceRequest = {
    id: requestId,
    customerId,
    title: `${source}: ${event}`.slice(0, 90),
    rawPrompt: `Inbound event from ${source} (${event}):\n${summary}\n\nPayload:\n${JSON.stringify(
      body,
      null,
      2
    ).slice(0, 1500)}`,
    status: "intake",
    capabilityCategory: "A",
    capabilityId: "cap_workflow_automation",
    serviceMode: activeResponsibilities.length > 0 ? "ongoing" : "one_time",
    engagementType: activeResponsibilities.length > 0 ? "responsibility" : "task",
    intentType: "action",
    structuredContext: {
      inboundSource: source,
      inboundEvent: event,
      matchedResponsibilities: String(activeResponsibilities.length),
    },
    createdAt: now,
    updatedAt: now,
  };

  await saveRequest(request);
  await addMessage({
    id: crypto.randomUUID(),
    requestId,
    senderType: "system",
    content: `Inbound trigger received from ${source} (${event}). ${
      activeResponsibilities.length > 0
        ? `Matched ${activeResponsibilities.length} active responsibility(s).`
        : "Queued for your review in Kora."
    }`,
    createdAt: now,
  });

  const job = await dispatchDurableJob({
    customerId,
    jobType: "execute_workflow",
    payload: {
      requestId,
      source,
      event,
    },
  });

  await addNotification({
    id: crypto.randomUUID(),
    customerId,
    title: `Inbound trigger: ${source} (${event})`,
    body: summary.slice(0, 180),
    read: false,
    createdAt: now,
  });

  await recordAuditLog({
    actorId: source,
    actorRole: "system",
    action: "inbound_webhook.received",
    entityType: "service_request",
    entityId: requestId,
    details: { source, event, jobEngine: job.engine, jobId: job.jobId },
  });

  return NextResponse.json(
    {
      ok: true,
      requestId,
      jobId: job.jobId,
      engine: job.engine,
      matchedResponsibilities: activeResponsibilities.length,
    },
    { status: 201 }
  );
}
