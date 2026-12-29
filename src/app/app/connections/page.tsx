"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink, PlugZap, Webhook } from "lucide-react";
import { BRAND } from "@/config/brand";
import { AuthorityLevel, ConnectionItem } from "@/types/domain";

interface QuickApp {
  slug: string;
  name: string;
  category: string;
  description: string;
}

interface IntegrationStatus {
  customerId?: string;
  oauth: {
    composioConfigured: boolean;
    nangoConfigured: boolean;
    activePrimary: string;
    fallbackChain: string[];
  };
  durable: {
    inngestConfigured: boolean;
    triggerConfigured: boolean;
    activePrimary: string;
    fallbackChain: string[];
  };
  browser?: {
    browserbaseConfigured: boolean;
    steelConfigured: boolean;
    activePrimary: string;
    fallbackChain: string[];
  };
  apps: QuickApp[];
}

const AUTHORITY_LABELS: Record<AuthorityLevel, string> = {
  ask_before_acting: "Level 1 · Ask before acting",
  work_within_rules: "Level 2 · Work within rules",
  manage_responsibility: "Level 3 · Manage responsibility",
};

export default function ConnectionsPage() {
  const router = useRouter();
  const [connections, setConnections] = useState<ConnectionItem[]>([]);
  const [integrationStatus, setIntegrationStatus] = useState<IntegrationStatus | null>(null);
  const [oauthNotice, setOauthNotice] = useState<string | null>(null);
  const [connectingSlug, setConnectingSlug] = useState<string | null>(null);
  const [copiedInbound, setCopiedInbound] = useState(false);
  const [testingInbound, setTestingInbound] = useState(false);
  const [inboundResult, setInboundResult] = useState<string | null>(null);
  const [provider, setProvider] = useState("");
  const [accountLabel, setAccountLabel] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [authorityLevel, setAuthorityLevel] =
    useState<AuthorityLevel>("ask_before_acting");
  const [financialLimit, setFinancialLimit] = useState("$0 (No spend authorized)");
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);

  async function load() {
    const [res, oauthRes] = await Promise.all([
      fetch("/api/connections"),
      fetch("/api/connections/oauth"),
    ]);
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const data = await res.json();
    setConnections(data.connections ?? []);
    if (oauthRes.ok) {
      setIntegrationStatus(await oauthRes.json());
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleOAuthConnect(appSlug: string) {
    setOauthNotice(null);
    setConnectingSlug(appSlug);
    try {
      const res = await fetch("/api/connections/oauth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appSlug }),
      });
      const data = await res.json();
      if (res.ok && data.connectUrl) {
        window.location.href = data.connectUrl;
        return;
      }
      setOauthNotice(
        data.error ??
          "Could not start OAuth session. Add COMPOSIO_API_KEY or NANGO_SECRET_KEY in .env.local, or use a Webhook connection below."
      );
    } finally {
      setConnectingSlug(null);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          accountLabel,
          webhookUrl: webhookUrl.trim() || undefined,
          authorityLevel,
          financialLimit,
        }),
      });
      if (res.ok) {
        setProvider("");
        setAccountLabel("");
        setWebhookUrl("");
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function updateConnection(
    id: string,
    patch: { status?: "connected" | "paused" | "revoked"; authorityLevel?: AuthorityLevel }
  ) {
    await fetch("/api/connections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    await load();
  }

  async function testConnection(id: string) {
    setTestingId(id);
    try {
      await fetch("/api/connections/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      await load();
    } finally {
      setTestingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-5 py-8 sm:px-8">
        {/* OAuth App Hands & Fallback Status */}
        {integrationStatus && (
          <section className="rounded-2xl border border-[#E6E4DD] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#111110]">
                  Connected Apps &amp; Hands
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Give {BRAND.mascot.name} permission to act inside your tools. Uses automatic
                  provider fallback so workflows never depend on a single vendor.
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 font-mono text-[11px] text-slate-500">
                <span>
                  OAuth: {integrationStatus.oauth.fallbackChain.join(" -> ")}
                </span>
                <span>
                  Jobs: {integrationStatus.durable.fallbackChain.join(" -> ")}
                </span>
                {integrationStatus.browser && (
                  <span>
                    Browser: {integrationStatus.browser.fallbackChain.join(" -> ")}
                  </span>
                )}
              </div>
            </div>

            {oauthNotice && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                {oauthNotice}
              </div>
            )}

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {integrationStatus.apps.map((app) => (
                <div
                  key={app.slug}
                  className="flex flex-col justify-between rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#111110]">{app.name}</span>
                      <span className="font-mono text-[10px] uppercase text-slate-400">
                        {app.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{app.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={connectingSlug === app.slug}
                    onClick={() => handleOAuthConnect(app.slug)}
                    className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#D8D5CC] bg-white px-3 py-1.5 text-xs font-semibold text-[#111110] hover:border-[#111110] disabled:opacity-50"
                  >
                    <PlugZap className="h-3.5 w-3.5" />
                    {connectingSlug === app.slug ? "Connecting..." : `Connect ${app.name}`}
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Inbound Event Trigger URL (Autonomous Wake-Up) */}
        {integrationStatus?.customerId && (
          <section className="rounded-2xl border border-[#E6E4DD] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#111110]">
                  <Webhook className="h-4 w-4 text-emerald-600" />
                  Inbound Event Trigger
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Send JSON events from Gmail, HubSpot, Slack, Zapier, or Make to wake{" "}
                  {BRAND.mascot.name} up automatically and match active responsibilities.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const url = `${window.location.origin}/api/webhooks/inbound/${integrationStatus.customerId}`;
                    await navigator.clipboard.writeText(url);
                    setCopiedInbound(true);
                    setTimeout(() => setCopiedInbound(false), 1800);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] px-3 py-1.5 text-xs font-medium text-[#111110] hover:border-[#111110]"
                >
                  {copiedInbound ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied URL
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Webhook URL
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={testingInbound}
                  onClick={async () => {
                    setTestingInbound(true);
                    setInboundResult(null);
                    try {
                      const res = await fetch(
                        `/api/webhooks/inbound/${integrationStatus.customerId}`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            source: "test_trigger",
                            event: "lead.created",
                            summary: "Sample inbound event from Connections test button.",
                          }),
                        }
                      );
                      const data = await res.json();
                      setInboundResult(
                        res.ok
                          ? `Event accepted (Request ${data.requestId.slice(0, 8)}, engine: ${data.engine}).`
                          : data.error ?? "Failed to send test event."
                      );
                    } finally {
                      setTestingInbound(false);
                    }
                  }}
                  className="cursor-pointer rounded-xl bg-[#111110] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {testingInbound ? "Sending..." : "Send Test Event"}
                </button>
              </div>
            </div>
            <p className="mt-3 rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] px-3 py-2 font-mono text-xs text-slate-700 break-all">
              POST {typeof window !== "undefined" ? window.location.origin : ""}/api/webhooks/inbound/
              {integrationStatus.customerId}
            </p>
            {inboundResult && (
              <p className="mt-2 font-mono text-xs text-emerald-700">{inboundResult}</p>
            )}
          </section>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Custom Webhook &amp; Authority Levels
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Register external accounts or permission scopes and control whether {BRAND.companyName} asks
            before acting, works within rules, or manages an ongoing responsibility.
          </p>

          <form onSubmit={handleCreate} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Service / Provider</label>
              <input
                required
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                placeholder="e.g., Google Workspace, Enquiry Inbox"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Account Label</label>
              <input
                required
                value={accountLabel}
                onChange={(e) => setAccountLabel(e.target.value)}
                placeholder="e.g., bookings@acmebistro.com"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Authority Level</label>
              <select
                value={authorityLevel}
                onChange={(e) => setAuthorityLevel(e.target.value as AuthorityLevel)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                <option value="ask_before_acting">Level 1 · Ask before acting</option>
                <option value="work_within_rules">Level 2 · Work within my rules</option>
                <option value="manage_responsibility">Level 3 · Manage this responsibility</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Financial Limit</label>
              <input
                value={financialLimit}
                onChange={(e) => setFinancialLimit(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Action Webhook URL <span className="text-slate-400">(optional — Zapier, Make, n8n, Slack)</span>
              </label>
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://hooks.zapier.com/..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="cursor-pointer rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                {saving ? "Saving..." : "Register Permission Scope"}
              </button>
            </div>
          </form>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Active &amp; Revoked Scopes
          </h2>
          {connections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No external connections registered. By default, {BRAND.companyName} requests zero
              external access until a task requires it.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {connections.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {c.provider} &middot; {c.accountLabel}
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-500">
                      {AUTHORITY_LABELS[c.authorityLevel]} &middot; Limit:{" "}
                      {c.financialLimit ?? "None"}
                    </p>
                    {c.lastTestStatus && (
                      <p className="mt-1 font-mono text-[11px] text-emerald-700">
                        Last test: {c.lastTestStatus}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[10px] uppercase text-slate-700">
                      {c.status}
                    </span>
                    {c.webhookUrl && c.status === "connected" && (
                      <button
                        onClick={() => testConnection(c.id)}
                        disabled={testingId === c.id}
                        className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {testingId === c.id ? "Testing..." : "Test Webhook"}
                      </button>
                    )}
                    {c.status === "connected" && (
                      <button
                        onClick={() => updateConnection(c.id, { status: "paused" })}
                        className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-xs hover:bg-slate-50"
                      >
                        Pause
                      </button>
                    )}
                    {c.status === "paused" && (
                      <button
                        onClick={() => updateConnection(c.id, { status: "connected" })}
                        className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-xs hover:bg-slate-50"
                      >
                        Resume
                      </button>
                    )}
                    {c.status !== "revoked" && (
                      <button
                        onClick={() => updateConnection(c.id, { status: "revoked" })}
                        className="cursor-pointer rounded-lg border border-rose-200 px-2.5 py-1 text-xs text-rose-700 hover:bg-rose-50"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
  );
}
