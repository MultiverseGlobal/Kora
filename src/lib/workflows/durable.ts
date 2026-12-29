import { BackgroundJob } from "@/types/domain";
import { recordAuditLog, saveJob } from "@/lib/store/repository";

export type DurableEngine = "inngest" | "trigger" | "local";

export interface DurableEngineStatus {
  inngestConfigured: boolean;
  triggerConfigured: boolean;
  activePrimary: DurableEngine;
  fallbackChain: DurableEngine[];
}

export function getDurableEngineStatus(): DurableEngineStatus {
  const inngestConfigured = Boolean(process.env.INNGEST_EVENT_KEY?.trim());
  const triggerConfigured = Boolean(process.env.TRIGGER_SECRET_KEY?.trim());

  const chain: DurableEngine[] = [];
  if (inngestConfigured) chain.push("inngest");
  if (triggerConfigured) chain.push("trigger");
  chain.push("local");

  return {
    inngestConfigured,
    triggerConfigured,
    activePrimary: chain[0],
    fallbackChain: chain,
  };
}

/**
 * Dispatches a durable background job with automatic fallback:
 * Inngest -> Trigger.dev -> Local Postgres/Repository Queue.
 */
export async function dispatchDurableJob(params: {
  customerId: string;
  jobType: BackgroundJob["jobType"];
  payload: Record<string, unknown>;
  runAfter?: string;
}): Promise<{
  jobId: string;
  engine: DurableEngine;
  detail: string;
}> {
  const jobId = crypto.randomUUID();
  const now = new Date().toISOString();
  const runAfter = params.runAfter ?? now;

  // Persist locally first so Kora always has a verifiable audit record
  const job: BackgroundJob = {
    id: jobId,
    customerId: params.customerId,
    jobType: params.jobType,
    payload: params.payload,
    status: "queued",
    attempts: 0,
    runAfter,
    createdAt: now,
    updatedAt: now,
  };
  await saveJob(job);

  const inngestEventKey = process.env.INNGEST_EVENT_KEY?.trim();
  const triggerSecretKey = process.env.TRIGGER_SECRET_KEY?.trim();

  // 1. Try Inngest event dispatch
  if (inngestEventKey) {
    try {
      const res = await fetch(`https://inn.gs/e/${encodeURIComponent(inngestEventKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `kora/${params.jobType}`,
          data: {
            jobId,
            customerId: params.customerId,
            payload: params.payload,
          },
        }),
      });
      if (res.ok) {
        await recordAuditLog({
          actorId: params.customerId,
          actorRole: "system",
          action: "job.dispatched.inngest",
          entityType: "background_job",
          entityId: jobId,
          details: { jobType: params.jobType },
        });
        return {
          jobId,
          engine: "inngest",
          detail: "Dispatched to Inngest durable execution.",
        };
      }
    } catch {
      // Fall through to Trigger.dev
    }
  }

  // 2. Fallback to Trigger.dev task trigger
  if (triggerSecretKey) {
    try {
      const taskId = `kora-${params.jobType.replace(/_/g, "-")}`;
      const res = await fetch(
        `https://api.trigger.dev/api/v1/tasks/${encodeURIComponent(taskId)}/trigger`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${triggerSecretKey}`,
          },
          body: JSON.stringify({
            payload: {
              jobId,
              customerId: params.customerId,
              payload: params.payload,
            },
          }),
        }
      );
      if (res.ok) {
        await recordAuditLog({
          actorId: params.customerId,
          actorRole: "system",
          action: "job.dispatched.trigger",
          entityType: "background_job",
          entityId: jobId,
          details: { jobType: params.jobType },
        });
        return {
          jobId,
          engine: "trigger",
          detail: "Dispatched to Trigger.dev durable worker.",
        };
      }
    } catch {
      // Fall through to local queue
    }
  }

  // 3. Fallback: Local Postgres/Repository queue (processed by /api/jobs/run)
  await recordAuditLog({
    actorId: params.customerId,
    actorRole: "system",
    action: "job.queued.local",
    entityType: "background_job",
    entityId: jobId,
    details: { jobType: params.jobType },
  });

  return {
    jobId,
    engine: "local",
    detail: "Queued in Kora local job queue (processed via /api/jobs/run).",
  };
}
