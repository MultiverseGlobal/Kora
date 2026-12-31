"use client";

import { useState } from "react";
import Link from "next/link";
import { BRAND } from "@/config/brand";
import { EmailInput } from "@/components/EmailInput";
import { KoraCharacter } from "@/components/KoraCharacter";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not send reset link.");
        return;
      }
      setDetail(data.detail ?? "Check your inbox for a password reset link.");
      setSent(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F9F8F5] px-4">
      <div className="w-full max-w-md rounded-3xl border border-[#E6E4DD] bg-white p-8 shadow-[0_6px_28px_rgba(17,17,16,0.05)]">
        <Link href="/login" className="font-mono text-xs uppercase tracking-[0.16em] text-slate-500">
          &larr; Back to Sign in
        </Link>

        <div className="mt-4 flex items-center gap-3.5">
          <KoraCharacter state={sent ? "completed" : "clarifying"} size={58} />
          <div>
            <h1 className="font-display text-2xl font-bold text-[#111110]">Reset password</h1>
            <p className="text-xs text-slate-500">
              {sent
                ? "Reset link sent."
                : `We'll send a secure link to get you back into ${BRAND.companyName}.`}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {sent ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-sm text-emerald-950">
            <p className="font-medium">{detail}</p>
            <Link
              href="/login"
              className="inline-block rounded-md bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white"
            >
              Return to Sign in
            </Link>
          </div>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
                Email
              </label>
              <EmailInput value={email} onChange={setEmail} />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer rounded-md bg-[#1B4332] py-2.5 text-sm font-medium text-[#F8F7F4] transition-colors hover:bg-[#143326] disabled:opacity-50"
            >
              {loading ? "Sending link..." : "Send reset link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
