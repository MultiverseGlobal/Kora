"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRAND } from "@/config/brand";
import { EmailInput } from "@/components/EmailInput";
import { KoraCharacter } from "@/components/KoraCharacter";
import { PasswordInput } from "@/components/PasswordInput";
import { SocialAuthButtons } from "@/components/SocialAuthButtons";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [privacyMode, setPrivacyMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submitLogin(targetEmail: string, targetPassword?: string) {
    setError(null);
    setResendStatus(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Sign in failed.");
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get("next");
      const draftParam = params.get("draft");

      if (data.user?.role === "founder" || targetEmail === "founder@pleroma.local") {
        window.location.assign("/founder");
      } else if (nextParam && nextParam.startsWith("/")) {
        window.location.assign(nextParam);
      } else if (draftParam) {
        window.location.assign(`/app?draft=${encodeURIComponent(draftParam)}`);
      } else {
        window.location.assign("/app");
      }
    } finally {
      setLoading(false);
    }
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
            <h1 className="font-display text-2xl font-bold text-[#111110]">Sign in</h1>
            <p className="text-xs text-slate-500">
              {privacyMode
                ? "Eyes covered—your credentials stay private."
                : `Welcome back to ${BRAND.companyName}.`}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 space-y-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <p>{error}</p>
            {/not confirmed/i.test(error) && email && (
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch("/api/auth/resend", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email }),
                  });
                  const d = await res.json();
                  setResendStatus(
                    res.ok ? "Confirmation email resent. Check your inbox." : d.error ?? "Resend failed."
                  );
                }}
                className="cursor-pointer text-xs font-semibold underline underline-offset-2"
              >
                Resend confirmation email
              </button>
            )}
            {resendStatus && <p className="text-xs font-medium text-emerald-800">{resendStatus}</p>}
          </div>
        )}

        <form
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submitLogin(email, password || undefined);
          }}
        >
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
              Email
            </label>
            <EmailInput value={email} onChange={setEmail} />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-[#1B4332] underline underline-offset-4 hover:opacity-80"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              value={password}
              onChange={setPassword}
              onFocusChange={setPrivacyMode}
              autoComplete="current-password"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer rounded-md bg-[#1B4332] py-2.5 text-sm font-medium text-[#F8F7F4] transition-colors hover:bg-[#143326] disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E6E4DD]" />
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">or</span>
          <div className="h-px flex-1 bg-[#E6E4DD]" />
        </div>

        <SocialAuthButtons onError={setError} />

        <p className="mt-6 text-center text-sm text-[#57554E]">
          New to {BRAND.companyName}?{" "}
          <Link href="/signup" className="font-medium text-[#1B4332] underline underline-offset-4">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
