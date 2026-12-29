"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRAND } from "@/config/brand";
import { AuthorityLevel, ConnectionItem } from "@/types/domain";

const AUTHORITY_LABELS: Record<AuthorityLevel, string> = {
  ask_before_acting: "Level 1 · Ask before acting",
  work_within_rules: "Level 2 · Work within rules",
  manage_responsibility: "Level 3 · Manage responsibility",
};

export default function ConnectionsPage() {
  const router = useRouter();
  const [connections, setConnections] = useState<ConnectionItem[]>([]);
  const [provider, setProvider] = useState("");
  const [accountLabel, setAccountLabel] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [authorityLevel, setAuthorityLevel] =
    useState<AuthorityLevel>("ask_before_acting");
  const [financialLimit, setFinancialLimit] = useState("$0 (No spend authorized)");
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/connections");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const data = await res.json();
    setConnections(data.connections ?? []);
  }

  useEffect(() => {
    load();
  }, []);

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
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Connections &amp; Authority Levels
          </h1>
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
