import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { DEMO_SESSION_COOKIE } from "@/lib/auth/session";

export async function POST() {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }

  const cookieStore = await cookies();
  cookieStore.delete(DEMO_SESSION_COOKIE);

  return NextResponse.json({ ok: true });
}
