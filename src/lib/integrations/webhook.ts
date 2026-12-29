export interface WebhookDispatchResult {
  ok: boolean;
  statusCode?: number;
  detail: string;
}

/**
 * Controlled external action connector.
 * Dispatches a structured payload to an authorized customer webhook (Zapier, Make, n8n, Slack, CRM)
 * with a strict timeout and explicit verification of HTTP status.
 */
export async function dispatchWebhookAction(
  webhookUrl: string,
  event: string,
  payload: Record<string, unknown>
): Promise<WebhookDispatchResult> {
  let parsed: URL;
  try {
    parsed = new URL(webhookUrl);
  } catch {
    return { ok: false, detail: "Invalid webhook URL." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, detail: "Only http/https webhook URLs are supported." };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(parsed.toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Kora-Outcome-Engine/1.0",
      },
      body: JSON.stringify({
        source: "kora",
        event,
        timestamp: new Date().toISOString(),
        payload,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        ok: false,
        statusCode: res.status,
        detail: `Endpoint responded with HTTP ${res.status}.`,
      };
    }

    return {
      ok: true,
      statusCode: res.status,
      detail: `Delivered and confirmed (HTTP ${res.status}).`,
    };
  } catch (err) {
    return {
      ok: false,
      detail: err instanceof Error ? err.message : "Webhook request timed out or failed.",
    };
  } finally {
    clearTimeout(timer);
  }
}
