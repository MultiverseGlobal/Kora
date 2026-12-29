"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Command as CommandIcon } from "lucide-react";
import { BRAND } from "@/config/brand";
import { CommandPalette } from "@/components/CommandPalette";
import { KoraCharacter } from "@/components/KoraCharacter";
import { UserProfile } from "@/types/domain";

interface NavbarProps {
  user: UserProfile | null;
  mode?: "supabase" | "local_demo";
  dark?: boolean;
}

export function Navbar({ user, dark = false }: NavbarProps) {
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
            : "border-[#E6E4DD] bg-[#F9F8F5]/90 text-[#111110]"
        }`}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3 sm:px-8">
          <Link href="/" className="flex items-center gap-2 text-base font-semibold tracking-tight">
            <KoraCharacter state="discovery" size={30} trackCursor={false} />
            <span>{BRAND.companyName}</span>
          </Link>

          <nav
            className={`flex items-center gap-4 text-sm font-medium ${
              dark ? "text-slate-300" : "text-slate-600"
            }`}
          >
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              title="Command Palette (Ctrl+K)"
              className={`hidden cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] transition-colors sm:inline-flex ${
                dark
                  ? "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                  : "border-[#E6E4DD] bg-white text-slate-500 hover:text-[#111110]"
              }`}
            >
              <CommandIcon className="h-3 w-3" />
              <span>K</span>
            </button>

            {user ? (
              <>
                <Link href="/app" className={dark ? "hover:text-white" : "hover:text-[#111110]"}>
                  Workspace
                </Link>
                <Link
                  href="/app/enquiries"
                  className={dark ? "hover:text-white" : "hover:text-[#111110]"}
                >
                  Enquiries
                </Link>
                <Link
                  href="/app/responsibilities"
                  className={dark ? "hover:text-white" : "hover:text-[#111110]"}
                >
                  Responsibilities
                </Link>
                {(user.role === "founder" || user.role === "operator") && (
                  <Link
                    href="/founder"
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${
                      dark
                        ? "border-white/15 bg-white/10 text-white hover:bg-white/15"
                        : "border-[#E6E4DD] bg-white text-[#111110] hover:bg-slate-50"
                    }`}
                  >
                    Founder
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className={`cursor-pointer text-xs ${
                    dark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-[#111110]"
                  }`}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className={dark ? "hover:text-white" : "hover:text-[#111110]"}>
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                    dark
                      ? "bg-white text-slate-950 hover:bg-slate-100"
                      : "bg-[#111110] text-white hover:bg-slate-800"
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
