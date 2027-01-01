export interface MessagingResult {
  ok: boolean;
  channel: "sms" | "whatsapp";
  provider: "twilio" | "none";
  sid?: string;
  to: string;
  detail: string;
}

export function isTwilioConfigured(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
      process.env.TWILIO_AUTH_TOKEN?.trim() &&
      (process.env.TWILIO_FROM_NUMBER?.trim() || process.env.TWILIO_WHATSAPP_FROM?.trim())
  );
}

/**
 * Sends a real SMS or WhatsApp message via Twilio REST API.
 * Never fabricates delivery when Twilio credentials are missing.
 */
export async function sendTwilioMessage(params: {
  channel: "sms" | "whatsapp";
  to: string;
  body: string;
}): Promise<MessagingResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const smsFrom = process.env.TWILIO_FROM_NUMBER?.trim();
  const waFrom = process.env.TWILIO_WHATSAPP_FROM?.trim() || (smsFrom ? `whatsapp:${smsFrom}` : "");

  const from = params.channel === "whatsapp" ? waFrom : smsFrom;
  const to =
    params.channel === "whatsapp" && !params.to.startsWith("whatsapp:")
      ? `whatsapp:${params.to}`
      : params.to;

  if (!sid || !token || !from) {
    return {
      ok: false,
      channel: params.channel,
      provider: "none",
      to: params.to,
      detail: `Twilio ${params.channel.toUpperCase()} isn't active yet. Nothing was sent—add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER to enable phone messaging.`,
    };
  }

  try {
    const auth = Buffer.from(`${sid}:${token}`).toString("base64");
    const form = new URLSearchParams({
      From: from,
      To: to,
      Body: params.body.slice(0, 1500),
    });

    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      }
    );

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        channel: params.channel,
        provider: "twilio",
        to: params.to,
        detail: (data.message as string) || `Twilio returned HTTP ${res.status}.`,
      };
    }

    return {
      ok: true,
      channel: params.channel,
      provider: "twilio",
      sid: data.sid as string | undefined,
      to: params.to,
      detail: `Sent ${params.channel.toUpperCase()} to ${params.to} (SID: ${data.sid ?? "confirmed"}).`,
    };
  } catch (err) {
    return {
      ok: false,
      channel: params.channel,
      provider: "twilio",
      to: params.to,
      detail: err instanceof Error ? err.message : "Twilio request failed.",
    };
  }
}
