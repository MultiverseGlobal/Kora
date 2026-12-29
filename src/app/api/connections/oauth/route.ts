import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import {
  QUICK_CONNECT_APPS,
  getOAuthCapabilitiesStatus,
  initiateOAuthConnect,
} from "@/lib/integrations/oauth";
import { getBrowserCapabilitiesStatus } from "@/lib/integrations/browser";
import { getDurableEngineStatus } from "@/lib/workflows/durable";

const ConnectSchema = z.object({
  appSlug: z.string().min(2).max(60),
  redirectUrl: z.string().url().optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json({
      customerId: user.id,
      oauth: getOAuthCapabilitiesStatus(),
      durable: getDurableEngineStatus(),
      browser: getBrowserCapabilitiesStatus(),
      apps: QUICK_CONNECT_APPS,
    });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = ConnectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid app selection." }, { status: 400 });
    }

    const origin = req.headers.get("origin") ?? "http://localhost:3000";
    const result = await initiateOAuthConnect({
      customerId: user.id,
      appSlug: parsed.data.appSlug,
      redirectUrl: parsed.data.redirectUrl ?? `${origin}/app/connections`,
    });

    if (!result.ok) {
      return NextResponse.json(result, { status: 422 });
    }

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Could not start OAuth connection." }, { status: 500 });
  }
}
