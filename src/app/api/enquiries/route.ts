import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, requireUser } from "@/lib/auth/session";
import { completeJson, isAIConfigured } from "@/lib/ai/client";
import { sendOutboundEmail } from "@/lib/integrations/email";
import { dispatchWebhookAction } from "@/lib/integrations/webhook";
import {
  addNotification,
  enqueueJob,
  getProfileById,
  listConnectionsForCustomer,
  listEnquiriesForCustomer,
  listOperatingRules,
  recordAuditLog,
  saveEnquiry,
} from "@/lib/store/repository";
import { LeadEnquiry, OperatingRule } from "@/types/domain";

const CreateEnquirySchema = z.object({
  workspaceId: z.string().min(1).optional(),
  senderName: z.string().min(1).max(100),
  senderEmail: z.string().email(),
  message: z.string().min(5).max(4000),
});

const PatchEnquirySchema = z.object({
  id: z.string().min(1),
  status: z.enum(["approved", "declined"]).optional(),
  followUpStatus: z.enum(["none", "scheduled", "due", "completed"]).optional(),
  draftReply: z.string().max(4000).optional(),
});

interface AITriageResult {
  priority: "high" | "medium" | "low";
  qualificationReason: string;
  draftReply: string;
}

async function triageEnquiry(
  senderName: string,
  message: string,
  companyName?: string,
  rules: OperatingRule[] = []
): Promise<AITriageResult> {
  const activeRules = rules.filter((r) => r.active);
  if (isAIConfigured()) {
    try {
      return await completeJson<AITriageResult>({
        systemPrompt: [
          `You are Kora, triaging an incoming customer enquiry for ${companyName || "this business"}.`,
          "Follow all provided operatingRules strictly (tone, qualification, pricing, boundaries).",
          "Assess priority ('high' | 'medium' | 'low'), explain qualificationReason in 1 concise sentence, and write a warm, clear, professional draftReply.",
          "Return valid JSON: { priority, qualificationReason, draftReply }.",
        ].join(" "),
        userPrompt: JSON.stringify({
          senderName,
          message,
          operatingRules: activeRules.map((r) => `[${r.category}] ${r.ruleText}`),
        }),
      });
    } catch {
      // Fall through to deterministic rule triage
    }
  }

  const lower = message.toLowerCase();
  const highSignals = ["urgent", "quote", "budget", "book", "hire", "asap", "this week", "pricing"];
  const isHigh = highSignals.some((s) => lower.includes(s)) || message.length > 140;
  const rulesNote =
    activeRules.length > 0
      ? ` Applied ${activeRules.length} stored operating rule(s).`
      : "";

  return {
    priority: isHigh ? "high" : "medium",
    qualificationReason: `${
      isHigh
        ? "Rule-based triage: message includes buying/scheduling intent or detailed scope"
        : "Rule-based triage: general enquiry requiring a brief clarifying reply"
    }.${rulesNote} (Add OPENAI_API_KEY for AI triage.)`,
    draftReply: `Hi ${senderName},\n\nThanks for reaching out${companyName ? ` to ${companyName}` : ""}. We received your message and would love to help. Could you share your preferred timeline and any specific constraints so we can give you an accurate next step?\n\nBest,\n${companyName || "Our Team"}`,
  };
}

