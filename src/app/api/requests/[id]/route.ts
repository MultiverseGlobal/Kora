import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { findCapabilityById } from "@/lib/capabilities/registry";
import { getRequestBundle } from "@/lib/store/repository";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const bundle = await getRequestBundle(id);

    if (!bundle) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    if (
      bundle.request.customerId !== user.id &&
      user.role !== "founder" &&
      user.role !== "operator"
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const capability = findCapabilityById(bundle.request.capabilityId) ?? null;

    return NextResponse.json({ ...bundle, capability });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load request." }, { status: 500 });
  }
}
