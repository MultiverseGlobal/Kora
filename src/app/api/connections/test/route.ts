import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { dispatchWebhookAction } from "@/lib/integrations/webhook";
import {
  listConnectionsForCustomer,
  recordAuditLog,
  saveConnection,
} from "@/lib/store/repository";

const TestSchema = z.object({
  id: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = TestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Connection id required." }, { status: 400 });
    }

    const list = await listConnectionsForCustomer(user.id);
    const conn = list.find((c) => c.id === parsed.data.id);
    if (!conn) {
      return NextResponse.json({ error: "Connection not found." }, { status: 404 });
    }
    if (!conn.webhookUrl) {
      return NextResponse.json(
        { error: "No webhook URL configured for this connection." },
        { status: 400 }
      );
    }

    const result = await dispatchWebhookAction(conn.webhookUrl, "kora.connection_test", {
      provider: conn.provider,
      accountLabel: conn.accountLabel,
      authorityLevel: conn.authorityLevel,
    });

    const now = new Date().toISOString();
    const updated = await saveConnection({
      ...conn,
      lastTestedAt: now,
      lastTestStatus: result.detail,
      updatedAt: now,
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: result.ok ? "connection.test_passed" : "connection.test_failed",
      entityType: "connection",
      entityId: conn.id,
      details: { detail: result.detail },
    });

    return NextResponse.json({ ok: result.ok, connection: updated, detail: result.detail });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
