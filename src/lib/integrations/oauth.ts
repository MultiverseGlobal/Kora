import { ConnectionItem } from "@/types/domain";
import { dispatchWebhookAction } from "@/lib/integrations/webhook";

export type OAuthBackend = "composio" | "nango" | "webhook";

export interface OAuthStatus {
  composioConfigured: boolean;
  nangoConfigured: boolean;
  activePrimary: OAuthBackend;
  fallbackChain: OAuthBackend[];
}

export interface QuickConnectApp {
  slug: string;
  name: string;
  category: string;
  description: string;
  composioAppKey: string;
  nangoIntegrationId: string;
}

export const QUICK_CONNECT_APPS: QuickConnectApp[] = [
  {
    slug: "gmail",
    name: "Gmail",
    category: "Email & Enquiries",
    description: "Read incoming threads, draft replies, and send approved emails.",
    composioAppKey: "gmail",
    nangoIntegrationId: "google-mail",
  },
  {
    slug: "googlecalendar",
    name: "Google Calendar",
    category: "Scheduling",
    description: "Check availability, book client calls, and send invites.",
    composioAppKey: "googlecalendar",
    nangoIntegrationId: "google-calendar",
  },
  {
    slug: "slack",
    name: "Slack",
    category: "Team Updates",
    description: "Post status digests, triage alerts, and approval pings.",
    composioAppKey: "slack",
    nangoIntegrationId: "slack",
  },
  {
    slug: "googlesheets",
    name: "Google Sheets",
    category: "Data & Leads",
    description: "Log qualified leads, weekly metrics, and structured deliverables.",
    composioAppKey: "googlesheets",
    nangoIntegrationId: "google-sheet",
  },
  {
    slug: "hubspot",
    name: "HubSpot",
    category: "CRM",
    description: "Create contacts, update deal stages, and log follow-up notes.",
    composioAppKey: "hubspot",
    nangoIntegrationId: "hubspot",
  },
  {
    slug: "notion",
    name: "Notion",
    category: "Docs & Knowledge",
    description: "Publish briefs, SOPs, and verified deliverables to your workspace.",
    composioAppKey: "notion",
    nangoIntegrationId: "notion",
  },
];

export function getOAuthCapabilitiesStatus(): OAuthStatus {
  const composioConfigured = Boolean(process.env.COMPOSIO_API_KEY?.trim());
  const nangoConfigured = Boolean(process.env.NANGO_SECRET_KEY?.trim());

  const chain: OAuthBackend[] = [];
  if (composioConfigured) chain.push("composio");
  if (nangoConfigured) chain.push("nango");
  chain.push("webhook");

  return {
    composioConfigured,
    nangoConfigured,
    activePrimary: chain[0],
    fallbackChain: chain,
  };
}

/**
 * Initiates an OAuth connection URL using Composio as primary and Nango as fallback.
 * Never fabricates a connection link when neither provider key is configured.
 */
export async function initiateOAuthConnect(params: {
  customerId: string;
  appSlug: string;
  redirectUrl: string;
}): Promise<{
  ok: boolean;
  backend?: "composio" | "nango";
  connectUrl?: string;
  error?: string;
  missingKeys?: string[];
}> {
  const app = QUICK_CONNECT_APPS.find((a) => a.slug === params.appSlug);
  const composioKey = process.env.COMPOSIO_API_KEY?.trim();
  const nangoKey = process.env.NANGO_SECRET_KEY?.trim();

  if (!composioKey && !nangoKey) {
    return {
      ok: false,
      error:
        "This app connection isn't active yet. Nothing was sent—you can add a custom webhook in Settings or ask Kora to prepare a draft instead.",
      missingKeys: ["COMPOSIO_API_KEY", "NANGO_SECRET_KEY"],
    };
  }

  // 1. Try Composio
  if (composioKey) {
    try {
      const res = await fetch("https://backend.composio.dev/api/v1/connectedAccounts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": composioKey,
        },
        body: JSON.stringify({
          integrationId: app?.composioAppKey ?? params.appSlug,
          userUuid: params.customerId,
          redirectUri: params.redirectUrl,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const url = data.redirectUrl ?? data.connectionUrl ?? data.url;
        if (url) {
          return { ok: true, backend: "composio", connectUrl: url };
        }
      }
    } catch {
      // Fall through to Nango
    }
  }

  // 2. Fallback to Nango Connect Session
  if (nangoKey) {
    try {
      const res = await fetch("https://api.nango.dev/connect/sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${nangoKey}`,
        },
        body: JSON.stringify({
          end_user: { id: params.customerId },
          allowed_integrations: [app?.nangoIntegrationId ?? params.appSlug],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const connectLink =
          data.data?.connect_link ??
          (data.data?.token
            ? `https://connect.nango.dev/?session_token=${encodeURIComponent(data.data.token)}`
            : undefined);
        if (connectLink) {
          return { ok: true, backend: "nango", connectUrl: connectLink };
        }
      }
    } catch {
      // Fall through to error
    }
  }

  return {
    ok: false,
    error: "Configured OAuth providers did not return a connect link. Check your provider dashboard & keys.",
  };
}

/**
 * Executes an external tool action with automatic fallback:
 * Composio -> Nango -> Registered Connection Webhook.
 */
export async function executeOAuthAction(params: {
  customerId: string;
  provider: string;
  actionSlug: string;
  input: Record<string, unknown>;
  connection?: ConnectionItem;
}): Promise<{
  ok: boolean;
  backend: OAuthBackend | "none";
  result?: unknown;
  detail: string;
}> {
  const composioKey = process.env.COMPOSIO_API_KEY?.trim();
  const nangoKey = process.env.NANGO_SECRET_KEY?.trim();

  // 1. Try Composio action execution
  if (composioKey) {
    try {
      const res = await fetch(
        `https://backend.composio.dev/api/v2/actions/${encodeURIComponent(params.actionSlug)}/execute`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": composioKey,
          },
          body: JSON.stringify({
            entityId: params.customerId,
            input: params.input,
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        return {
          ok: true,
          backend: "composio",
          result: data,
          detail: `Executed ${params.actionSlug} via Composio.`,
        };
      }
    } catch {
      // Fallback to Nango or webhook
    }
  }

  // 2. Try Nango proxy/action if configured
  if (nangoKey && params.connection) {
    try {
      const res = await fetch("https://api.nango.dev/action/trigger", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${nangoKey}`,
          "Connection-Id": params.connection.id,
          "Provider-Config-Key": params.provider.toLowerCase(),
        },
        body: JSON.stringify({
          action_name: params.actionSlug,
          input: params.input,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return {
          ok: true,
          backend: "nango",
          result: data,
          detail: `Executed ${params.actionSlug} via Nango.`,
        };
      }
    } catch {
      // Fallback to webhook
    }
  }

  // 3. Fallback to customer's registered Action Webhook
  if (params.connection?.webhookUrl) {
    const webhookRes = await dispatchWebhookAction(
      params.connection.webhookUrl,
      `kora.action.${params.actionSlug}`,
      {
        provider: params.provider,
        input: params.input,
      }
    );
    return {
      ok: webhookRes.ok,
      backend: "webhook",
      detail: webhookRes.detail,
    };
  }

  return {
    ok: false,
    backend: "none",
    detail: "No OAuth provider key or connection webhook is configured for external execution.",
  };
}
