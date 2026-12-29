import { NextResponse } from "next/server";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "pleroma",
    mode: isSupabaseServerConfigured() ? "supabase" : "local_demo",
    timestamp: new Date().toISOString(),
  });
}
