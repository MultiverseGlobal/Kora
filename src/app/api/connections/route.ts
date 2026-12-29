import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import {
  listConnectionsForCustomer,
  recordAuditLog,
  saveConnection,
} from "@/lib/store/repository";
import { ConnectionItem } from "@/types/domain";

const CreateConnectionSchema = z.object({
  provider: z.string().min(2).max(80),
  accountLabel: z.string().min(2).max(120),
  webhookUrl: z.string().url().optional().or(z.literal("")),
  authorityLevel: z
    .enum(["ask_before_acting", "work_within_rules", "manage_responsibility"])
    .default("ask_before_acting"),
  allowedActions: z.array(z.string()).default(["Read context", "Prepare drafts"]),
  financialLimit: z.string().max(80).optional(),
});

const PatchConnectionSchema = z.object({
  id: z.string().min(1),
  authorityLevel: z
    .enum(["ask_before_acting", "work_within_rules", "manage_responsibility"])
    .optional(),
  status: z.enum(["connected", "paused", "revoked"]).optional(),
  financialLimit: z.string().max(80).optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const connections = await listConnectionsForCustomer(user.id);
    return NextResponse.json({ connections });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = CreateConnectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid connection details." }, { status: 400 });
    }

    const now = new Date().toISOString();
    const item: ConnectionItem = {
      id: crypto.randomUUID(),
      customerId: user.id,
      ...parsed.data,
      webhookUrl: parsed.data.webhookUrl?.trim() || undefined,
      status: "connected",
      createdAt: now,
      updatedAt: now,
    };
    await saveConnection(item);
    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "connection.created",
      entityType: "connection",
      entityId: item.id,
      details: { provider: item.provider, authorityLevel: item.authorityLevel },
    });

    return NextResponse.json({ connection: item }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to save connection." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = PatchConnectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update." }, { status: 400 });
    }

    const list = await listConnectionsForCustomer(user.id);
    const existing = list.find((c) => c.id === parsed.data.id);
    if (!existing) {
      return NextResponse.json({ error: "Connection not found." }, { status: 404 });
    }

    const updated: ConnectionItem = {
      ...existing,
      authorityLevel: parsed.data.authorityLevel ?? existing.authorityLevel,
      status: parsed.data.status ?? existing.status,
      financialLimit: parsed.data.financialLimit ?? existing.financialLimit,
      updatedAt: new Date().toISOString(),
    };
    await saveConnection(updated);
    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: `connection.${updated.status}`,
      entityType: "connection",
      entityId: updated.id,
      details: { authorityLevel: updated.authorityLevel },
    });

    return NextResponse.json({ connection: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to update connection." }, { status: 500 });
  }
}
