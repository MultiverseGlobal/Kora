"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRAND } from "@/config/brand";
import { OperatingRule, Organization, UserProfile } from "@/types/domain";

export default function AccountSettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [fullName, setFullName] = useState("");
  const [accountType, setAccountType] = useState<"personal" | "business">("personal");
  const [companyName, setCompanyName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgIndustry, setOrgIndustry] = useState("");
  const [orgCountry, setOrgCountry] = useState("");
  const [rules, setRules] = useState<OperatingRule[]>([]);
  const [ruleCategory, setRuleCategory] = useState<OperatingRule["category"]>("qualification");
  const [ruleText, setRuleText] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function load() {
    const [accRes, memRes] = await Promise.all([fetch("/api/account"), fetch("/api/memory")]);
    if (accRes.status === 401) {
      router.push("/login");
      return;
    }
    const data = await accRes.json();
    const memData = await memRes.json();
    setUser(data.user);
    setOrganizations(data.organizations ?? []);
    setRules(memData.rules ?? []);
    setFullName(data.user?.fullName ?? "");
    setAccountType(data.user?.accountType ?? "personal");
    setCompanyName(data.user?.companyName ?? "");
  }

  async function addRule(e: React.FormEvent) {
    e.preventDefault();
    if (!ruleText.trim()) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: ruleCategory, ruleText }),
      });
      if (res.ok) {
        setRuleText("");
        setSavedMsg(`${BRAND.mascot.name} saved this rule to your operating memory.`);
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleRule(id: string, active: boolean) {
    await fetch("/api/memory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active }),
    });
    await load();
  }

  async function removeRule(id: string) {
    await fetch(`/api/memory?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await load();
  }

  useEffect(() => {
    load();
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, accountType, companyName }),
      });
      if (res.ok) {
        setSavedMsg("Profile updated.");
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function createOrg(e: React.FormEvent) {
    e.preventDefault();
    if (!orgName.trim()) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountType: "business",
          newOrganization: {
            name: orgName.trim(),
            industry: orgIndustry.trim() || undefined,
            country: orgCountry.trim() || undefined,
          },
        }),
      });
      if (res.ok) {
        setOrgName("");
        setOrgIndustry("");
        setOrgCountry("");
        setSavedMsg("Organization added.");
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-5 py-8 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold text-[#111110]">
            Settings &amp; Connected Apps
          </h1>
          <div className="flex items-center gap-2">
            <Link
              href="/app/connections"
              className="rounded-full border border-[#E6E4DD] bg-white px-3.5 py-1.5 text-xs font-medium text-[#111110] hover:border-[#111110]"
            >
              Connected Apps &rarr;
            </Link>
            <Link
              href="/app/activity"
              className="rounded-full border border-[#E6E4DD] bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:border-[#111110] hover:text-[#111110]"
            >
              Activity Log &rarr;
            </Link>
          </div>
        </div>

        {savedMsg && (
          <div className="rounded-md border border-[#1B4332]/30 bg-[#1B4332]/5 px-4 py-2.5 text-sm text-[#1B4332]">
            {savedMsg}
          </div>
        )}

        <section className="rounded-lg border border-[#141413]/12 bg-white p-6 sm:p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#57554E]">
            Account Profile
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#141413]">
            Personal &amp; Business Settings
          </h1>

          <form onSubmit={saveProfile} className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
                Full name
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
                Usage Mode
              </label>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as "personal" | "business")}
                className="mt-1.5 w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm"
              >
                <option value="personal">Personal</option>
                <option value="business">Business / Organization</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
                Primary Company / Workspace Name
              </label>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Optional"
                className="mt-1.5 w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-[#1B4332] px-5 py-2 text-sm font-medium text-[#F8F7F4] hover:bg-[#143326]"
              >
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-lg border border-[#141413]/12 bg-white p-6 sm:p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#57554E]">
            Organizations ({organizations.length})
          </p>
          <h2 className="mt-2 font-serif text-2xl text-[#141413]">
            Manage Business Profiles
          </h2>

          {organizations.length > 0 && (
            <ul className="mt-4 divide-y divide-[#141413]/10 border-y border-[#141413]/10">
              {organizations.map((org) => (
                <li key={org.id} className="flex items-center justify-between py-3 text-sm">
                  <span className="font-medium text-[#141413]">{org.name}</span>
                  <span className="font-mono text-xs text-[#57554E]">
                    {[org.industry, org.country].filter(Boolean).join(" · ") || "General"}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={createOrg} className="mt-6 grid gap-3 sm:grid-cols-3">
            <input
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Organization name"
              className="rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm"
            />
            <input
              value={orgIndustry}
              onChange={(e) => setOrgIndustry(e.target.value)}
              placeholder="Industry (e.g. Hospitality)"
              className="rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                value={orgCountry}
                onChange={(e) => setOrgCountry(e.target.value)}
                placeholder="Country"
                className="w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={saving}
                className="shrink-0 rounded-md bg-[#141413] px-4 py-2 text-sm font-medium text-[#F8F7F4]"
              >
                Add
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-lg border border-[#141413]/12 bg-white p-6 sm:p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#57554E]">
            Operating Memory ({rules.filter((r) => r.active).length} active)
          </p>
          <h2 className="mt-2 font-serif text-2xl text-[#141413]">
            How {BRAND.mascot.name} Operates For You
          </h2>
          <p className="mt-1 text-sm text-[#57554E]">
            Teach {BRAND.mascot.name} your tone, pricing, qualification criteria, and hard boundaries
            once—applied automatically across requests and enquiries.
          </p>

          <form onSubmit={addRule} className="mt-5 flex flex-wrap gap-2">
            <select
              value={ruleCategory}
              onChange={(e) => setRuleCategory(e.target.value as OperatingRule["category"])}
              className="rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm"
            >
              <option value="qualification">Qualification</option>
              <option value="tone">Tone &amp; Voice</option>
              <option value="pricing">Pricing</option>
              <option value="boundary">Hard Boundary</option>
              <option value="general">General</option>
            </select>
            <input
              required
              value={ruleText}
              onChange={(e) => setRuleText(e.target.value)}
              placeholder="e.g., Never quote under $500; always ask for event date and headcount."
              className="flex-1 rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-md bg-[#111110] px-4 py-2 text-sm font-medium text-white"
            >
              Add Rule
            </button>
          </form>

          {rules.length > 0 && (
            <ul className="mt-5 divide-y divide-[#141413]/10 border-y border-[#141413]/10">
              {rules.map((rule) => (
                <li key={rule.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className={rule.active ? "" : "opacity-50"}>
                    <span className="mr-2 rounded bg-[#F8F7F4] px-2 py-0.5 font-mono text-[10px] uppercase text-[#57554E]">
                      {rule.category}
                    </span>
                    <span className="text-sm text-[#141413]">{rule.ruleText}</span>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => toggleRule(rule.id, !rule.active)}
                      className="cursor-pointer rounded border border-[#141413]/15 px-2.5 py-1 hover:bg-[#F8F7F4]"
                    >
                      {rule.active ? "Pause" : "Enable"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRule(rule.id)}
                      className="cursor-pointer rounded border border-red-200 px-2.5 py-1 text-red-700 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {user && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-xs text-[#57554E]">
              Signed in as {user.email} &middot; Role: {user.role}
            </p>
            <Link
              href="/onboarding"
              className="text-xs font-medium text-[#111110] underline underline-offset-4"
            >
              Re-run Setup / Onboarding
            </Link>
          </div>
        )}
      </main>
  );
}
