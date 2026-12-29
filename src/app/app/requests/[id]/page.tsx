"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Lock, X } from "lucide-react";
import { MascotState } from "@/config/brand";
import { MascotGuide } from "@/components/MascotGuide";
import { ApprovalSeal } from "@/components/ApprovalSeal";
import {
  CapabilityDefinition,
  ExecutionRun,
  RequestMessage,
  RequestStatus,
  RequestTimelineEvent,
  ServiceProposal,
  ServiceRequest,
} from "@/types/domain";

function mapStatusToMascot(status: RequestStatus): MascotState {
  switch (status) {
    case "clarifying":
      return "clarifying";
    case "proposed":
      return "proposed";
    case "approved":
      return "approved";
    case "executing":
      return "executing";
    case "verifying":
      return "verifying";
    case "completed":
      return "completed";
    case "escalated":
      return "escalated";
    case "unsupported":
      return "unsupported";
    case "failed":
      return "failed";
    default:
      return "intake";
  }
}

interface Bundle {
  request: ServiceRequest;
  messages: RequestMessage[];
  proposal: ServiceProposal | null;
  executionRuns: ExecutionRun[];
  timeline?: RequestTimelineEvent[];
  capability: CapabilityDefinition | null;
}

export default function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [reply, setReply] = useState("");
  const [changeNotes, setChangeNotes] = useState("");
  const [showChangeInput, setShowChangeInput] = useState(false);
  const [correctionNotes, setCorrectionNotes] = useState("");
  const [showCorrectionInput, setShowCorrectionInput] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadBundle() {
    const res = await fetch(`/api/requests/${id}`);
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    if (!res.ok) {
      setError("Could not load request.");
      setLoading(false);
      return;
    }
    const data = await res.json();
    setBundle(data);
    setLoading(false);
  }

  useEffect(() => {
    loadBundle();
  }, [id]);

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!reply.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/requests/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: reply }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Failed to send message.");
        return;
      }
      setReply("");
      await loadBundle();
    } finally {
      setBusy(false);
    }
  }

  async function handleApproval(decision: "approve" | "reject" | "request_changes") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/requests/${id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          changeNotes: decision === "request_changes" ? changeNotes : undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Action failed.");
        return;
      }
      setChangeNotes("");
      setShowChangeInput(false);
      await loadBundle();
    } finally {
      setBusy(false);
    }
  }

  async function handleDeliveryDecision(decision: "accept" | "request_correction") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/requests/${id}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          notes: decision === "request_correction" ? correctionNotes : undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Failed to record response.");
        return;
      }
      setCorrectionNotes("");
      setShowCorrectionInput(false);
      await loadBundle();
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F9F8F5] p-10 font-mono text-xs text-slate-500">
        Loading request...
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="min-h-screen bg-[#F9F8F5] p-10 text-sm text-rose-700">
        {error ?? "Not found"}
      </div>
    );
  }

  const { request, messages, proposal, executionRuns, timeline = [], capability } = bundle;
  const latestRun = executionRuns[0];

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-5 py-8 sm:px-8">
      <div className="flex items-center justify-between">
        <Link href="/app" className="text-sm font-medium text-slate-600 hover:text-[#111110]">
          &larr; Back to Home
        </Link>
        <span className="rounded-full border border-[#E6E4DD] bg-white px-3 py-0.5 font-mono text-[11px] uppercase text-[#111110]">
          {request.status}
        </span>
      </div>
        <section className="pb-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500">
                CAT-{request.capabilityCategory ?? "?"} &middot;{" "}
                {capability?.name ?? "Unassigned"} &middot;{" "}
                {request.engagementType ?? (request.serviceMode === "ongoing" ? "responsibility" : "task")}
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold text-[#111110]">
                {request.title}
              </h1>
            </div>
            {capability?.executionMode === "simulated" && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 font-mono text-xs text-amber-800">
                Simulation Mode
              </span>
            )}
          </div>
        </section>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        <MascotGuide state={mapStatusToMascot(request.status)} compact />

        {timeline.length > 0 && (
          <section className="rounded-2xl border border-[#E6E4DD] bg-white p-5">
            <h2 className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Timeline
            </h2>
            <ol className="mt-3 flex flex-wrap gap-2">
              {timeline.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-3 py-1 font-mono text-[11px] text-[#111110]"
                >
                  <span className="font-semibold">{ev.label}</span>
                  {ev.detail && <span className="text-slate-500"> &mdash; {ev.detail}</span>}
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Thread */}
        <section className="rounded-3xl border border-[#E6E4DD] bg-white p-6">
          <h2 className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
            01 / Conversation &amp; Clarification
          </h2>
          <div className="mt-4 space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-2xl p-4 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.senderType === "customer"
                    ? "ml-8 bg-[#111110] text-white"
                    : m.senderType === "founder"
                    ? "mr-8 border border-amber-200 bg-amber-50/70 text-[#111110]"
                    : "mr-8 border border-[#E6E4DD] bg-[#F9F8F5] text-[#111110]"
                }`}
              >
                <p className="mb-1 font-mono text-[10px] uppercase tracking-wider opacity-60">
                  {m.senderType}
                </p>
                {m.content}
              </div>
            ))}
          </div>

          {request.status !== "completed" &&
            request.status !== "cancelled" &&
            request.status !== "unsupported" && (
              <form onSubmit={sendReply} className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={
                    request.status === "clarifying"
                      ? "Answer the clarifying question(s) above..."
                      : "Add a follow-up note..."
                  }
                  className="flex-1 rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] px-3.5 py-2.5 text-sm focus:border-[#111110] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy || !reply.trim()}
                  className="cursor-pointer rounded-xl bg-[#111110] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  Send
                </button>
              </form>
            )}
        </section>

        {/* Proposal & Approval Gate */}
        {proposal && (
          <section className="rounded-3xl border border-[#E6E4DD] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                02 / Service Proposal &amp; Approval Gate
              </h2>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                {proposal.approvalStatus === "approved" ? (
                  <ApprovalSeal label="Approved" />
                ) : (
                  <span className="rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-2.5 py-0.5 text-[#111110]">
                    Approval: {proposal.approvalStatus}
                  </span>
                )}
                <span className="rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-2.5 py-0.5 text-[#111110]">
                  Payment: {proposal.paymentStatus}
                </span>
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-700">{proposal.scopeSummary}</p>

            {(proposal.includedItems?.length || proposal.excludedItems?.length) && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {proposal.includedItems && proposal.includedItems.length > 0 && (
                  <div className="rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-700">
                      Included
                    </p>
                    <ul className="mt-2 space-y-1 text-xs text-slate-700">
                      {proposal.includedItems.map((item) => (
                        <li key={item} className="flex items-start gap-1.5">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {proposal.excludedItems && proposal.excludedItems.length > 0 && (
                  <div className="rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                      Excluded
                    </p>
                    <ul className="mt-2 space-y-1 text-xs text-slate-600">
                      {proposal.excludedItems.map((item) => (
                        <li key={item} className="flex items-start gap-1.5">
                          <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-3.5">
                <p className="font-mono text-[10px] uppercase text-slate-500">Recommended Model</p>
                <p className="mt-1 text-sm font-semibold text-[#111110]">
                  {proposal.recommendedCadence === "retainer" ||
                  request.serviceMode === "ongoing"
                    ? "Ongoing Retainer"
                    : "One-off Outcome"}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-3.5">
                <p className="font-mono text-[10px] uppercase text-slate-500">Commercial Terms</p>
                <p className="mt-1 text-sm font-semibold text-[#111110]">{proposal.priceDisplay}</p>
              </div>
              <div className="rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-3.5">
                <p className="font-mono text-[10px] uppercase text-slate-500">Permissions</p>
                <p className="mt-1 text-xs text-slate-700">
                  {proposal.requiredPermissions.join("; ") || "None"}
                </p>
              </div>
            </div>

            {proposal.approvalStatus === "pending" && (
              <div className="mt-5 space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => handleApproval("approve")}
                    disabled={busy}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    {busy ? "Processing..." : "Approve & Proceed"}
                  </button>
                  <button
                    onClick={() => setShowChangeInput((v) => !v)}
                    disabled={busy}
                    className="cursor-pointer rounded-full border border-[#E6E4DD] px-4 py-2 text-sm font-medium text-[#111110] hover:bg-[#F9F8F5] disabled:opacity-50"
                  >
                    Request Changes
                  </button>
                  <button
                    onClick={() => handleApproval("reject")}
                    disabled={busy}
                    className="cursor-pointer rounded-full border border-[#E6E4DD] px-4 py-2 text-sm font-medium text-slate-500 hover:bg-[#F9F8F5] disabled:opacity-50"
                  >
                    Decline
                  </button>
                </div>

                {showChangeInput && (
                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      value={changeNotes}
                      onChange={(e) => setChangeNotes(e.target.value)}
                      placeholder="Describe what you'd like adjusted in scope, timeline, or terms..."
                      className="flex-1 rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] px-3.5 py-2 text-sm"
                    />
                    <button
                      onClick={() => handleApproval("request_changes")}
                      disabled={busy || !changeNotes.trim()}
                      className="cursor-pointer rounded-xl bg-[#111110] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                    >
                      Submit Changes
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* Deliverable & Verification */}
        {request.deliverable && (
          <section className="rounded-3xl border border-emerald-200 bg-white p-6">
            {request.deliverable.isSimulation && request.deliverable.simulationNotice && (
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <strong>Simulation Notice:</strong> {request.deliverable.simulationNotice}
              </div>
            )}
            <p className="font-mono text-[11px] uppercase tracking-wider text-emerald-700">
              03 / Verified Deliverable
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#111110]">
              {request.deliverable.title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">{request.deliverable.summary}</p>

            <div className="mt-5 divide-y divide-[#E6E4DD] border-t border-[#E6E4DD]">
              {request.deliverable.sections.map((sec, idx) => {
                const isLocked =
                  idx > 0 &&
                  proposal &&
                  (proposal.paymentStatus === "unpaid" ||
                    proposal.paymentStatus === "pending_quote");
                return (
                  <div key={sec.heading} className="relative py-4">
                    <h3 className="text-sm font-semibold text-[#111110]">{sec.heading}</h3>
                    {isLocked ? (
                      <div className="mt-2 rounded-xl border border-dashed border-amber-300 bg-amber-50/70 p-4 text-xs text-amber-900">
                        <Lock className="mr-1.5 inline h-3.5 w-3.5" />
                        Preview locked until payment/quote is settled ({proposal.priceDisplay}).
                        Section 1 and the verification checks above confirm the outcome is ready.
                      </div>
                    ) : (
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                        {sec.body}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {request.deliverable.suggestions && request.deliverable.suggestions.length > 0 && (
              <div className="mt-5 rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-700">
                  Kora&apos;s Suggested Next Automations
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                  {request.deliverable.suggestions.map((s) => (
                    <li key={s}>&bull; {s}</li>
                  ))}
                </ul>
              </div>
            )}

            {latestRun && (
              <div className="mt-4 border-t border-[#E6E4DD] pt-4">
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                  Verification Checks ({latestRun.verificationPassed ? "PASSED" : "FAILED"})
                </h3>
                <ul className="mt-2 space-y-1.5 font-mono text-xs text-[#111110]">
                  {latestRun.verificationChecks.map((vc) => (
                    <li key={vc.rule}>
                      {vc.passed ? "[PASS]" : "[FAIL]"} {vc.rule} &mdash;{" "}
                      <span className="text-slate-500">{vc.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {request.status === "completed" && (
              <div className="mt-6 border-t border-[#E6E4DD] pt-5">
                {request.acceptanceStatus === "accepted" ? (
                  <ApprovalSeal label="Delivery Accepted" />
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleDeliveryDecision("accept")}
                        disabled={busy}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" />
                        Accept Delivery
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCorrectionInput((v) => !v)}
                        disabled={busy}
                        className="cursor-pointer rounded-full border border-[#E6E4DD] px-4 py-2 text-sm font-medium text-[#111110] hover:bg-[#F9F8F5] disabled:opacity-50"
                      >
                        Request Correction
                      </button>
                    </div>

                    {showCorrectionInput && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={correctionNotes}
                          onChange={(e) => setCorrectionNotes(e.target.value)}
                          placeholder="Tell us what needs to be fixed or adjusted..."
                          className="flex-1 rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] px-3.5 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeliveryDecision("request_correction")}
                          disabled={busy || !correctionNotes.trim()}
                          className="cursor-pointer rounded-xl bg-[#111110] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                        >
                          Submit
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </main>
  );
}
