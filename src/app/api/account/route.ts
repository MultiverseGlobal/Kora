import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import {
  listOrganizationsForUser,
  recordAuditLog,
  saveOrganization,
  upsertProfile,
} from "@/lib/store/repository";
import { Organization } from "@/types/domain";

const UpdateAccountSchema = z.object({
  fullName: z.string().min(1).max(100).optional(),
  companyName: z.string().max(120).optional(),
  accountType: z.enum(["personal", "business"]).optional(),
  defaultAuthorityLevel: z
    .enum(["ask_before_acting", "work_within_rules", "manage_responsibility"])
    .optional(),
  onboardingCompleted: z.boolean().optional(),
  newOrganization: z
    .object({
      name: z.string().min(2).max(120),
      industry: z.string().max(100).optional(),
      country: z.string().max(100).optional(),
    })
    .optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    const organizations = await listOrganizationsForUser(user.id);
    return NextResponse.json({ user, organizations });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = UpdateAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid account payload." }, { status: 400 });
    }

    const updatedUser = await upsertProfile({
      ...user,
      fullName: parsed.data.fullName ?? user.fullName,
      companyName: parsed.data.companyName ?? user.companyName,
      accountType: parsed.data.accountType ?? user.accountType ?? "personal",
      defaultAuthorityLevel:
        parsed.data.defaultAuthorityLevel ??
        user.defaultAuthorityLevel ??
        "ask_before_acting",
      onboardingCompleted:
        parsed.data.onboardingCompleted ?? user.onboardingCompleted ?? false,
    });

    if (isSupabaseServerConfigured()) {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.updateUser({
        data: {
          full_name: updatedUser.fullName,
          company_name: updatedUser.companyName ?? null,
          account_type: updatedUser.accountType,
          default_authority_level: updatedUser.defaultAuthorityLevel,
          onboarding_completed: Boolean(updatedUser.onboardingCompleted),
        },
      });
    }

    let createdOrg: Organization | null = null;
    if (parsed.data.newOrganization) {
      try {
        createdOrg = await saveOrganization({
          id: crypto.randomUUID(),
          name: parsed.data.newOrganization.name,
          industry: parsed.data.newOrganization.industry,
          country: parsed.data.newOrganization.country,
          ownerId: user.id,
          createdAt: new Date().toISOString(),
        });
      } catch {
        // Non-fatal if organizations table is not yet migrated
      }
    }

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "account.updated",
      entityType: "profile",
      entityId: user.id,
      details: { accountType: updatedUser.accountType, orgCreated: Boolean(createdOrg) },
    });

    const organizations = await listOrganizationsForUser(user.id);
    return NextResponse.json({ user: updatedUser, organizations });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to update account." }, { status: 500 });
  }
}
