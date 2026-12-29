"use client";

import { use, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { BRAND } from "@/config/brand";
import { KoraCharacter } from "@/components/KoraCharacter";

export default function PublicEnquiryPage({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const { customerId } = use(params);
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: customerId,
          senderName,
          senderEmail,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not send enquiry.");
        return;
      }
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F9F8F5] px-4 py-12">
      <div className="w-full max-w-lg rounded-3xl border border-[#E6E4DD] bg-white p-8 shadow-[0_6px_28px_rgba(17,17,16,0.05)]">
        <div className="flex items-center gap-3.5">
          <KoraCharacter state={submitted ? "completed" : "intake"} size={58} />
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-700">
              Powered by {BRAND.companyName}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#111110]">
              Send an Enquiry
            </h1>
          </div>
        </div>

        {submitted ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Enquiry received
            </div>
            <p className="mt-1.5 text-xs text-emerald-800">
              Thank you—your message has been triaged and queued for review. You&apos;ll hear back
              shortly.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {error}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700">Your Name</label>
              <input
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Email</label>
              <input
                required
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">How can we help?</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] p-3.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full cursor-pointer rounded-full bg-[#111110] py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? "Sending..." : "Submit Enquiry"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
