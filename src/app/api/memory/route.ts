import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import {
  deleteOperatingRule,
  listOperatingRules,
  recordAuditLog,
  saveOperatingRule,
} from "@/lib/store/repository";
import { OperatingRule } from "@/types/domain";

const CreateRuleSchema = z.object({
  category: z.enum(["tone", "qualification", "pricing", "boundary", "general"]).default("general"),
  ruleText: z.string().min(3).max(500),
});

const PatchRuleSchema = z.object({
  id: z.string().min(1),
  active: z.boolean(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const rules = await listOperatingRules(user.id);
    return NextResponse.json({ rules });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = CreateRuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid rule payload." }, { status: 400 });
    }

    const rule: OperatingRule = {
      id: crypto.randomUUID(),
      customerId: user.id,
      category: parsed.data.category,
      ruleText: parsed.data.ruleText.trim(),
      active: true,
      createdAt: new Date().toISOString(),
    };

    await saveOperatingRule(rule);
    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "memory.rule_added",
      entityType: "operating_rule",
      entityId: rule.id,
      details: { category: rule.category },
    });

    return NextResponse.json({ rule }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = PatchRuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update." }, { status: 400 });
    }

    const rules = await listOperatingRules(user.id);
    const existing = rules.find((r) => r.id === parsed.data.id);
    if (!existing) {
      return NextResponse.json({ error: "Rule not found." }, { status: 404 });
    }

    const updated = await saveOperatingRule({ ...existing, active: parsed.data.active });
    return NextResponse.json({ rule: updated });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing rule id." }, { status: 400 });
    }
    await deleteOperatingRule(user.id, id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
