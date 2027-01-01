"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRAND } from "@/config/brand";
import { MascotGuide } from "@/components/MascotGuide";
import { OngoingResponsibility } from "@/types/domain";

export default function ResponsibilitiesPage() {
  const router = useRouter();
  const [items, setItems] = useState<OngoingResponsibility[]>([]);
  const [title, setTitle] = useState("");
  const [scope, setScope] = useState("");
  const [schedule, setSchedule] = useState("Weekly (Mondays 9:00 AM)");
  const [permissions, setPermissions] = useState("");
  const [expectedOutcomes, setExpectedOutcomes] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [runningId, setRunningId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/responsibilities");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const data = await res.json();
    setItems(data.responsibilities ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const formData = new FormData(e.currentTarget);
    const finalTitle = (title || String(formData.get("title") ?? "")).trim();
    const finalScope = (scope || String(formData.get("scope") ?? "")).trim();
    const finalSchedule = (schedule || String(formData.get("schedule") ?? "")).trim() || "Weekly (Mondays 9:00 AM)";
    const finalPermissions = (permissions || String(formData.get("permissions") ?? ""))
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const finalOutcomes =
      (expectedOutcomes || String(formData.get("expectedOutcomes") ?? "")).trim() ||
      "Verified recurring update delivered";

    if (!finalTitle || !finalScope) {
      setFormError("Please give this ongoing work a title and what Kora should handle.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/responsibilities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: finalTitle,
          scope: finalScope,
          schedule: finalSchedule,
          permissions: finalPermissions,
          expectedOutcomes: finalOutcomes,
        }),
      });
      if (res.ok) {
        setTitle("");
        setScope("");
        setPermissions("");
        setExpectedOutcomes("");
        await load();
      } else {
        const d = await res.json().catch(() => ({}));
        setFormError(d.error ?? "Could not save responsibility.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id: string, status: "active" | "paused" | "cancelled") {
    await fetch("/api/responsibilities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await load();
  }

  async function runCheckIn(id: string) {
    setRunningId(id);
    try {
      await fetch("/api/responsibilities/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ responsibilityId: id }),
      });
      await load();
    } finally {
      setRunningId(null);
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-5 py-8 sm:px-8">
        <MascotGuide state="ongoing" compact />

        <section className="rounded-lg border border-[#141413]/12 bg-white p-6 sm:p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#57554E]">
            Recurring Service Contract
          </p>
          <h1 className="mt-2 font-serif text-3xl text-[#141413]">
            Establish an ongoing responsibility
          </h1>
          <p className="mt-1 text-sm text-[#57554E]">
            Define recurring work with explicit scope, permissions, schedule, and cancellation
            controls.
          </p>

          {formError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <form onSubmit={handleCreate} noValidate className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
                Title
              </label>
              <input
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Weekly enquiry follow-up digest"
                className="mt-1.5 w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
                Schedule
              </label>
              <input
                name="schedule"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
                Scope
              </label>
              <input
                name="scope"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                placeholder="Review incoming enquiries, categorize priority, and prepare summary"
                className="mt-1.5 w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
                Permissions (comma-separated)
              </label>
              <input
                name="permissions"
                value={permissions}
                onChange={(e) => setPermissions(e.target.value)}
                placeholder="Read-only inbox summary, Draft replies for approval"
                className="mt-1.5 w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
                Expected Outcomes
              </label>
              <input
                name="expectedOutcomes"
                value={expectedOutcomes}
                onChange={(e) => setExpectedOutcomes(e.target.value)}
                placeholder="Zero missed enquiries; Monday summary delivered"
                className="mt-1.5 w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-[#1B4332] px-5 py-2 text-sm font-medium text-[#F8F7F4] hover:bg-[#143326] disabled:opacity-50"
              >
                {saving ? "Saving..." : "Create Responsibility"}
              </button>
            </div>
          </form>
        </section>

        <section>
          <div className="border-b border-[#141413]/10 pb-2">
            <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-[#57554E]">
              Active &amp; Past Responsibilities
            </h2>
          </div>

          {items.length === 0 ? (
            <p className="py-6 text-sm text-[#57554E]">No ongoing responsibilities configured yet.</p>
          ) : (
            <div className="divide-y divide-[#141413]/10 border-b border-[#141413]/10 bg-white px-5">
              {items.map((item) => (
                <div key={item.id} className="py-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="font-medium text-[#141413]">{item.title}</h3>
                      <p className="mt-1 text-sm text-[#57554E]">{item.scope}</p>
                      <p className="mt-2 font-mono text-xs text-[#57554E]">
                        SCHEDULE: {item.schedule} &middot; OUTCOME: {item.expectedOutcomes}
                      </p>
                      {item.permissions.length > 0 && (
                        <p className="mt-1 font-mono text-xs text-[#57554E]">
                          PERMISSIONS: {item.permissions.join(", ")}
                        </p>
                      )}
                      {item.lastReport && (
                        <p className="mt-2 rounded-lg border border-[#E6E4DD] bg-[#F9F8F5] px-3 py-2 text-xs text-slate-700">
                          <strong>Latest report:</strong> {item.lastReport}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-sm border border-[#141413]/15 bg-[#F8F7F4] px-2 py-0.5 font-mono text-[11px] uppercase text-[#141413]">
                        {item.status}
                      </span>
                      {item.status === "active" && (
                        <button
                          onClick={() => runCheckIn(item.id)}
                          disabled={runningId === item.id}
                          className="cursor-pointer rounded-sm bg-[#111110] px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                        >
                          {runningId === item.id ? "Running..." : "Run Check-in"}
                        </button>
                      )}
                      {item.status === "active" && (
                        <button
                          onClick={() => updateStatus(item.id, "paused")}
                          className="rounded-sm border border-[#141413]/20 px-2.5 py-1 text-xs hover:bg-[#F1EFEA]"
                        >
                          Pause
                        </button>
                      )}
                      {item.status === "paused" && (
                        <button
                          onClick={() => updateStatus(item.id, "active")}
                          className="rounded-sm border border-[#141413]/20 px-2.5 py-1 text-xs hover:bg-[#F1EFEA]"
                        >
                          Resume
                        </button>
                      )}
                      {item.status !== "cancelled" && (
                        <button
                          onClick={() => updateStatus(item.id, "cancelled")}
                          className="rounded-sm border border-red-200 px-2.5 py-1 text-xs text-red-700 hover:bg-red-50"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
  );
}
