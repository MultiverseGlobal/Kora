import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { completeJson, isAIConfigured } from "@/lib/ai/client";
import { runBrowserExtract } from "@/lib/integrations/browser";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import {
  recordAuditLog,
  saveOperatingRule,
  saveOrganization,
  upsertProfile,
} from "@/lib/store/repository";
import { OperatingRule } from "@/types/domain";

const AutoSetupSchema = z.object({
  input: z.string().min(3).max(1000),
});

function extractUrl(text: string): string | null {
  const trimmed = text.trim();
  const urlMatch = trimmed.match(/https?:\/\/[^\s]+/i);
  if (urlMatch) return urlMatch[0];
  const domainMatch = trimmed.match(/\b([a-z0-9-]+\.(?:com|io|co|ai|org|net|app|dev|uk|ng))\b/i);
  return domainMatch ? `https://${domainMatch[1]}` : null;
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = AutoSetupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a website link or a short sentence." }, { status: 400 });
    }

    const rawInput = parsed.data.input.trim();
    const url = extractUrl(rawInput);
    const extracted = url ? await runBrowserExtract(url) : null;

    let accountType: "personal" | "business" = url ? "business" : "personal";
    let companyName: string | undefined;
    let industry: string | undefined;
    let rulesToSave: { category: OperatingRule["category"]; ruleText: string }[] = [];

    if (isAIConfigured()) {
      try {
        const ai = await completeJson<{
          accountType: "personal" | "business";
          companyName?: string;
          industry?: string;
          rules: { category: OperatingRule["category"]; ruleText: string }[];
        }>({
          systemPrompt: [
            "You are Kora, extracting business context so a customer never has to fill out setup forms.",
            "From the user's sentence and optional extracted website text, infer accountType ('business' or 'personal'), companyName, industry, and 2-3 concise, practical operating rules (tone, offering, or qualification).",
            "Return valid JSON: { accountType, companyName, industry, rules: [{ category: 'tone'|'qualification'|'pricing'|'boundary'|'general', ruleText }] }",
          ].join(" "),
          userPrompt: JSON.stringify({
            userInput: rawInput,
            websiteUrl: url,
            websiteTitle: extracted?.title,
            websiteExcerpt: extracted?.excerpt,
          }),
        });
        accountType = ai.accountType === "personal" ? "personal" : "business";
        companyName = ai.companyName?.trim() || undefined;
        industry = ai.industry?.trim() || undefined;
        rulesToSave = (ai.rules ?? []).slice(0, 3);
      } catch {
        // Fallback below
      }
    }

    if (rulesToSave.length === 0) {
      rulesToSave = [
        {
          category: "general",
          ruleText: extracted?.title
            ? `Business context (${extracted.title}): ${rawInput}`
            : `Customer context: ${rawInput}`,
        },
      ];
      if (!companyName && extracted?.title) {
        companyName = extracted.title.split(/[|\-–]/)[0]?.trim();
      }
    }

    const updatedUser = await upsertProfile({
      ...user,
      accountType,
      companyName: companyName ?? user.companyName,
      defaultAuthorityLevel: user.defaultAuthorityLevel ?? "ask_before_acting",
      onboardingCompleted: true,
    });

    if (isSupabaseServerConfigured()) {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.updateUser({
        data: {
          account_type: updatedUser.accountType,
          company_name: updatedUser.companyName ?? null,
          onboarding_completed: true,
        },
      });
    }

    if (companyName) {
      try {
        await saveOrganization({
          id: crypto.randomUUID(),
          name: companyName,
          industry,
          ownerId: user.id,
          createdAt: new Date().toISOString(),
        });
      } catch {
        // Optional
      }
    }

    const savedRules: OperatingRule[] = [];
    for (const r of rulesToSave) {
      if (!r.ruleText?.trim()) continue;
      const rule = await saveOperatingRule({
        id: crypto.randomUUID(),
        customerId: user.id,
        category: r.category,
        ruleText: r.ruleText.trim(),
        active: true,
        createdAt: new Date().toISOString(),
      });
      savedRules.push(rule);
    }

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "account.auto_setup",
      entityType: "profile",
      entityId: user.id,
      details: { url, companyName, rulesCount: savedRules.length },
    });

    return NextResponse.json({
      ok: true,
      user: updatedUser,
      companyName,
      industry,
      rules: savedRules,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Could not complete quick setup." }, { status: 500 });
  }
}
