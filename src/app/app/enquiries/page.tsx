"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink, Mail, X } from "lucide-react";
import { BRAND } from "@/config/brand";
import { KoraLoading } from "@/components/KoraLoading";
import { MascotGuide } from "@/components/MascotGuide";
import { LeadEnquiry } from "@/types/domain";

const PRIORITY_STYLE: Record<string, string> = {
  high: "border-emerald-200 bg-emerald-50 text-emerald-800",
  medium: "border-amber-200 bg-amber-50 text-amber-800",
  low: "border-slate-200 bg-slate-100 text-slate-600",
};

export default function EnquiriesWorkspacePage() {
  const router = useRouter();
  const [enquiries, setEnquiries] = useState<LeadEnquiry[]>([]);
  const [userId, setUserId] = useState<string>("");
  const [draftEdits, setDraftEdits] = useState<Record<string, string>>({});
  const [copiedLink, setCopiedLink] = useState(false);
  const [loading, setLoading] = useState(true);

  // Quick local test form
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    const res = await fetch("/api/enquiries");
    if (res.status === 401) {
      router.push("/login");
      return;
    }
    const data = await res.json();
    setEnquiries(data.enquiries ?? []);
    setUserId(data.userId ?? "");
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleTestEnquiry(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderName, senderEmail, message }),
      });
      if (res.ok) {
        setSenderName("");
        setSenderEmail("");
        setMessage("");
        await load();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDecision(id: string, status: "approved" | "declined") {
    await fetch("/api/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        status,
        draftReply: draftEdits[id],
      }),
    });
    await load();
  }

  async function markFollowedUp(id: string) {
    await fetch("/api/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        followUpStatus: "completed",
      }),
    });
    await load();
  }

  const publicFormPath = userId ? `/e/${userId}` : "";

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
        <KoraLoading lines={["Checking your enquiry queue..."]} />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-5 py-8 sm:px-8">
        <MascotGuide
          state="proposed"
          customLine="Incoming enquiries land here. I qualify each lead and draft a reply—nothing is sent or finalized without your approval."
          compact
        />

        {/* Hosted Intake Link */}
        {publicFormPath && (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6E4DD] bg-white p-5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-700">
                Live Hosted Intake Form
              </p>
              <p className="mt-1 text-sm font-medium text-[#111110]">
                Share this link with your customers so new enquiries flow straight into {BRAND.companyName}:
              </p>
              <p className="mt-1 font-mono text-xs text-slate-500">{publicFormPath}</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}${publicFormPath}`);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 1800);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E4DD] px-3.5 py-1.5 text-xs font-medium hover:bg-[#F9F8F5]"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedLink ? "Copied!" : "Copy Link"}
              </button>
              <Link
                href={publicFormPath}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111110] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Open Form <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        )}

        {/* Test Inbound Enquiry */}
        <section className="rounded-3xl border border-[#E6E4DD] bg-white p-6">
          <h1 className="font-display text-xl font-bold text-[#111110]">
            Test Inbound Enquiry Triage
          </h1>
          <form onSubmit={handleTestEnquiry} className="mt-4 grid gap-3 sm:grid-cols-2">
            <input
              required
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Lead name (e.g., Jordan Lee)"
              className="rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] px-3.5 py-2 text-sm"
            />
            <input
              required
              type="email"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              placeholder="Lead email"
              className="rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] px-3.5 py-2 text-sm"
            />
            <textarea
              required
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Enquiry message (e.g., Need a catering quote for 80 guests next Friday...)"
              className="rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] p-3 text-sm sm:col-span-2"
            />
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#111110] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Mail className="h-3.5 w-3.5" />
                {submitting ? "Triaging..." : "Simulate Incoming Enquiry"}
              </button>
            </div>
          </form>
        </section>

        {/* Triage Queue */}
        <section className="space-y-4">
          <h2 className="font-mono text-xs uppercase tracking-wider text-slate-500">
            Enquiry Queue ({enquiries.length})
          </h2>

          {loading ? (
            <p className="text-sm text-slate-500">Loading enquiries...</p>
          ) : enquiries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E6E4DD] bg-white p-8 text-center text-sm text-slate-500">
              No enquiries yet. Submit a test enquiry above or share your hosted intake link.
            </div>
          ) : (
            enquiries.map((item) => (
              <div key={item.id} className="rounded-3xl border border-[#E6E4DD] bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#111110]">
                      {item.senderName}{" "}
                      <span className="font-normal text-slate-500">&lt;{item.senderEmail}&gt;</span>
                    </p>
                    <p className="mt-1 text-sm text-slate-700">&ldquo;{item.message}&rdquo;</p>
                  </div>
                  <div className="flex gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase ${
                        PRIORITY_STYLE[item.priority]
                      }`}
                    >
                      {item.priority} priority
                    </span>
                    <span className="rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-2.5 py-0.5 font-mono text-[10px] uppercase text-slate-700">
                      {item.status.replace("_", " ")}
                    </span>
                    {item.deliveryStatus && item.status === "approved" && (
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase ${
                          item.deliveryStatus === "sent"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : item.deliveryStatus === "failed"
                            ? "border-rose-200 bg-rose-50 text-rose-800"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                        }`}
                      >
                        {item.deliveryStatus === "sent"
                          ? "Email Sent"
                          : item.deliveryStatus === "failed"
                          ? "Email Failed"
                          : "Saved (No Email Key)"}
                      </span>
                    )}
                  </div>
                </div>

                {item.deliveryDetail && (
                  <p className="mt-2 font-mono text-[11px] text-slate-500">
                    {item.deliveryDetail}
                  </p>
                )}

                {item.status === "approved" && item.followUpStatus && item.followUpStatus !== "none" && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] px-3.5 py-2 text-xs">
                    <span className="font-mono text-[11px] text-slate-600">
                      48h Follow-up:{" "}
                      <strong className="uppercase text-[#111110]">
                        {item.followUpStatus}
                      </strong>
                      {item.followUpAt && item.followUpStatus === "scheduled" && (
                        <> &middot; due {new Date(item.followUpAt).toLocaleString()}</>
                      )}
                    </span>
                    {item.followUpStatus !== "completed" && (
                      <button
                        type="button"
                        onClick={() => markFollowedUp(item.id)}
                        className="cursor-pointer rounded-full border border-[#E6E4DD] bg-white px-3 py-1 text-[11px] font-medium text-[#111110] hover:bg-slate-50"
                      >
                        Mark Followed Up
                      </button>
                    )}
                  </div>
                )}

                <p className="mt-3 rounded-xl bg-[#F9F8F5] px-3.5 py-2 text-xs text-slate-600">
                  <strong>Qualification:</strong> {item.qualificationReason}
                </p>

                <div className="mt-4">
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    {BRAND.mascot.name}&apos;s Draft Reply
                  </label>
                  <textarea
                    rows={4}
                    value={draftEdits[item.id] ?? item.draftReply}
                    onChange={(e) =>
                      setDraftEdits((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    disabled={item.status !== "pending_approval"}
                    className="mt-1.5 w-full rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-3 text-sm text-[#111110] disabled:opacity-75"
                  />
                </div>

                {item.status === "pending_approval" && (
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDecision(item.id, "approved")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve Reply
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(item.id, "declined")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E4DD] px-4 py-2 text-xs font-medium text-slate-600 hover:bg-[#F9F8F5]"
                    >
                      <X className="h-3.5 w-3.5" />
                      Decline
                    </button>
                    <span className="text-[11px] text-slate-400">
                      (Outbound email connector ready for next milestone)
                    </span>
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      </main>
  );
}
