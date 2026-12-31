"use client";

import { useState } from "react";
import Link from "next/link";
import { BRAND } from "@/config/brand";
import { KoraCharacter } from "@/components/KoraCharacter";
import { PasswordInput } from "@/components/PasswordInput";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [privacyMode, setPrivacyMode] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not update password.");
        return;
      }
      setDone(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F9F8F5] px-4">
      <div className="w-full max-w-md rounded-3xl border border-[#E6E4DD] bg-white p-8 shadow-[0_6px_28px_rgba(17,17,16,0.05)]">
        <Link href="/login" className="font-mono text-xs uppercase tracking-[0.16em] text-slate-500">
          &larr; {BRAND.companyName}
        </Link>

        <div className="mt-4 flex items-center gap-3.5">
          <KoraCharacter
            event={
              privacyMode
                ? "sensitive_field_focused"
                : done
                ? "delivery_accepted"
                : "user_session_started"
            }
            size={58}
          />
          <div>
            <h1 className="font-display text-2xl font-bold text-[#111110]">Choose new password</h1>
            <p className="text-xs text-slate-500">
              {privacyMode
                ? "Eyes covered—your new password stays private."
                : done
                ? "Your password has been updated."
                : "Pick a fresh password for your account."}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {done ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-sm text-emerald-950">
            <p className="font-medium">You&apos;re all set. Your password has been updated.</p>
            <Link
              href="/app"
              className="inline-block rounded-md bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white"
            >
              Continue to Kora
            </Link>
          </div>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
                New password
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
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
                Confirm password
              </label>
              <PasswordInput
                value={confirm}
                onChange={setConfirm}
                onFocusChange={setPrivacyMode}
                minLength={6}
                placeholder="Repeat new password"
                autoComplete="new-password"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer rounded-md bg-[#1B4332] py-2.5 text-sm font-medium text-[#F8F7F4] transition-colors hover:bg-[#143326] disabled:opacity-50"
            >
              {loading ? "Updating..." : "Update password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
