"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  ArrowRight,
  Compass,
  FolderClock,
  Inbox,
  PlusCircle,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { BRAND } from "@/config/brand";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isFounder?: boolean;
}

export function CommandPalette({
  open,
  onOpenChange,
  isFounder = false,
}: CommandPaletteProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  function go(path: string) {
    onOpenChange(false);
    setSearch("");
    router.push(path);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0">
        <DialogTitle className="sr-only">{BRAND.companyName} Command Palette</DialogTitle>
        <Command className="w-full bg-white text-slate-900">
          <div className="flex items-center border-b border-slate-200 px-3.5">
            <Compass className="mr-2.5 h-4 w-4 shrink-0 text-slate-400" />
            <Command.Input
              value={search}
              onValueChange={setSearch}
              placeholder={`Jump anywhere or ask ${BRAND.companyName}...`}
              className="h-12 w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-72 overflow-y-auto p-2">
            <Command.Empty className="py-6 text-center text-xs text-slate-500">
              No matching commands.
            </Command.Empty>

            <Command.Group
              heading="Actions"
              className="px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400"
            >
              <Command.Item
                onSelect={() =>
                  go(
                    search.trim()
                      ? `/app?draft=${encodeURIComponent(search.trim())}`
                      : "/app"
                  )
                }
                className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm text-slate-700 aria-selected:bg-slate-100 aria-selected:text-slate-950"
              >
                <span className="flex items-center gap-2.5">
                  <PlusCircle className="h-4 w-4 text-teal-600" />
                  {search.trim() ? `Start request: "${search.trim()}"` : "New outcome request"}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading="Navigate"
              className="mt-1 px-2 py-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400"
            >
              <Command.Item
                onSelect={() => go("/")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 aria-selected:bg-slate-100 aria-selected:text-slate-950"
              >
                <Compass className="h-4 w-4 text-slate-500" />
                Homepage
              </Command.Item>
              <Command.Item
                onSelect={() => go("/app")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 aria-selected:bg-slate-100 aria-selected:text-slate-950"
              >
                <Inbox className="h-4 w-4 text-slate-500" />
                Customer Workspace
              </Command.Item>
              <Command.Item
                onSelect={() => go("/app/enquiries")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 aria-selected:bg-slate-100 aria-selected:text-slate-950"
              >
                <Inbox className="h-4 w-4 text-emerald-600" />
                Lead &amp; Enquiry Management
              </Command.Item>
              <Command.Item
                onSelect={() => go("/app/decisions")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 aria-selected:bg-slate-100 aria-selected:text-slate-950"
              >
                <ShieldCheck className="h-4 w-4 text-slate-500" />
                Decisions &amp; Approvals
              </Command.Item>
              <Command.Item
                onSelect={() => go("/app/responsibilities")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 aria-selected:bg-slate-100 aria-selected:text-slate-950"
              >
                <FolderClock className="h-4 w-4 text-slate-500" />
                Ongoing Responsibilities
              </Command.Item>
              <Command.Item
                onSelect={() => go("/app/activity")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 aria-selected:bg-slate-100 aria-selected:text-slate-950"
              >
                <Compass className="h-4 w-4 text-slate-500" />
                Activity History
              </Command.Item>
              <Command.Item
                onSelect={() => go("/app/connections")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 aria-selected:bg-slate-100 aria-selected:text-slate-950"
              >
                <Settings className="h-4 w-4 text-slate-500" />
                Connections &amp; Permissions
              </Command.Item>
              <Command.Item
                onSelect={() => go("/app/settings")}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 aria-selected:bg-slate-100 aria-selected:text-slate-950"
              >
                <Settings className="h-4 w-4 text-slate-500" />
                Account &amp; Organizations
              </Command.Item>
              {isFounder && (
                <Command.Item
                  onSelect={() => go("/founder")}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 aria-selected:bg-slate-100 aria-selected:text-slate-950"
                >
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  Founder Console
                </Command.Item>
              )}
            </Command.Group>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
