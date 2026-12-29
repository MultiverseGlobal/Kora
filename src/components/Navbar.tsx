"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Command as CommandIcon } from "lucide-react";
import { BRAND } from "@/config/brand";
import { CommandPalette } from "@/components/CommandPalette";
import { UserProfile } from "@/types/domain";

interface NavbarProps {
  user: UserProfile | null;
  mode: "supabase" | "local_demo";
  dark?: boolean;
}

export function Navbar({ user, mode, dark = false }: NavbarProps) {
  const router = useRouter();
  const [cmdOpen, setCmdOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
          dark
            ? "border-white/10 bg-[#0B0F17]/80 text-white"
            : "border-slate-200/80 bg-white/85 text-slate-900"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3.5">
            <Link href="/" className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-semibold shadow-sm ${
                  dark
                    ? "bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950"
                    : "bg-slate-900 text-white"
                }`}
              >
                {BRAND.monogram}
              </span>
              <span>{BRAND.companyName}</span>
            </Link>
            <span
              className={`hidden rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider sm:inline-block ${
                dark
                  ? "border border-white/10 bg-white/5 text-slate-400"
                  : "border border-slate-200 bg-slate-50 text-slate-500"
              }`}
            >
              {mode === "supabase" ? "Live" : "Demo Mode"}
            </span>
          </div>

          <nav
            className={`flex items-center gap-4 text-sm font-medium ${
              dark ? "text-slate-300" : "text-slate-600"
            }`}
          >
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className={`hidden cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors sm:inline-flex ${
                dark
                  ? "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                  : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
              }`}
            >
              <CommandIcon className="h-3 w-3" />
              <span>K</span>
            </button>

            {user ? (
              <>
                <Link href="/app" className={dark ? "hover:text-white" : "hover:text-slate-900"}>
                  Workspace
                </Link>
                <Link
                  href="/app/enquiries"
                  className={dark ? "hover:text-white" : "hover:text-slate-900"}
                >
                  Enquiries
                </Link>
                <Link
                  href="/app/responsibilities"
                  className={dark ? "hover:text-white" : "hover:text-slate-900"}
                >
                  Responsibilities
                </Link>
                {(user.role === "founder" || user.role === "operator") && (
                  <Link
                    href="/founder"
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                      dark
                        ? "border border-white/15 bg-white/10 text-white hover:bg-white/15"
                        : "border border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200"
                    }`}
                  >
                    Founder Console
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className={`cursor-pointer text-xs ${
                    dark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className={dark ? "hover:text-white" : "hover:text-slate-900"}>
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                    dark
                      ? "bg-white text-slate-950 hover:bg-slate-100"
                      : "bg-slate-900 text-white hover:bg-slate-800"
                  }`}
                >
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        isFounder={user?.role === "founder" || user?.role === "operator"}
      />
    </>
  );
}
