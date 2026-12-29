import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { completeJson, isAIConfigured } from "@/lib/ai/client";
import {
  addNotification,
  listAllResponsibilities,
  listEnquiriesForCustomer,
  listResponsibilitiesForCustomer,
  recordAuditLog,
  saveResponsibility,
} from "@/lib/store/repository";
import { OngoingResponsibility } from "@/types/domain";

const RunSchema = z.object({
  responsibilityId: z.string().min(1).optional(),
});

async function generateDigestReport(
  item: OngoingResponsibility
): Promise<string> {
  const enquiries = await listEnquiriesForCustomer(item.customerId);
  const pendingCount = enquiries.filter((e) => e.status === "pending_approval").length;
  const approvedCount = enquiries.filter((e) => e.status === "approved").length;
  const highPriority = enquiries.filter(
    (e) => e.status === "pending_approval" && e.priority === "high"
  ).length;

  if (isAIConfigured()) {
    try {
      const result = await completeJson<{ report: string }>({
        systemPrompt: [
          "You are Kora, generating a concise recurring responsibility check-in report.",
          "Summarize what was checked based on actual data provided. Never invent metrics.",
          "Return valid JSON: { report: string }.",
        ].join(" "),
        userPrompt: JSON.stringify({
          title: item.title,
          scope: item.scope,
          expectedOutcomes: item.expectedOutcomes,
          enquiryStats: {
            total: enquiries.length,
            pendingApproval: pendingCount,
            highPriorityPending: highPriority,
            approved: approvedCount,
          },
        }),
      });
      if (result.report?.trim()) return result.report.trim();
    } catch {
      // Fall through to deterministic summary
    }
  }

  return `Check-in completed (${new Date().toLocaleDateString()}): ${enquiries.length} total enquiries (${pendingCount} awaiting approval, ${highPriority} high-priority, ${approvedCount} approved).`;
}

/**
 * Executes active ongoing responsibilities.
 * Supports:
 * 1. Authenticated user triggering their own responsibility ("Run Check-in Now").
 * 2. Scheduled cron invocation via Authorization: Bearer <CRON_SECRET>.
 */
export async function POST(req: Request) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET?.trim();
  const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  const user = isCron ? null : await getCurrentUser();
  if (!isCron && !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const parsed = RunSchema.safeParse(body);
  const targetId = parsed.success ? parsed.data.responsibilityId : undefined;

  const all = isCron
    ? await listAllResponsibilities()
    : await listResponsibilitiesForCustomer(user!.id);

  const targets = all.filter(
    (r) => r.status === "active" && (!targetId || r.id === targetId)
  );

  const now = new Date().toISOString();
  const updated: OngoingResponsibility[] = [];

  for (const item of targets) {
    const report = await generateDigestReport(item);
    const saved = await saveResponsibility({
      ...item,
      lastReport: report,
      lastCheckedAt: now,
      updatedAt: now,
    });
    updated.push(saved);

    await addNotification({
      id: crypto.randomUUID(),
      customerId: item.customerId,
      title: `Check-in complete: ${item.title}`,
      body: report,
      read: false,
      createdAt: now,
    });

    await recordAuditLog({
      actorId: user?.id ?? "cron",
      actorRole: user?.role ?? "system",
      action: "responsibility.checked_in",
      entityType: "responsibility",
      entityId: item.id,
      details: { report },
    });
  }

  return NextResponse.json({ ok: true, ranCount: updated.length, responsibilities: updated });
}

/** Vercel Cron sends GET with Authorization: Bearer <CRON_SECRET>. */
export async function GET(req: Request) {
  return POST(req);
}
