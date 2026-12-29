import { NextResponse } from "next/server";
import { cookies } from "next/headers";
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

  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password: password ?? crypto.randomUUID(),
      options: {
        data: { full_name: fullName, company_name: companyName },
      },
    });
    if (error || !data.user) {
      return NextResponse.json({ error: error?.message ?? "Signup failed." }, { status: 400 });
    }
    return NextResponse.json({ ok: true, mode: "supabase" });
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
    role: "customer",
    createdAt: new Date().toISOString(),
  });

  const cookieStore = await cookies();
  cookieStore.set(DEMO_SESSION_COOKIE, profile.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });

  return NextResponse.json({ ok: true, mode: "local_demo", user: profile }, { status: 201 });
}
