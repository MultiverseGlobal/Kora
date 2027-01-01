"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, Lock, MessageSquarePlus, PlugZap, Printer, Repeat, X } from "lucide-react";
import { MascotState } from "@/config/brand";
import { MascotGuide } from "@/components/MascotGuide";
import { KoraLoading } from "@/components/KoraLoading";
import { DeliverableRenderer } from "@/components/DeliverableRenderer";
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
  const [tweakTarget, setTweakTarget] = useState<string | null>(null);
  const [tweakNote, setTweakNote] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [recurringCreated, setRecurringCreated] = useState(false);
  const [jitConnecting, setJitConnecting] = useState<string | null>(null);
  const [jitNotice, setJitNotice] = useState<string | null>(null);
  const [liveStageMessage, setLiveStageMessage] = useState<string | null>(null);
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [executingStageIdx, setExecutingStageIdx] = useState(0);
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

  useEffect(() => {
    if (!busy) {
      setExecutingStageIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setExecutingStageIdx((prev) => (prev + 1) % 3);
    }, 1700);
    return () => clearInterval(timer);
  }, [busy]);

  // Auto-refresh while Kora is actively executing or verifying
  useEffect(() => {
    const status = bundle?.request.status;
    if (status !== "executing" && status !== "verifying") return;
    const timer = setInterval(() => {
      loadBundle();
    }, 3000);
    return () => clearInterval(timer);
  }, [bundle?.request.status, id]);

  async function submitInlineTweak(targetLabel: string, mode: "proposal" | "deliverable") {
    if (!tweakNote.trim()) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "proposal") {
        const res = await fetch(`/api/requests/${id}/approve`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision: "request_changes",
            changeNotes: `[${targetLabel}] ${tweakNote.trim()}`,
          }),
        });
        if (!res.ok) {
          const d = await res.json();
          setError(d.error ?? "Could not submit tweak.");
          return;
        }
      } else {
        const res = await fetch(`/api/requests/${id}/accept`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision: "request_correction",
            notes: `[${targetLabel}] ${tweakNote.trim()}`,
          }),
        });
        if (!res.ok) {
          const d = await res.json();
          setError(d.error ?? "Could not submit tweak.");
          return;
        }
      }
      setTweakTarget(null);
      setTweakNote("");
      await loadBundle();
    } finally {
      setBusy(false);
    }
  }

  async function copySection(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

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
    setLiveStageMessage(decision === "approve" ? "Starting approved work..." : null);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (decision === "approve") {
        headers.Accept = "text/event-stream";
      }

      const res = await fetch(`/api/requests/${id}/approve`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          decision,
          changeNotes: decision === "request_changes" ? changeNotes : undefined,
        }),
      });

      const contentType = res.headers.get("content-type") ?? "";
      if (res.ok && contentType.includes("text/event-stream") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split("\n\n");
          buffer = frames.pop() ?? "";
          for (const frame of frames) {
            const eventLine = frame.split("\n").find((l) => l.startsWith("event:"));
            const dataLine = frame.split("\n").find((l) => l.startsWith("data:"));
            if (!dataLine) continue;
            const eventType = eventLine?.slice(6).trim() ?? "message";
            try {
              const payload = JSON.parse(dataLine.slice(5).trim());
              if (eventType === "stage" && payload.message) {
                setLiveStageMessage(payload.message);
              } else if (eventType === "error") {
                setError(payload.error ?? "Execution failed.");
              }
            } catch {
              // Ignore malformed partial frame
            }
          }
        }
        await loadBundle();
        return;
      }

      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Action failed.");
        return;
      }
      setChangeNotes("");
      setShowChangeInput(false);
      await loadBundle();
    } finally {
      setLiveStageMessage(null);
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
      <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
        <KoraLoading
          lines={[
            "Pulling up the latest progress...",
            "Loading your conversation & plan...",
          ]}
        />
      </main>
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
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-emerald-700">
                {request.capabilityCategory === "B"
                  ? "Handled with a human specialist"
                  : request.capabilityCategory === "C"
                  ? "Outside current capabilities"
                  : "Kora is handling"}
              </p>
              <h1 className="mt-1.5 font-display text-3xl font-bold text-[#111110]">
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

        <MascotGuide
          state={busy ? "executing" : mapStatusToMascot(request.status)}
          customLine={
            busy
              ? liveStageMessage ??
                [
                  "Confirming your permissions & loading context...",
                  "I'm on it — handling the approved work...",
                  "Checking every detail against your criteria...",
                ][executingStageIdx]
              : undefined
          }
          compact
        />

        {/* Thread */}
        <section className="rounded-3xl border border-[#E6E4DD] bg-white p-6">
          <h2 className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
            Conversation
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
                  {m.senderType === "pleroma"
                    ? "Kora"
                    : m.senderType === "customer"
                    ? "You"
                    : m.senderType}
                </p>
                {m.content.replace(/\n*\[(?:Approval rule|Cadence):[^\]]+\]/g, "").trim()}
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
                    {proposal.approvalStatus === "pending"
                      ? "Waiting for your approval"
                      : proposal.approvalStatus.replace(/_/g, " ")}
                  </span>
                )}
              </div>
            </div>

            <div className="group mt-3 flex items-start justify-between gap-3">
              <p className="text-sm leading-relaxed text-slate-700">{proposal.scopeSummary}</p>
              {proposal.approvalStatus === "pending" && (
                <button
                  type="button"
                  onClick={() => {
                    setTweakTarget((prev) => (prev === "proposal-scope" ? null : "proposal-scope"));
                    setTweakNote("");
                  }}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-2.5 py-1 text-[11px] font-medium text-slate-600 opacity-80 transition hover:border-[#111110] hover:text-[#111110] group-hover:opacity-100"
                >
                  <MessageSquarePlus className="h-3 w-3" />
                  Tweak
                </button>
              )}
            </div>

            {tweakTarget === "proposal-scope" && proposal.approvalStatus === "pending" && (
              <div className="mt-2 flex gap-2 rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] p-2">
                <input
                  type="text"
                  value={tweakNote}
                  onChange={(e) => setTweakNote(e.target.value)}
                  placeholder="How should Kora adjust this scope?"
                  className="flex-1 bg-transparent px-2 text-xs text-[#111110] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={busy || !tweakNote.trim()}
                  onClick={() => submitInlineTweak("Scope", "proposal")}
                  className="cursor-pointer rounded-lg bg-[#111110] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                >
                  Apply
                </button>
              </div>
            )}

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
                {/* Just-in-time Connection prompt only when the task mentions an external app */}
                {(() => {
                  const text = `${request.rawPrompt} ${proposal.requiredPermissions.join(" ")}`.toLowerCase();
                  const appMatches = [
                    { slug: "gmail", label: "Gmail", re: /gmail|email|inbox/ },
                    { slug: "slack", label: "Slack", re: /slack/ },
                    { slug: "googlecalendar", label: "Google Calendar", re: /calendar|meeting|booking/ },
                    { slug: "googlesheets", label: "Google Sheets", re: /sheet|spreadsheet/ },
                    { slug: "hubspot", label: "HubSpot", re: /hubspot|crm/ },
                    { slug: "notion", label: "Notion", re: /notion/ },
                  ].filter((a) => a.re.test(text));
                  if (appMatches.length === 0) return null;
                  return (
                    <div className="rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-3.5">
                      <p className="text-xs font-medium text-[#111110]">
                        Optional: connect your app so Kora can act directly instead of drafting only
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {appMatches.slice(0, 3).map((app) => (
                          <button
                            key={app.slug}
                            type="button"
                            disabled={jitConnecting === app.slug}
                            onClick={async () => {
                              setJitConnecting(app.slug);
                              setJitNotice(null);
                              try {
                                const res = await fetch("/api/connections/oauth", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    appSlug: app.slug,
                                    redirectUrl: window.location.href,
                                  }),
                                });
                                const d = await res.json();
                                if (res.ok && d.connectUrl) {
                                  window.location.href = d.connectUrl;
                                  return;
                                }
                                setJitNotice(d.error ?? `Could not connect ${app.label} right now.`);
                              } finally {
                                setJitConnecting(null);
                              }
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D8D5CC] bg-white px-3 py-1 text-xs font-medium text-[#111110] hover:border-[#111110]"
                          >
                            <PlugZap className="h-3 w-3 text-emerald-600" />
                            {jitConnecting === app.slug ? "Connecting..." : `Connect ${app.label}`}
                          </button>
                        ))}
                      </div>
                      {jitNotice && <p className="mt-2 text-[11px] text-amber-800">{jitNotice}</p>}
                    </div>
                  );
                })()}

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
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-emerald-700">
                  Verified Deliverable
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold text-[#111110]">
                  {request.deliverable.title}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">{request.deliverable.summary}</p>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => {
                    const md = [
                      `# ${request.deliverable!.title}`,
                      request.deliverable!.summary,
                      ...request.deliverable!.sections.map(
                        (s) => `## ${s.heading}\n\n${s.body}`
                      ),
                    ].join("\n\n");
                    copySection("full-deliverable", md);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-3 py-1.5 text-xs font-medium text-[#111110] hover:border-[#111110]"
                >
                  {copiedKey === "full-deliverable" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied Markdown
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy All
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-3 py-1.5 text-xs font-medium text-[#111110] hover:border-[#111110]"
                >
                  <Printer className="h-3.5 w-3.5" /> Print / PDF
                </button>
              </div>
            </div>

            <div className="mt-5 divide-y divide-[#E6E4DD] border-t border-[#E6E4DD]">
              {request.deliverable.sections.map((sec, idx) => {
                const isLocked =
                  idx > 0 &&
                  proposal &&
                  (proposal.paymentStatus === "unpaid" ||
                    proposal.paymentStatus === "pending_quote");
                const targetKey = `deliv-${idx}`;
                const isTweaking = tweakTarget === targetKey;
                return (
                  <div key={sec.heading} className="group relative py-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#111110]">{sec.heading}</h3>
                      {!isLocked && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => copySection(targetKey, sec.body)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-[#111110] hover:text-[#111110]"
                          >
                            {copiedKey === targetKey ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </button>
                          {request.status === "completed" && request.acceptanceStatus !== "accepted" && (
                            <button
                              type="button"
                              onClick={() => {
                                setTweakTarget((prev) => (prev === targetKey ? null : targetKey));
                                setTweakNote("");
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-[#111110] hover:text-[#111110]"
                            >
                              <MessageSquarePlus className="h-3 w-3" />
                              Tweak
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    {isLocked ? (
                      <div className="mt-2 space-y-2.5 rounded-xl border border-dashed border-amber-300 bg-amber-50/70 p-4 text-xs text-amber-900">
                        <div>
                          <Lock className="mr-1.5 inline h-3.5 w-3.5" />
                          Full outcome locked until payment is settled ({proposal.priceDisplay}).
                          Section 1 and verification checks confirm it is ready.
                        </div>
                        <button
                          type="button"
                          disabled={paying}
                          onClick={async () => {
                            setPaying(true);
                            setCheckoutNotice(null);
                            try {
                              const res = await fetch(`/api/requests/${id}/checkout`, {
                                method: "POST",
                              });
                              const d = await res.json();
                              if (res.ok && d.checkoutUrl) {
                                window.location.href = d.checkoutUrl;
                                return;
                              }
                              setCheckoutNotice(
                                d.detail ?? d.error ?? "Online checkout is not active yet."
                              );
                            } finally {
                              setPaying(false);
                            }
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#111110] px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                        >
                          {paying ? "Starting checkout..." : "Pay to Unlock Full Outcome"}
                        </button>
                        {checkoutNotice && <p className="text-[11px] text-amber-950">{checkoutNotice}</p>}
                      </div>
                    ) : (
                      <>
                        <DeliverableRenderer body={sec.body} />
                        {isTweaking && (
                          <div className="mt-3 flex gap-2 rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] p-2">
                            <input
                              type="text"
                              value={tweakNote}
                              onChange={(e) => setTweakNote(e.target.value)}
                              placeholder={`What should Kora change in "${sec.heading}"?`}
                              className="flex-1 bg-transparent px-2 text-xs text-[#111110] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={busy || !tweakNote.trim()}
                              onClick={() => submitInlineTweak(sec.heading, "deliverable")}
                              className="cursor-pointer rounded-lg bg-[#111110] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                            >
                              Request tweak
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {request.deliverable.artifacts && request.deliverable.artifacts.length > 0 && (
              <div className="mt-5 rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-600">
                  Verifiable Proof-of-Work Artifacts
                </p>
                <div className="mt-2.5 space-y-2">
                  {request.deliverable.artifacts.map((art) => (
                    <div
                      key={art.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E4DD] bg-white px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#111110]">
                          {art.label}{" "}
                          <span className="ml-1.5 font-mono text-[10px] uppercase text-slate-400">
                            {art.kind} &middot; {art.backend}
                          </span>
                        </p>
                        <p className="mt-0.5 text-slate-600">{art.detail}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase ${
                            art.status === "verified"
                              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border border-rose-200 bg-rose-50 text-rose-700"
                          }`}
                        >
                          {art.status}
                        </span>
                        {art.url && (
                          <a
                            href={art.url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-[#111110] underline underline-offset-2"
                          >
                            Open &rarr;
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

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
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {request.acceptanceStatus === "accepted" ? (
                    <ApprovalSeal label="Delivery Accepted" />
                  ) : (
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
                  )}

                  {recurringCreated ? (
                    <Link
                      href="/app/responsibilities"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 underline underline-offset-4"
                    >
                      <Repeat className="h-3.5 w-3.5" />
                      Scheduled weekly — view ongoing &rarr;
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          const res = await fetch("/api/responsibilities", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              title: request.title,
                              scope: proposal?.scopeSummary ?? request.rawPrompt.slice(0, 300),
                              schedule: "Weekly (Mondays 9:00 AM)",
                              permissions: proposal?.requiredPermissions ?? ["Check with me first"],
                              expectedOutcomes: request.deliverable?.summary ?? "Verified weekly delivery",
                            }),
                          });
                          if (res.ok) setRecurringCreated(true);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D8D5CC] bg-[#F9F8F5] px-4 py-2 text-xs font-medium text-[#111110] hover:border-[#111110]"
                    >
                      <Repeat className="h-3.5 w-3.5 text-emerald-600" />
                      Run this for me weekly &rarr;
                    </button>
                  )}
                </div>

                {request.acceptanceStatus !== "accepted" && showCorrectionInput && (
                  <div className="mt-3 flex gap-2">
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
          </section>
        )}
      </main>
  );
}
