"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRAND } from "@/config/brand";
import { KoraCharacter } from "@/components/KoraCharacter";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submitLogin(targetEmail: string, targetPassword?: string) {
    setError(null);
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
      if (data.user?.role === "founder" || targetEmail === "founder@pleroma.local") {
        router.push("/founder");
      } else if (data.user && !data.user.onboardingCompleted) {
        router.push("/onboarding");
      } else {
        router.push("/app");
      }
      router.refresh();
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
          <KoraCharacter state="onboarding" size={58} />
          <div>
            <h1 className="font-display text-2xl font-bold text-[#111110]">Sign in</h1>
            <p className="text-xs text-slate-500">Welcome back to {BRAND.companyName}.</p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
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
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="mt-1.5 w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm text-[#141413] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#57554E]">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Required when Supabase is connected"
              className="mt-1.5 w-full rounded-md border border-[#141413]/20 bg-[#F8F7F4] px-3 py-2 text-sm text-[#141413] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[#1B4332] py-2.5 text-sm font-medium text-[#F8F7F4] transition-colors hover:bg-[#143326] disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-6 border-t border-[#141413]/10 pt-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#57554E]">
            Local Dev Quick Access (Demo Mode Only)
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => submitLogin("customer@pleroma.local")}
              className="rounded-md border border-[#141413]/15 bg-[#F8F7F4] px-3 py-2 text-xs font-medium text-[#141413] transition-colors hover:bg-[#F1EFEA]"
            >
              Customer Session
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => submitLogin("founder@pleroma.local")}
              className="rounded-md border border-[#141413]/15 bg-[#F8F7F4] px-3 py-2 text-xs font-medium text-[#141413] transition-colors hover:bg-[#F1EFEA]"
            >
              Founder Session
            </button>
          </div>
        </div>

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
