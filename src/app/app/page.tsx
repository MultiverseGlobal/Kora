"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock, Paperclip } from "lucide-react";
import { BRAND } from "@/config/brand";
import { KoraCharacter } from "@/components/KoraCharacter";
import { LeadEnquiry, OngoingResponsibility, RequestAttachment, ServiceRequest } from "@/types/domain";

export default function CustomerWorkspacePage() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [attachments, setAttachments] = useState<RequestAttachment[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [enquiries, setEnquiries] = useState<LeadEnquiry[]>([]);
  const [responsibilities, setResponsibilities] = useState<OngoingResponsibility[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    const [reqRes, enqRes, respRes] = await Promise.all([
      fetch("/api/requests"),
      fetch("/api/enquiries"),
      fetch("/api/responsibilities"),
    ]);
    if (reqRes.status === 401) {
      router.push("/login");
      return;
    }
    const [reqData, enqData, respData] = await Promise.all([
      reqRes.json(),
      enqRes.ok ? enqRes.json() : { enquiries: [] },
      respRes.ok ? respRes.json() : { responsibilities: [] },
    ]);
    setRequests(reqData.requests ?? []);
    setEnquiries(enqData.enquiries ?? []);
    setResponsibilities(respData.responsibilities ?? []);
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

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, attachments }),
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

  const needsYou = requests.filter((r) => ["clarifying", "proposed"].includes(r.status));
  const pendingEnquiries = enquiries.filter((e) => e.status === "pending_approval");
  const inProgress = requests.filter((r) =>
    ["intake", "approved", "executing", "verifying", "escalated"].includes(r.status)
  );
  const activeOngoing = responsibilities.filter((r) => r.status === "active");
  const handled = requests.filter((r) => r.status === "completed");

  return (
    <main className="mx-auto max-w-2xl space-y-12 px-5 py-12 sm:px-8 sm:py-16">
      {/* Conversational Partner Header — NOT a dashboard */}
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
                : "intake"
            }
            size={72}
          />
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#111110]">
              {needsYou.length + pendingEnquiries.length > 0
                ? "A couple of things need your word."
                : "What should we handle next?"}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {submitting
                ? "Scoping your request and checking what's needed..."
                : `Tell ${BRAND.mascot.name} what you want off your plate—one-off or ongoing.`}
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form
          onSubmit={handleCreate}
          className="rounded-3xl border border-[#D8D5CC] bg-white p-4 shadow-[0_6px_28px_rgba(17,17,16,0.05)] focus-within:border-[#111110]"
        >
          <textarea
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

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6E4DD] pt-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
              <Paperclip className="h-3.5 w-3.5" />
              Attach file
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
            <button
              type="submit"
              disabled={submitting || !prompt.trim()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#111110] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-40"
            >
              <span>{submitting ? "Scoping..." : "Hand to Kora"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </section>

      {/* Calm Stream — grouped by human ownership, not dashboard tabs */}
      {!loading && (
        <div className="space-y-8">
          {(needsYou.length > 0 || pendingEnquiries.length > 0) && (
            <section className="space-y-3">
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-amber-800">
                Needs your word
              </h2>
              <div className="divide-y divide-[#E6E4DD] overflow-hidden rounded-2xl border border-amber-200 bg-white">
                {needsYou.map((req) => (
                  <Link
                    key={req.id}
                    href={`/app/requests/${req.id}`}
                    className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-amber-50/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#111110]">{req.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {req.status === "proposed"
                          ? "Proposal ready for your approval"
                          : "Kora has a quick question"}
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
                    className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-amber-50/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#111110]">
                        Enquiry from {enq.senderName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Draft reply waiting for your approval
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
            <section className="space-y-3">
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                In {BRAND.mascot.name}&apos;s hands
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
                    <span className="font-mono text-[11px] uppercase text-slate-500">
                      {req.status}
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
                    <span className="font-mono text-[11px] text-slate-500">{resp.schedule}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {handled.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Handled
              </h2>
              <div className="divide-y divide-[#E6E4DD] overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white/80">
                {handled.slice(0, 5).map((req) => (
                  <Link
                    key={req.id}
                    href={`/app/requests/${req.id}`}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-white"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="truncate text-sm text-slate-700">{req.title}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">
                      {req.acceptanceStatus === "accepted" ? "Accepted" : "Delivered"}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