export async function GET() {
  try {
    const user = await requireUser();
    const raw = await listEnquiriesForCustomer(user.id);
    const nowMs = Date.now();
    // Auto-flag any scheduled follow-up whose 48h window has passed
    const enquiries = await Promise.all(
      raw.map(async (item) => {
        if (
          item.followUpStatus === "scheduled" &&
          item.followUpAt &&
          new Date(item.followUpAt).getTime() <= nowMs
        ) {
          return saveEnquiry({ ...item, followUpStatus: "due" });
        }
        return item;
      })
    );
    return NextResponse.json({ enquiries, userId: user.id });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = CreateEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please provide valid enquiry details." }, { status: 400 });
  }

  const currentUser = await getCurrentUser();
  const targetCustomerId = parsed.data.workspaceId ?? currentUser?.id;
  if (!targetCustomerId) {
    return NextResponse.json({ error: "Workspace ID or authentication required." }, { status: 401 });
  }

  const owner = await getProfileById(targetCustomerId);
  if (!owner) {
    return NextResponse.json({ error: "Workspace not found." }, { status: 404 });
  }

  const rules = await listOperatingRules(owner.id);
  const triage = await triageEnquiry(
    parsed.data.senderName.trim(),
    parsed.data.message.trim(),
    owner.companyName,
    rules
  );

  const now = new Date().toISOString();
  const item: LeadEnquiry = {
    id: crypto.randomUUID(),
    customerId: owner.id,
    senderName: parsed.data.senderName.trim(),
    senderEmail: parsed.data.senderEmail.trim(),
    message: parsed.data.message.trim(),
    priority: triage.priority,
    qualificationReason: triage.qualificationReason,
    draftReply: triage.draftReply,
    status: "pending_approval",
    createdAt: now,
    updatedAt: now,
  };

  await saveEnquiry(item);

  await addNotification({
    id: crypto.randomUUID(),
    customerId: owner.id,
    title: `New ${item.priority.toUpperCase()} priority enquiry from ${item.senderName}`,
    body: `Kora drafted a reply and queued it for your approval.`,
    read: false,
    createdAt: now,
  });

  await recordAuditLog({
    actorId: currentUser?.id ?? owner.id,
    actorRole: currentUser ? currentUser.role : "system",
    action: "enquiry.triaged",
    entityType: "enquiry",
    entityId: item.id,
    details: { priority: item.priority, aiPowered: isAIConfigured() },
  });

  return NextResponse.json({ enquiry: item }, { status: 201 });
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = PatchEnquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
    }

    const list = await listEnquiriesForCustomer(user.id);
    const existing = list.find((e) => e.id === parsed.data.id);
    if (!existing) {
      return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    }

    const draftReply = parsed.data.draftReply ?? existing.draftReply;
    const now = new Date().toISOString();

    let deliveryStatus: LeadEnquiry["deliveryStatus"] = existing.deliveryStatus ?? "not_sent";
    let deliveryDetail = existing.deliveryDetail;
    let sentAt = existing.sentAt;
    let followUpAt = existing.followUpAt;
    let followUpStatus = parsed.data.followUpStatus ?? existing.followUpStatus ?? "none";
    const nextStatus = parsed.data.status ?? existing.status;

    if (parsed.data.status === "approved") {
      const emailResult = await sendOutboundEmail({
        to: existing.senderEmail,
        subject: `Re: Your enquiry (${user.companyName || "Our Team"})`,
        text: draftReply,
        replyTo: user.email,
      });

      if (emailResult.sent) {
        deliveryStatus = "sent";
        deliveryDetail = emailResult.detail;
        sentAt = now;
      } else {
        deliveryStatus = emailResult.detail.includes("not configured") ? "not_sent" : "failed";
        deliveryDetail = emailResult.detail;
      }

      // Schedule automatic 48-hour follow-up check + durable background job
      followUpAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
      followUpStatus = "scheduled";

      await enqueueJob({
        id: crypto.randomUUID(),
        customerId: user.id,
        jobType: "followup_check",
        status: "queued",
        payload: { enquiryId: existing.id, senderEmail: existing.senderEmail },
        runAfter: followUpAt,
        attempts: 0,
        createdAt: now,
        updatedAt: now,
      });

      // Dispatch to any active connected webhooks (Zapier/Make/n8n/CRM)
      const connections = await listConnectionsForCustomer(user.id);
      const activeWebhooks = connections.filter(
        (c) => c.status === "connected" && Boolean(c.webhookUrl)
      );
      for (const conn of activeWebhooks) {
        const whResult = await dispatchWebhookAction(conn.webhookUrl!, "kora.enquiry_approved", {
          enquiryId: existing.id,
          senderName: existing.senderName,
          senderEmail: existing.senderEmail,
          priority: existing.priority,
          approvedReply: draftReply,
        });
        await recordAuditLog({
          actorId: user.id,
          actorRole: "system",
          action: whResult.ok ? "webhook.dispatched" : "webhook.failed",
          entityType: "connection",
          entityId: conn.id,
          details: { event: "kora.enquiry_approved", detail: whResult.detail },
        });
      }
    }

    const updated: LeadEnquiry = {
      ...existing,
      status: nextStatus,
      draftReply,
      deliveryStatus,
      deliveryDetail,
      sentAt,
      followUpAt,
      followUpStatus,
      updatedAt: now,
    };
    await saveEnquiry(updated);

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: `enquiry.${updated.status}`,
      entityType: "enquiry",
      entityId: updated.id,
      details: {
        senderEmail: updated.senderEmail,
        deliveryStatus: updated.deliveryStatus,
      },
    });

    return NextResponse.json({ enquiry: updated });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
