import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { createPaymentCheckout } from "@/lib/integrations/payments";
import { getRequestBundle, recordAuditLog } from "@/lib/store/repository";

function parsePriceToCents(priceDisplay: string): number {
  const match = priceDisplay.replace(/,/g, "").match(/(\d+(?:\.\d{1,2})?)/);
  if (!match) return 4900; // Default $49 pilot/consultation fee if custom quote has no number yet
  const num = parseFloat(match[1]);
  return num > 0 ? Math.round(num * 100) : 4900;
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const bundle = await getRequestBundle(id);

    if (!bundle || !bundle.proposal) {
      return NextResponse.json({ error: "Proposal not found." }, { status: 404 });
    }
    if (bundle.request.customerId !== user.id && user.role !== "founder") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const origin = req.headers.get("origin") ?? "https://kora-gilt-kappa.vercel.app";
    const amountCents =
      bundle.proposal.priceBreakdown?.serviceFee
        ? Math.round(bundle.proposal.priceBreakdown.serviceFee * 100)
        : parsePriceToCents(bundle.proposal.priceDisplay);

    const checkout = await createPaymentCheckout({
      requestId: id,
      proposalId: bundle.proposal.id,
      customerEmail: user.email,
      title: bundle.request.title,
      amountCents,
      currency: bundle.proposal.priceBreakdown?.currency ?? "usd",
      cadence: bundle.proposal.recommendedCadence ?? "one_time",
      returnUrl: `${origin}/app/requests/${id}`,
    });

    if (!checkout.ok) {
      return NextResponse.json(checkout, { status: 422 });
    }

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "payment.checkout_started",
      entityType: "proposal",
      entityId: bundle.proposal.id,
      details: { provider: checkout.provider, reference: checkout.reference },
    });

    return NextResponse.json(checkout);
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Could not start checkout." }, { status: 500 });
  }
}
