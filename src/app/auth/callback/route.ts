import { NextResponse } from "next/server";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { upsertProfile } from "@/lib/store/repository";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/app";

  if (!code || !isSupabaseServerConfigured()) {
    return NextResponse.redirect(`${origin}/login`);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
  }

  const founderEmail = (process.env.PLEROMA_FOUNDER_EMAIL || "").toLowerCase();
  const email = data.user.email ?? "";
  const fullName =
    (data.user.user_metadata?.full_name as string | undefined) ??
    (data.user.user_metadata?.name as string | undefined) ??
    email.split("@")[0] ??
    "Customer";

  const profile = await upsertProfile({
    id: data.user.id,
    email,
    fullName,
    onboardingCompleted: true,
    defaultAuthorityLevel: "ask_before_acting",
    role: founderEmail && email.toLowerCase() === founderEmail ? "founder" : "customer",
    createdAt: new Date().toISOString(),
  });

  if (next === "/reset-password") {
    return NextResponse.redirect(`${origin}/reset-password`);
  }
  if (profile.role === "founder") {
    return NextResponse.redirect(`${origin}/founder`);
  }
  return NextResponse.redirect(`${origin}${next.startsWith("/") ? next : "/app"}`);
}
