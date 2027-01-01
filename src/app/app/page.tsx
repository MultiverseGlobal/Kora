"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock, Dices, Eye, Globe, Paperclip, ShieldCheck, Repeat, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { BRAND } from "@/config/brand";
import { KoraCharacter } from "@/components/KoraCharacter";
import { LeadEnquiry, OngoingResponsibility, RequestAttachment, ServiceRequest } from "@/types/domain";

interface OutcomePlaybook {
  id: string;
  title: string;
  cadence: "One-off" | "Ongoing";
  summary: string;
  prompt: string;
  previewDeliverable: string;
}

const RECOGNIZABLE_OUTCOMES: OutcomePlaybook[] = [
  {
    id: "lead-pipeline",
    title: "Turn incoming leads into booked calls & CRM records",
    cadence: "Ongoing",
    summary: "Qualify inbound leads, update your CRM or Sheet, and route hot deals automatically.",
    prompt:
      "Set up an ongoing lead pipeline: qualify incoming enquiries against my rules, log qualified leads into my CRM or Google Sheet, and send approved follow-ups until booked.",
    previewDeliverable:
      "Live lead intake + qualification + CRM/Sheet sync + 48h follow-up tracking with proof.",
  },
  {
    id: "client-onboarding",
    title: "Automate my client onboarding workflow",
    cadence: "Ongoing",
    summary: "Collect client info, set up workspace docs, and notify your team without manual chasing.",
    prompt:
      "Automate my client onboarding: collect required assets, create a Notion/project checklist, notify my team in Slack, and flag anything missing.",
    previewDeliverable:
      "Connected onboarding workflow with live Slack/Notion actions and verified completion log.",
  },
  {
    id: "competitor-monitor",
    title: "Audit competitors & find positioning gaps",
    cadence: "One-off",
    summary: "Extract live pricing and positioning from competitor sites and deliver verified gaps.",
    prompt:
      "Research my top competitors from their live websites, compare their pricing and positioning, and deliver 3 verified gaps we can win on.",
    previewDeliverable:
      "Comparison matrix with live source links, proof-of-work artifacts, and concrete plays.",
  },
  {
    id: "quiet-deals",
    title: "Recover quiet leads & overdue follow-ups",
    cadence: "Ongoing",
    summary: "Spot stalled deals or unanswered enquiries and run structured follow-up sequences.",
    prompt:
      "Monitor my unanswered enquiries and stalled leads every week, prepare targeted follow-ups across email or SMS, and track responses.",
    previewDeliverable:
      "Stalled-lead recovery queue with scheduled check-ins and verified delivery logs.",
  },
];

const KORA_POKE_LINES = [
  "I'm here whenever you want something off your plate.",
  "Nothing leaves without your approval.",
  "Tell me the outcome—I'll sort out the rest.",
];

