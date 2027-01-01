import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  addNotification,
  addTimelineEvent,
  getRequestBundle,
  recordAuditLog,
  saveProposal,
} from "@/lib/store/repository";

/**
 * Payment Webhook Receiver (Stripe + Paystack).
 * Marks proposals as paid when a verified checkout.session.completed or charge.success arrives.
 */
export async function POST(req: Request) {
  const rawBody = await req.text();
  const stripeSig = req.headers.get("stripe-signature");
  const paystackSig = req.headers.get("x-paystack-signature");

  let requestId: string | undefined;
  let provider = "unknown";

  if (stripeSig) {
    provider = "stripe";
    const stripeSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
    if (stripeSecret) {
      // Verify Stripe t=...,v1=... HMAC signature
      const parts = Object.fromEntries(
        stripeSig.split(",").map((kv) => kv.split("=") as [string, string])
      );
      const signedPayload = `${parts.t}.${rawBody}`;
      const expected = crypto
        .createHmac("sha256", stripeSecret)
        .update(signedPayload)
        .digest("hex");
      if (parts.v1 !== expected) {
        return NextResponse.json({ error: "Invalid Stripe signature" }, { status: 401 });
      }
    }
    const event = JSON.parse(rawBody);
    if (event.type === "checkout.session.completed") {
      requestId = event.data?.object?.metadata?.requestId;
    }
  } else if (paystackSig) {
    provider = "paystack";
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY?.trim();
    if (paystackSecret) {
      const expected = crypto
        .createHmac("sha512", paystackSecret)
        .update(rawBody)
        .digest("hex");
      if (paystackSig !== expected) {
        return NextResponse.json({ error: "Invalid Paystack signature" }, { status: 401 });
      }
    }
    const event = JSON.parse(rawBody);
    if (event.event === "charge.success") {
      requestId = event.data?.metadata?.requestId;
    }
  } else {
    return NextResponse.json({ error: "Unsupported payment webhook" }, { status: 400 });
  }

  if (requestId) {
    const bundle = await getRequestBundle(requestId);
    if (bundle?.proposal) {
      await saveProposal({
        ...bundle.proposal,
        paymentStatus: "paid",
        quotationStatus: "accepted",
      });
      await addTimelineEvent({
        requestId,
        stage: "payment_confirmed",
        label: `Payment confirmed (${provider})`,
        actor: "system",
      });
      await addNotification({
        id: crypto.randomUUID(),
        customerId: bundle.request.customerId,
        requestId,
        title: "Payment confirmed — full deliverable unlocked",
        body: `Your ${bundle.request.title} outcome is now fully unlocked.`,
        read: false,
        createdAt: new Date().toISOString(),
      });
      await recordAuditLog({
        actorId: provider,
        actorRole: "system",
        action: "payment.confirmed",
        entityType: "proposal",
        entityId: bundle.proposal.id,
        details: { requestId, provider },
      });
    }
  }

  return NextResponse.json({ ok: true, handled: Boolean(requestId) });
}
