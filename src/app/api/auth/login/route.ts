import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { DEMO_SESSION_COOKIE } from "@/lib/auth/session";
import { getProfileByEmail, upsertProfile } from "@/lib/store/repository";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).optional(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email or credentials." }, { status: 400 });
  }

  const { email, password } = parsed.data;

  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: password ?? "",
    });
    if (error || !data.user) {
      return NextResponse.json({ error: error?.message ?? "Sign in failed." }, { status: 401 });
    }
    return NextResponse.json({ ok: true, mode: "supabase" });
  }

  // Local Demo Mode
  let profile = await getProfileByEmail(email);
  if (!profile) {
    const founderEmail = (process.env.PLEROMA_FOUNDER_EMAIL || "founder@pleroma.local").toLowerCase();
    profile = await upsertProfile({
      id: `demo-${crypto.randomUUID().slice(0, 8)}`,
      email,
      fullName: email.split("@")[0],
      role: email.toLowerCase() === founderEmail ? "founder" : "customer",
      createdAt: new Date().toISOString(),
    });
  }

  const cookieStore = await cookies();
  cookieStore.set(DEMO_SESSION_COOKIE, profile.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });

  return NextResponse.json({ ok: true, mode: "local_demo", user: profile });
}
