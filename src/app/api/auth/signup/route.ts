import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { DEMO_SESSION_COOKIE } from "@/lib/auth/session";
import { getProfileByEmail, upsertProfile } from "@/lib/store/repository";

const SignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).optional(),
  fullName: z.string().min(1).max(100),
  companyName: z.string().max(120).optional(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = SignupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please provide valid signup details." }, { status: 400 });
  }

  const { email, password, fullName, companyName } = parsed.data;
  const effectivePassword = password ?? crypto.randomUUID();

  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    // When service role key is configured, auto-confirm and sign in immediately
    // so new customers can complete onboarding and reach their workspace seamlessly.
    if (serviceRoleKey) {
      const admin = createClient(url, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password: effectivePassword,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          company_name: companyName,
          default_authority_level: "ask_before_acting",
          onboarding_completed: true,
        },
      });

      if (createErr || !created.user) {
        const msg = createErr?.message ?? "Signup failed.";
        const status = /already|exists|registered/i.test(msg) ? 409 : 400;
        return NextResponse.json({ error: msg }, { status });
      }

      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email,
        password: effectivePassword,
      });

      if (signInErr) {
        return NextResponse.json(
          { error: signInErr.message },
          { status: 400 }
        );
      }

      return NextResponse.json({
        ok: true,
        mode: "supabase",
        requiresEmailConfirmation: false,
      });
    }

    // Fallback when service role key is absent: standard signUp
    const { data, error } = await supabase.auth.signUp({
      email,
      password: effectivePassword,
      options: {
        data: { full_name: fullName, company_name: companyName },
      },
    });
    if (error || !data.user) {
      return NextResponse.json({ error: error?.message ?? "Signup failed." }, { status: 400 });
    }
    return NextResponse.json({
      ok: true,
      mode: "supabase",
      requiresEmailConfirmation: !data.session,
    });
  }

  const existing = await getProfileByEmail(email);
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const profile = await upsertProfile({
    id: `demo-${crypto.randomUUID().slice(0, 8)}`,
    email,
    fullName,
    companyName,
    defaultAuthorityLevel: "ask_before_acting",
    onboardingCompleted: true,
    role: "customer",
    createdAt: new Date().toISOString(),
  });

  const cookieStore = await cookies();
  cookieStore.set(DEMO_SESSION_COOKIE, profile.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });

  return NextResponse.json(
    { ok: true, mode: "local_demo", requiresEmailConfirmation: false, user: profile },
    { status: 201 }
  );
}
