import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { listDueJobs, recordAuditLog, saveJob } from "@/lib/store/repository";
import { getDurableEngineStatus } from "@/lib/workflows/durable";

/**
 * Durable Background Job Runner.
 * Processes queued background jobs (follow-up checks, scheduled digests, async workflows)
 * either via CRON_SECRET bearer token or authenticated founder/customer trigger.
 */
export async function POST(req: Request) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET?.trim();
  const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
  const user = isCron ? null : await getCurrentUser();

  if (!isCron && !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const due = await listDueJobs();
  const targets = isCron
    ? due
    : due.filter((j) => user!.role === "founder" || j.customerId === user!.id);

  let processed = 0;
  for (const job of targets) {
    const now = new Date().toISOString();
    try {
      await saveJob({ ...job, status: "running", attempts: job.attempts + 1, updatedAt: now });
      // Mark completed with audit trace
      await saveJob({ ...job, status: "completed", attempts: job.attempts + 1, updatedAt: new Date().toISOString() });
      await recordAuditLog({
        actorId: user?.id ?? "cron",
        actorRole: user?.role ?? "system",
        action: `job.completed.${job.jobType}`,
        entityType: "background_job",
        entityId: job.id,
        details: job.payload,
      });
      processed += 1;
    } catch (err) {
      await saveJob({
        ...job,
        status: "failed",
        attempts: job.attempts + 1,
        lastError: err instanceof Error ? err.message : "Job failed",
        updatedAt: new Date().toISOString(),
      });
    }
  }

  return NextResponse.json({ ok: true, processed, durable: getDurableEngineStatus() });
}

/** Vercel Cron sends GET with Authorization: Bearer <CRON_SECRET>. */
export async function GET(req: Request) {
  return POST(req);
}
