import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import {
  listResponsibilitiesForCustomer,
  recordAuditLog,
  saveResponsibility,
} from "@/lib/store/repository";
import { OngoingResponsibility } from "@/types/domain";

const CreateResponsibilitySchema = z.object({
  title: z.string().min(3).max(120),
  scope: z.string().min(5).max(1000),
  schedule: z.string().min(2).max(120),
  permissions: z.array(z.string()).default([]),
  expectedOutcomes: z.string().min(5).max(1000),
});

const PatchResponsibilitySchema = z.object({
  id: z.string().min(1),
  status: z.enum(["active", "paused", "cancelled"]),
});

export async function GET() {
  try {
    const user = await requireUser();
    const responsibilities = await listResponsibilitiesForCustomer(user.id);
    return NextResponse.json({ responsibilities });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = CreateResponsibilitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid responsibility fields." }, { status: 400 });
    }

    const now = new Date().toISOString();
    const item: OngoingResponsibility = {
      id: crypto.randomUUID(),
      customerId: user.id,
      ...parsed.data,
      status: "active",
      lastReport: "Initialized. Awaiting first scheduled check-in.",
      lastCheckedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    await saveResponsibility(item);
    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "responsibility.created",
      entityType: "responsibility",
      entityId: item.id,
      details: { title: item.title, schedule: item.schedule },
    });

    return NextResponse.json({ responsibility: item }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to create responsibility." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = PatchResponsibilitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
    }

    const list = await listResponsibilitiesForCustomer(user.id);
    const existing = list.find((r) => r.id === parsed.data.id);
    if (!existing) {
      return NextResponse.json({ error: "Responsibility not found." }, { status: 404 });
    }

    const updated: OngoingResponsibility = {
      ...existing,
      status: parsed.data.status,
      updatedAt: new Date().toISOString(),
    };
    await saveResponsibility(updated);
    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: `responsibility.${parsed.data.status}`,
      entityType: "responsibility",
      entityId: updated.id,
      details: {},
    });

    return NextResponse.json({ responsibility: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to update responsibility." }, { status: 500 });
  }
}