const SCOPING_STEPS = [
  "I'm working out the cleanest way to handle this...",
  "Checking what's needed and whether anything needs your word...",
  "Preparing a clear plan for you...",
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function CustomerWorkspacePage() {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [prompt, setPrompt] = useState("");
  const [attachments, setAttachments] = useState<RequestAttachment[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [enquiries, setEnquiries] = useState<LeadEnquiry[]>([]);
  const [responsibilities, setResponsibilities] = useState<OngoingResponsibility[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [scopingStepIdx, setScopingStepIdx] = useState(0);
  const [previewPlaybookId, setPreviewPlaybookId] = useState<string | null>(null);
  const [checkFirst, setCheckFirst] = useState(true);
  const [isOngoing, setIsOngoing] = useState(false);
  const [pokeIndex, setPokeIndex] = useState<number | null>(null);
  const [autoSetupInput, setAutoSetupInput] = useState("");
  const [autoSetupBusy, setAutoSetupBusy] = useState(false);
  const [autoSetupDone, setAutoSetupDone] = useState<string | null>(null);
  const [showAutoSetup, setShowAutoSetup] = useState(false);
  const [firstName, setFirstName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    const [reqRes, enqRes, respRes, memRes, accRes] = await Promise.all([
      fetch("/api/requests"),
      fetch("/api/enquiries"),
      fetch("/api/responsibilities"),
      fetch("/api/memory"),
      fetch("/api/account"),
    ]);
    if (reqRes.status === 401) {
      router.push("/login");
      return;
    }
    const [reqData, enqData, respData, memData, accData] = await Promise.all([
      reqRes.json(),
      enqRes.ok ? enqRes.json() : { enquiries: [] },
      respRes.ok ? respRes.json() : { responsibilities: [] },
      memRes.ok ? memRes.json() : { rules: [] },
      accRes.ok ? accRes.json() : { user: null },
    ]);
    setRequests(reqData.requests ?? []);
    setEnquiries(enqData.enquiries ?? []);
    setResponsibilities(respData.responsibilities ?? []);
    const full = (accData.user?.fullName as string | undefined)?.trim();
    if (full) {
      const candidate = full.includes("@") ? full.split("@")[0] : full.split(" ")[0];
      if (candidate && full.toLowerCase() !== BRAND.mascot.name.toLowerCase()) {
        setFirstName(candidate);
      }
    }
    const hasRules = (memData.rules ?? []).length > 0;
    const dismissed =
      typeof window !== "undefined" && window.localStorage.getItem("kora_hide_autosetup") === "1";
    setShowAutoSetup(!hasRules && !dismissed);
    setLoading(false);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const draft = params.get("draft");
    if (draft) {
      setPrompt(draft);
    } else {
      const saved = window.localStorage.getItem("kora_request_draft");
      if (saved) setPrompt(saved);
    }
    loadData();
  }, []);

  useEffect(() => {
    if (prompt.trim()) {
      window.localStorage.setItem("kora_request_draft", prompt);
    } else {
      window.localStorage.removeItem("kora_request_draft");
    }
  }, [prompt]);

  useEffect(() => {
    if (!submitting) {
      setScopingStepIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setScopingStepIdx((prev) => (prev + 1) % SCOPING_STEPS.length);
    }, 1500);
    return () => clearInterval(timer);
  }, [submitting]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          attachments,
          preferences: { checkFirst, isOngoing },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not submit request.");
        return;
      }
      setPrompt("");
      window.localStorage.removeItem("kora_request_draft");
      setAttachments([]);
      router.push(`/app/requests/${data.request.id}`);
    } finally {
      setSubmitting(false);
    }
  }

  function handleRemixPlaybook(pb: OutcomePlaybook) {
    setPrompt(pb.prompt);
    setIsOngoing(pb.cadence === "Ongoing");
    setPreviewPlaybookId(null);
    textareaRef.current?.focus();
  }

  const needsYou = requests.filter((r) => ["clarifying", "proposed"].includes(r.status));
  const pendingEnquiries = enquiries.filter((e) => e.status === "pending_approval");
  const inProgress = requests.filter((r) =>
    ["intake", "approved", "executing", "verifying", "escalated"].includes(r.status)
  );
  const activeOngoing = responsibilities.filter((r) => r.status === "active");
  const handled = requests.filter((r) => r.status === "completed");

  const activeCount = needsYou.length + pendingEnquiries.length + inProgress.length + activeOngoing.length;

  const contextualNudges: string[] = [];
  if (pendingEnquiries.length > 0) {
    contextualNudges.push(
      `You have ${pendingEnquiries.length} ${
        pendingEnquiries.length === 1 ? "reply" : "replies"
      } waiting for your approval.`
    );
  }
  if (needsYou.length > 0) {
    contextualNudges.push(
      `${needsYou.length} ${needsYou.length === 1 ? "request needs" : "requests need"} your word before I continue.`
    );
  }
  const escalatedCount = inProgress.filter((r) => r.status === "escalated").length;
  if (escalatedCount > 0) {
    contextualNudges.push(
      `I'm waiting on a specialist update for ${escalatedCount} ${
        escalatedCount === 1 ? "request" : "requests"
      }.`
    );
  }
  if (activeOngoing.length > 0) {
    contextualNudges.push(
      `${activeOngoing.length} ongoing ${
        activeOngoing.length === 1 ? "responsibility is" : "responsibilities are"
      } running on schedule.`
    );
  }

  const pokePool = contextualNudges.length > 0 ? contextualNudges : KORA_POKE_LINES;

  const activeSubtitle = submitting
    ? SCOPING_STEPS[scopingStepIdx]
    : pokeIndex !== null
    ? pokePool[pokeIndex % pokePool.length]
    : contextualNudges[0]
    ? contextualNudges[0]
    : activeCount > 0
    ? `${BRAND.mascot.name} is handling ${activeCount} ${activeCount === 1 ? "thing" : "things"} for you.`
    : "Tell me what you want off your plate.";

  return (
    <main className="mx-auto max-w-2xl space-y-10 px-5 py-10 sm:px-8 sm:py-14">
      {/* Service Briefing Header */}
      <section className="space-y-6">
        <div className="flex items-center gap-4">
          <KoraCharacter
            state={
              submitting
                ? "executing"
                : needsYou.length > 0 || pendingEnquiries.length > 0
                ? "proposed"
                : prompt.trim()
                ? "clarifying"
                : "discovery"
            }
            size={68}
            onPoke={() =>
              setPokeIndex((prev) =>
                prev === null ? 0 : (prev + 1) % pokePool.length
              )
            }
          />
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#111110]">
              {getGreeting()}
              {firstName ? `, ${firstName}.` : "."}
            </h1>
            <AnimatePresence mode="wait">
              <motion.p
                key={activeSubtitle}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                className={`mt-1 text-sm ${
                  submitting ? "font-medium text-emerald-700" : "text-slate-600"
                }`}
              >
                {activeSubtitle}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Service Inbox First — what Kora is handling right now */}
      {!loading && (needsYou.length > 0 || pendingEnquiries.length > 0 || inProgress.length > 0 || activeOngoing.length > 0 || handled.length > 0) && (
        <div className="space-y-7">
          {(needsYou.length > 0 || pendingEnquiries.length > 0) && (
            <section className="space-y-2.5">
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-amber-800">
                Needs your attention
              </h2>
              <div className="divide-y divide-[#E6E4DD] overflow-hidden rounded-2xl border border-amber-200 bg-white">
                {needsYou.map((req) => (
                  <Link
                    key={req.id}
                    href={`/app/requests/${req.id}`}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-amber-50/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#111110]">{req.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {req.status === "proposed"
                          ? "Plan prepared — waiting for your approval"
                          : "One quick question before Kora continues"}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-[#111110]">
                      Review &rarr;
                    </span>
                  </Link>
                ))}
                {pendingEnquiries.map((enq) => (
                  <Link
                    key={enq.id}
                    href="/app/enquiries"
                    className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-amber-50/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#111110]">
                        Approve {enq.senderName}&apos;s reply
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Drafted and waiting for your word before sending
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-[#111110]">
                      Approve &rarr;
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {(inProgress.length > 0 || activeOngoing.length > 0) && (
            <section className="space-y-2.5">
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                In progress
              </h2>
              <div className="divide-y divide-[#E6E4DD] overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white">
                {inProgress.map((req) => (
                  <Link
                    key={req.id}
                    href={`/app/requests/${req.id}`}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F9F8F5]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Clock className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="truncate text-sm font-medium text-[#111110]">
                        {req.title}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500">
                      {req.status === "escalated" ? "With specialist" : "Handling"}
                    </span>
                  </Link>
                ))}
                {activeOngoing.map((resp) => (
                  <Link
                    key={resp.id}
                    href="/app/responsibilities"
                    className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F9F8F5]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Clock className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="truncate text-sm font-medium text-[#111110]">
                        {resp.title}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500">{resp.schedule}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {handled.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Completed
              </h2>
              <div className="divide-y divide-[#E6E4DD] overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white/80">
                {handled.slice(0, 4).map((req) => (
                  <Link
                    key={req.id}
                    href={`/app/requests/${req.id}`}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-white"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="truncate text-sm text-slate-700">{req.title}</span>
                    </div>
                    <span className="text-xs text-slate-400">
                      {req.acceptanceStatus === "accepted" ? "Accepted" : "Ready"}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Delegate Next Outcome */}
      <section className="space-y-5">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#111110]">
            What would you like off your plate?
          </h2>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {showAutoSetup && (
          <div className="rounded-2xl border border-[#E6E4DD] bg-[#F4F2EC]/80 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#111110]">
                <Globe className="h-3.5 w-3.5 text-emerald-700" />
                <span>Skip setup — let {BRAND.mascot.name} learn your business in 5 seconds</span>
              </div>
              <button
                type="button"
                aria-label="Dismiss quick setup"
                onClick={() => {
                  setShowAutoSetup(false);
                  window.localStorage.setItem("kora_hide_autosetup", "1");
                }}
                className="cursor-pointer text-slate-400 hover:text-[#111110]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!autoSetupInput.trim()) return;
                setAutoSetupBusy(true);
                try {
                  const res = await fetch("/api/account/auto-setup", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ input: autoSetupInput.trim() }),
                  });
                  const d = await res.json();
                  if (res.ok) {
                    setAutoSetupDone(
                      `Got it${d.companyName ? ` for ${d.companyName}` : ""} — saved ${d.rules?.length ?? 1} operating rule(s) automatically.`
                    );
                    setShowAutoSetup(false);
                    window.localStorage.setItem("kora_hide_autosetup", "1");
                  }
                } finally {
                  setAutoSetupBusy(false);
                }
              }}
              className="mt-2.5 flex flex-wrap gap-2"
            >
              <input
                type="text"
                value={autoSetupInput}
                onChange={(e) => setAutoSetupInput(e.target.value)}
                placeholder="Paste your website URL or 1 sentence on what you do..."
                className="min-w-[220px] flex-1 rounded-xl border border-[#D8D5CC] bg-white px-3 py-2 text-xs text-[#111110] placeholder:text-slate-400 focus:border-[#111110] focus:outline-none"
              />
              <button
                type="submit"
                disabled={autoSetupBusy || !autoSetupInput.trim()}
                className="cursor-pointer rounded-xl bg-[#111110] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
              >
                {autoSetupBusy ? "Learning..." : "Learn my business"}
              </button>
            </form>
          </div>
        )}

        {autoSetupDone && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            {autoSetupDone}
          </div>
        )}

        <form
          onSubmit={handleCreate}
          className="rounded-3xl border border-[#D8D5CC] bg-white p-4 shadow-[0_6px_28px_rgba(17,17,16,0.05)] focus-within:border-[#111110]"
        >
          <textarea
            ref={textareaRef}
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe what you need done in plain language..."
            className="w-full resize-none bg-transparent p-1.5 text-sm text-[#111110] placeholder:text-slate-400 focus:outline-none"
          />

          {attachments.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {attachments.map((att) => (
                <span
                  key={att.id}
                  className="inline-flex items-center gap-2 rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-3 py-1 font-mono text-xs text-slate-700"
                >
                  {att.name}
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                    }
                    className="cursor-pointer text-slate-400 hover:text-rose-600"
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E4DD] pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                <Paperclip className="h-3.5 w-3.5" />
                Attach
                <input
                  type="file"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    let contentPreview: string | undefined;
                    if (
                      file.type.startsWith("text/") ||
                      /\.(txt|md|csv|json)$/i.test(file.name)
                    ) {
                      contentPreview = (await file.text()).slice(0, 3000);
                    }
                    setAttachments((prev) => [
                      ...prev.slice(0, 4),
                      {
                        id: crypto.randomUUID(),
                        name: file.name,
                        size: file.size,
                        type: file.type || "application/octet-stream",
                        contentPreview,
                      },
                    ]);
                  }}
                />
              </label>

              {/* Tactile "Superpower" switches — human language, no jargon */}
              <button
                type="button"
                onClick={() => setCheckFirst((v) => !v)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  checkFirst
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-[#E6E4DD] bg-[#F9F8F5] text-slate-600 hover:bg-slate-100"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {checkFirst ? "Check with me first" : "Follow my rules"}
              </button>

              <button
                type="button"
                onClick={() => {
                  const pick =
                    RECOGNIZABLE_OUTCOMES[
                      Math.floor(Math.random() * RECOGNIZABLE_OUTCOMES.length)
                    ];
                  handleRemixPlaybook(pick);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#111110]/30 hover:text-[#111110]"
              >
                <Dices className="h-3.5 w-3.5 text-emerald-600" />
                Surprise me
              </button>

              <button
                type="button"
                onClick={() => setIsOngoing((v) => !v)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isOngoing
                    ? "border-[#111110] bg-[#111110] text-white"
                    : "border-[#E6E4DD] bg-[#F9F8F5] text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Repeat className="h-3.5 w-3.5" />
                {isOngoing ? "Ongoing" : "One-off"}
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting || !prompt.trim()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#111110] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-40"
            >
              <span>{submitting ? "Working on it..." : "Describe it to Kora"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>

        {/* Recognizable Outcomes — zero blank-slate friction */}
        {!prompt.trim() && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                Or hand off a common outcome
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {RECOGNIZABLE_OUTCOMES.map((pb) => {
                const isPreviewing = previewPlaybookId === pb.id;
                return (
                  <div
                    key={pb.id}
                    className="group flex flex-col justify-between rounded-2xl border border-[#E6E4DD] bg-white p-4 transition-all hover:border-[#111110]/40 hover:shadow-[0_4px_18px_rgba(17,17,16,0.04)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#111110]">{pb.title}</h3>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                          {pb.cadence}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{pb.summary}</p>
                      {isPreviewing && (
                        <div className="mt-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-[11px] leading-relaxed text-emerald-950">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-700">
                            What you get:
                          </span>
                          <p className="mt-0.5">{pb.previewDeliverable}</p>
                        </div>
                      )}
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#F2F0EA] pt-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewPlaybookId((prev) => (prev === pb.id ? null : pb.id))
                        }
                        className="inline-flex cursor-pointer items-center gap-1 text-xs text-slate-500 hover:text-[#111110]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {isPreviewing ? "Hide preview" : "Preview"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemixPlaybook(pb)}
                        className="cursor-pointer text-xs font-semibold text-[#111110] underline decoration-[#D8D5CC] underline-offset-4 hover:decoration-[#111110]"
                      >
                        Hand this to Kora &rarr;
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
