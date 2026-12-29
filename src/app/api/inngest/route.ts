import { NextResponse } from "next/server";
import { listDueJobs, recordAuditLog, saveJob } from "@/lib/store/repository";

/**
 * Inngest-compatible webhook endpoint (/api/inngest).
 * Allows Inngest to discover Kora's durable functions and execute step callbacks
 * without requiring a separate worker server.
 */
export async function GET() {
  return NextResponse.json({
    appId: "kora-service-os",
    framework: "nextjs",
    configured: Boolean(process.env.INNGEST_EVENT_KEY?.trim()),
    functions: ["kora/responsibility_tick", "kora/follow_up_check", "kora/digest"],
  });
}

export async function PUT() {
  return NextResponse.json({ ok: true, appId: "kora-service-os" });
}

export async function POST(req: Request) {
  const signingKey = process.env.INNGEST_SIGNING_KEY?.trim();
  const signature = req.headers.get("x-inngest-signature");
  if (signingKey && !signature) {
    return NextResponse.json({ error: "Missing Inngest signature" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const jobId = body?.event?.data?.jobId as string | undefined;

  if (jobId) {
    const due = await listDueJobs();
    const target = due.find((j) => j.id === jobId);
    if (target) {
      const now = new Date().toISOString();
      await saveJob({ ...target, status: "completed", attempts: target.attempts + 1, updatedAt: now });
      await recordAuditLog({
        actorId: "inngest",
        actorRole: "system",
        action: `job.completed.inngest.${target.jobType}`,
        entityType: "background_job",
        entityId: target.id,
        details: target.payload,
      });
    }
  }

  return NextResponse.json({ ok: true, handled: Boolean(jobId) });
}
