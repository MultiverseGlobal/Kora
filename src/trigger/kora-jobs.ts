import { task } from "@trigger.dev/sdk";

export interface KoraJobPayload {
  jobId: string;
  customerId: string;
  payload: Record<string, unknown>;
}

async function notifyKoraJobWebhook(
  taskName: string,
  data: KoraJobPayload
): Promise<{ ok: boolean; status: number; detail: string }> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  const cronSecret = process.env.CRON_SECRET?.trim();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (cronSecret) {
    headers.Authorization = `Bearer ${cronSecret}`;
  }

  try {
    const res = await fetch(`${baseUrl}/api/jobs/run`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        source: "trigger.dev",
        task: taskName,
        ...data,
      }),
    });

    return {
      ok: res.ok,
      status: res.status,
      detail: res.ok
        ? `Triggered Kora job runner (HTTP ${res.status})`
        : `Job runner responded with HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      detail: err instanceof Error ? err.message : "Could not reach Kora job runner",
    };
  }
}

export const koraResponsibilityCheckin = task({
  id: "kora-responsibility-checkin",
  run: async (payload: KoraJobPayload) => {
    const result = await notifyKoraJobWebhook("kora-responsibility-checkin", payload);
    return {
      task: "kora-responsibility-checkin",
      jobId: payload.jobId,
      customerId: payload.customerId,
      ...result,
    };
  },
});

export const koraFollowupCheck = task({
  id: "kora-followup-check",
  run: async (payload: KoraJobPayload) => {
    const result = await notifyKoraJobWebhook("kora-followup-check", payload);
    return {
      task: "kora-followup-check",
      jobId: payload.jobId,
      customerId: payload.customerId,
      ...result,
    };
  },
});

export const koraExecuteWorkflow = task({
  id: "kora-execute-workflow",
  run: async (payload: KoraJobPayload) => {
    const result = await notifyKoraJobWebhook("kora-execute-workflow", payload);
    return {
      task: "kora-execute-workflow",
      jobId: payload.jobId,
      customerId: payload.customerId,
      ...result,
    };
  },
});
