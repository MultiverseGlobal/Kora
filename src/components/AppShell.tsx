"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  CheckSquare,
  Command as CommandIcon,
  FolderClock,
  Home,
  Link2,
  LogOut,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { CommandPalette } from "@/components/CommandPalette";
import { KoraCharacter } from "@/components/KoraCharacter";
import { UserProfile } from "@/types/domain";

interface AppShellProps {
  user: UserProfile | null;
  children: React.ReactNode;
}

const PRIMARY_NAV = [
  { href: "/app", label: "Home", icon: Home, exact: true },
  { href: "/app/enquiries", label: "Enquiries", icon: Mail },
  { href: "/app/decisions", label: "Decisions", icon: CheckSquare },
  { href: "/app/responsibilities", label: "Responsibilities", icon: FolderClock },
];

const SECONDARY_NAV = [
  { href: "/app/activity", label: "Activity", icon: Activity },
  { href: "/app/connections", label: "Connections", icon: Link2 },
  { href: "/app/settings", label: "Account", icon: Settings },
];

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [hovered, setHovered] = useState(false);

  const expanded = pinnedOpen || hovered;
  const isStaff = user?.role === "founder" || user?.role === "operator";

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  function isActive(href: string, exact = false) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="flex min-h-screen bg-[#F9F8F5] text-[#111110]">
      {/* Auto-Collapsible Desktop Sidebar (collapses to 68px rail, expands on hover or pin) */}
      <aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`hidden shrink-0 flex-col justify-between border-r border-[#E6E4DD] bg-[#F4F2EC]/80 py-5 transition-all duration-200 ease-out md:flex ${
          expanded ? "w-60 px-3.5" : "w-[68px] px-2.5"
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1.5">
            <Link
              href="/"
              className="flex items-center gap-2.5 overflow-hidden text-base font-semibold tracking-tight text-[#111110]"
            >
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#111110] font-mono text-xs text-white">
                {BRAND.monogram}
              </span>
              {expanded && <span className="truncate">{BRAND.companyName}</span>}
            </Link>

            {expanded && (
              <button
                type="button"
                onClick={() => setPinnedOpen((v) => !v)}
                title={pinnedOpen ? "Auto-collapse sidebar" : "Pin sidebar open"}
                className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-white/70 hover:text-[#111110]"
              >
                {pinnedOpen ? (
                  <PanelLeftClose className="h-4 w-4" />
                ) : (
                  <PanelLeftOpen className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          <nav className="space-y-1">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={expanded ? undefined : item.label}
                  className={`flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors ${
                    expanded ? "" : "justify-center"
                  } ${
                    active
                      ? "bg-white text-[#111110] shadow-[0_1px_2px_rgba(17,17,16,0.06)]"
                      : "text-slate-600 hover:bg-white/60 hover:text-[#111110]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-emerald-600" : "text-slate-400"
                    }`}
                  />
                  {expanded && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-[#E6E4DD] pt-4">
            {expanded && (
              <p className="mb-2 px-2.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Controls
              </p>
            )}
            <nav className="space-y-1">
              {SECONDARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={expanded ? undefined : item.label}
                    className={`flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors ${
                      expanded ? "" : "justify-center"
                    } ${
                      active
                        ? "bg-white text-[#111110] shadow-[0_1px_2px_rgba(17,17,16,0.06)]"
                        : "text-slate-600 hover:bg-white/60 hover:text-[#111110]"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-emerald-600" : "text-slate-400"
                      }`}
                    />
                    {expanded && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}

              {isStaff && (
                <Link
                  href="/founder"
                  title={expanded ? undefined : "Founder Console"}
                  className={`flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-white/60 hover:text-[#111110] ${
                    expanded ? "" : "justify-center"
                  }`}
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  {expanded && <span className="truncate">Founder Console</span>}
                </Link>
              )}
            </nav>
          </div>
        </div>

        <div className="space-y-2 border-t border-[#E6E4DD] pt-4">
          <div
            className={`flex items-center gap-2.5 rounded-2xl border border-[#E6E4DD] bg-white p-1.5 ${
              expanded ? "" : "justify-center"
            }`}
          >
            <KoraCharacter
              state="discovery"
              size={34}
              trackCursor={true}
              onPoke={() => setCmdOpen(true)}
            />
            {expanded && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#111110]">{BRAND.mascot.name}</p>
                <button
                  type="button"
                  onClick={() => setCmdOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-emerald-700 hover:underline"
                >
                  <span>Jump</span>
                  <CommandIcon className="h-2.5 w-2.5" />
                  <span>K</span>
                </button>
              </div>
            )}
          </div>

          {expanded && user && (
            <div className="px-2 pt-1">
              <p className="truncate text-xs font-medium text-[#111110]">{user.fullName}</p>
              <p className="truncate font-mono text-[10px] text-slate-400">{user.email}</p>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title={expanded ? undefined : "Sign out"}
            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-white/60 hover:text-[#111110] ${
              expanded ? "" : "justify-center"
            }`}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {expanded && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-[#E6E4DD] bg-white/90 px-4 py-3 backdrop-blur-md md:hidden">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#111110] font-mono text-[11px] text-white">
              {BRAND.monogram}
            </span>
            {BRAND.companyName}
          </Link>
          <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
            <Link href="/app">Home</Link>
            <Link href="/app/enquiries">Enquiries</Link>
            <Link href="/app/decisions">Decisions</Link>
            <button onClick={() => setCmdOpen(true)} className="font-mono text-[11px]">
              ⌘K
            </button>
          </div>
        </header>

        <div className="flex-1">{children}</div>
      </div>

      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} isFounder={isStaff} />
    </div>
  );
}
