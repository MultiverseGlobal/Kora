export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}

export interface SendEmailResult {
  sent: boolean;
  providerId?: string;
  detail: string;
}

/**
 * Outbound email connector using Resend HTTP API (zero extra npm dependencies).
 * Never fakes delivery when RESEND_API_KEY is not configured.
 */
export async function sendOutboundEmail({
  to,
  subject,
  text,
  replyTo,
}: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      sent: false,
      detail: "RESEND_API_KEY is not configured; reply approved in queue but not emailed.",
    };
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || "Kora <onboarding@resend.dev>";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    id?: string;
    message?: string;
  };

  if (!res.ok) {
    return {
      sent: false,
      detail: `Resend error (${res.status}): ${data.message || "Delivery failed"}`,
    };
  }

  return {
    sent: true,
    providerId: data.id,
    detail: `Email sent via Resend (id: ${data.id ?? "ok"}).`,
  };
}
