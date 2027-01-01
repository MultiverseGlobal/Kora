export type PaymentProvider = "stripe" | "paystack" | "none";

export interface CheckoutResult {
  ok: boolean;
  provider: PaymentProvider;
  checkoutUrl?: string;
  reference?: string;
  detail: string;
}

export function getPaymentCapabilitiesStatus() {
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
  const paystackConfigured = Boolean(process.env.PAYSTACK_SECRET_KEY?.trim());
  return {
    stripeConfigured,
    paystackConfigured,
    activePrimary: stripeConfigured ? "stripe" : paystackConfigured ? "paystack" : "none",
  };
}

/**
 * Creates a hosted checkout session for a proposal/deliverable using:
 * Stripe (Primary) -> Paystack (Fallback).
 */
export async function createPaymentCheckout(params: {
  requestId: string;
  proposalId: string;
  customerEmail: string;
  title: string;
  amountCents: number;
  currency?: string;
  cadence?: "one_time" | "retainer";
  returnUrl: string;
}): Promise<CheckoutResult> {
  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  const paystackKey = process.env.PAYSTACK_SECRET_KEY?.trim();
  const currency = (params.currency || "usd").toLowerCase();
  const unitAmount = Math.max(100, Math.round(params.amountCents));

  if (!stripeKey && !paystackKey) {
    return {
      ok: false,
      provider: "none",
      detail:
        "Online checkout isn't active yet. You can settle this invoice directly with our team or add STRIPE_SECRET_KEY / PAYSTACK_SECRET_KEY to enable instant checkout.",
    };
  }

  // 1. Try Stripe Checkout Session
  if (stripeKey) {
    try {
      const form = new URLSearchParams({
        mode: params.cadence === "retainer" ? "subscription" : "payment",
        success_url: `${params.returnUrl}${params.returnUrl.includes("?") ? "&" : "?"}paid=1`,
        cancel_url: params.returnUrl,
        customer_email: params.customerEmail,
        "line_items[0][price_data][currency]": currency,
        "line_items[0][price_data][product_data][name]": params.title.slice(0, 120),
        "line_items[0][price_data][unit_amount]": String(unitAmount),
        "line_items[0][quantity]": "1",
        "metadata[requestId]": params.requestId,
        "metadata[proposalId]": params.proposalId,
      });

      if (params.cadence === "retainer") {
        form.set("line_items[0][price_data][recurring][interval]", "month");
      }

      const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        return {
          ok: true,
          provider: "stripe",
          checkoutUrl: data.url as string,
          reference: data.id as string,
          detail: "Stripe Checkout session created.",
        };
      }
    } catch {
      // Fall through to Paystack
    }
  }

  // 2. Fallback to Paystack Initialize Transaction
  if (paystackKey) {
    try {
      const res = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: params.customerEmail,
          amount: unitAmount,
          callback_url: `${params.returnUrl}${params.returnUrl.includes("?") ? "&" : "?"}paid=1`,
          metadata: {
            requestId: params.requestId,
            proposalId: params.proposalId,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status && data.data?.authorization_url) {
        return {
          ok: true,
          provider: "paystack",
          checkoutUrl: data.data.authorization_url as string,
          reference: data.data.reference as string,
          detail: "Paystack checkout initialized.",
        };
      }
    } catch {
      // Fall through to error
    }
  }

  return {
    ok: false,
    provider: "none",
    detail: "Could not initialize payment checkout right now. Please try again or contact our team.",
  };
}
