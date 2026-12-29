"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRAND } from "@/config/brand";
import { EmailInput } from "@/components/EmailInput";
import { KoraCharacter } from "@/components/KoraCharacter";
import { PasswordInput } from "@/components/PasswordInput";
import { SocialAuthButtons } from "@/components/SocialAuthButtons";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [privacyMode, setPrivacyMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationNeeded, setConfirmationNeeded] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setConfirmationNeeded(false);
    setResendMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          companyName: companyName || undefined,
          email,
          password: password || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Signup failed.");
        return;
      }
      if (data.requiresEmailConfirmation) {
        setConfirmationNeeded(true);
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const draft = params.get("draft");
      window.location.assign(draft ? `/app?draft=${encodeURIComponent(draft)}` : "/app");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setResendMessage(null);
    const res = await fetch("/api/auth/resend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setResendMessage(res.ok ? "Confirmation email sent. Check your inbox." : data.error ?? "Could not resend.");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F9F8F5] px-4">
      <div className="w-full max-w-md rounded-3xl border border-[#E6E4DD] bg-white p-8 shadow-[0_6px_28px_rgba(17,17,16,0.05)]">
        <Link href="/" className="font-mono text-xs uppercase tracking-[0.16em] text-slate-500">
          &larr; {BRAND.companyName}
        </Link>
        <div className="mt-4 flex items-center gap-3.5">
          <KoraCharacter
            event={privacyMode ? "sensitive_field_focused" : "user_session_started"}
            size={58}
          />
          <div>
            <h1 className="font-display text-2xl font-bold text-[#111110]">Create account</h1>
            <p className="text-xs text-slate-500">
              {privacyMode
                ? "Eyes covered—your password stays private."
                : "Takes 15 seconds to get started."}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {confirmationNeeded ? (
          <div className="mt-6 space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 text-sm text-emerald-950">
            <p className="font-semibold">Confirm your email to continue</p>
            <p className="text-xs leading-relaxed text-emerald-900">
              We sent a confirmation link to <strong>{email}</strong>. Open it, then sign in to
              complete onboarding.
            </p>
            {resendMessage && <p className="text-xs font-medium">{resendMessage}</p>}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleResend}
                className="cursor-pointer rounded-md border border-emerald-700/30 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-50"
              >
                Resend confirmation
              </button>
              <Link
                href="/login"
                className="rounded-md bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Go to Sign in
              </Link>
            </div>
          </div>
        ) : (
        <>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
              Full name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
              Company <span className="lowercase text-[#57554E]/60">(optional)</span>
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
              Email
            </label>
            <EmailInput value={email} onChange={setEmail} />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
              Password
            </label>
            <PasswordInput
              value={password}
              onChange={setPassword}
              onFocusChange={setPrivacyMode}
              minLength={6}
              placeholder="At least 6 characters"
              autoComplete="new-password"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[#1B4332] py-2.5 text-sm font-medium text-[#F8F7F4] transition-colors hover:bg-[#143326] disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E6E4DD]" />
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">or</span>
          <div className="h-px flex-1 bg-[#E6E4DD]" />
        </div>

        <SocialAuthButtons onError={setError} />
        </>
        )}

        <p className="mt-6 text-center text-sm text-[#57554E]">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-[#1B4332] underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
