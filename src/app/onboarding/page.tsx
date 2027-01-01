"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, Building2, Check, User } from "lucide-react";
import { BRAND } from "@/config/brand";
import { KoraCharacter } from "@/components/KoraCharacter";
import { AuthorityLevel } from "@/types/domain";

const STARTER_SERVICES = [
  {
    label: "Qualify inbound leads & sync to CRM/Sheet",
    prompt: "Qualify incoming customer enquiries, log serious leads, and run approved follow-ups.",
  },
  {
    label: "Automate client onboarding across tools",
    prompt: "Automate new client onboarding across my docs, Slack, and email.",
  },
  {
    label: "Audit competitors & extract positioning gaps",
    prompt: "Compare live competitor websites on pricing and positioning with verified links.",
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [accountType, setAccountType] = useState<"personal" | "business">("business");
  const [orgName, setOrgName] = useState("");
  const [orgIndustry, setOrgIndustry] = useState("");
  const [authorityLevel, setAuthorityLevel] =
    useState<AuthorityLevel>("ask_before_acting");
  const [firstOutcome, setFirstOutcome] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function finishOnboarding() {
    setError(null);
    setSaving(true);
    try {
      const accRes = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountType,
          companyName: accountType === "business" ? orgName || undefined : undefined,
          defaultAuthorityLevel: authorityLevel,
          onboardingCompleted: true,
          newOrganization:
            accountType === "business" && orgName.trim()
              ? {
                  name: orgName.trim(),
                  industry: orgIndustry.trim() || undefined,
                }
              : undefined,
        }),
      });

      if (accRes.status === 401) {
        router.push("/login");
        return;
      }
      if (!accRes.ok) {
        const errData = await accRes.json().catch(() => ({}));
        setError(errData.error ?? "Could not save onboarding details. Please try again.");
        return;
      }

      if (firstOutcome.trim()) {
        const reqRes = await fetch("/api/requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: firstOutcome.trim() }),
        });
        if (reqRes.ok) {
          const reqData = await reqRes.json();
          if (reqData.request?.id) {
            window.location.assign(`/app/requests/${reqData.request.id}`);
            return;
          }
        }
      }

      window.location.assign("/app");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F9F8F5] px-4 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#E6E4DD] bg-white shadow-[0_12px_40px_rgba(17,17,16,0.06)] md:grid-cols-12">
        {/* Flush Companion Panel (no nested card-in-card) */}
        <div className="flex flex-col justify-between border-b border-[#E6E4DD] bg-[#F4F2EC] p-8 md:col-span-5 md:border-b-0 md:border-r">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              {BRAND.companyName} &middot; {step} / 3
            </span>
            <div className="mt-8 flex justify-center">
              <KoraCharacter
                state={step === 3 ? "completed" : step === 2 ? "clarifying" : "onboarding"}
                size={116}
              />
            </div>
            <AnimatePresence mode="wait">
              <motion.p
                key={step}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="mt-6 text-sm leading-relaxed text-slate-700"
              >
                {step === 1 &&
                  `I'm ${BRAND.mascot.name}. Tell me whether I'm helping you personally or running work for a business—then we'll kick off your first service.`}
                {step === 2 &&
                  "Give me your business name so proposals, replies, and operating memory match how you actually work."}
                {step === 3 &&
                  "Set how closely you want me to check in, then hand me one real thing sitting on your plate."}
              </motion.p>
            </AnimatePresence>
          </div>

          <p className="mt-8 font-mono text-[11px] text-slate-500">
            In control—without managing the work.
          </p>
        </div>

        {/* Clean Right Canvas */}
        <div className="flex flex-col justify-center p-8 sm:p-10 md:col-span-7">
          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {error}
            </div>
          )}
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                className="space-y-6"
              >
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#111110]">
                    How are we working together?
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    You can switch or add organizations anytime.
                  </p>
                </div>

                <div className="grid gap-3">
                  <button
                    type="button"
                    onClick={() => setAccountType("business")}
                    className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                      accountType === "business"
                        ? "border-[#111110] bg-[#F9F8F5] ring-1 ring-[#111110]"
                        : "border-[#E6E4DD] bg-white hover:border-slate-300"
                    }`}
                  >
                    <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <p className="text-sm font-semibold text-[#111110]">For a Business</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Enquiries, operations, reporting, and recurring responsibilities.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAccountType("personal")}
                    className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                      accountType === "personal"
                        ? "border-[#111110] bg-[#F9F8F5] ring-1 ring-[#111110]"
                        : "border-[#E6E4DD] bg-white hover:border-slate-300"
                    }`}
                  >
                    <User className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <p className="text-sm font-semibold text-[#111110]">Personal</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Research, planning, admin, and personal projects.
                      </p>
                    </div>
                  </button>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setStep(accountType === "business" ? 2 : 3)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#111110] px-6 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Continue <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                className="space-y-5"
              >
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#111110]">
                    About your business
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Used when {BRAND.mascot.name} drafts proposals and customer replies.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Business / Organization Name
                  </label>
                  <input
                    type="text"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g., Acme Bistro"
                    className="mt-1.5 w-full rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] px-3.5 py-2.5 text-sm focus:border-[#111110] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Industry <span className="text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={orgIndustry}
                    onChange={(e) => setOrgIndustry(e.target.value)}
                    placeholder="e.g., Hospitality, Legal, Contracting"
                    className="mt-1.5 w-full rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] px-3.5 py-2.5 text-sm focus:border-[#111110] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="cursor-pointer text-xs font-medium text-slate-500 hover:text-[#111110]"
                  >
                    &larr; Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#111110] px-6 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Continue <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                className="space-y-6"
              >
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#111110]">
                    Start your first service
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Hand off one real task or responsibility to begin.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setAuthorityLevel("ask_before_acting")}
                    className={`cursor-pointer rounded-xl border p-3 text-left transition-all ${
                      authorityLevel === "ask_before_acting"
                        ? "border-[#111110] bg-[#F9F8F5] ring-1 ring-[#111110]"
                        : "border-[#E6E4DD] bg-white hover:border-slate-300"
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#111110]">Check with me first</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Approve before external actions
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthorityLevel("work_within_rules")}
                    className={`cursor-pointer rounded-xl border p-3 text-left transition-all ${
                      authorityLevel === "work_within_rules"
                        ? "border-[#111110] bg-[#F9F8F5] ring-1 ring-[#111110]"
                        : "border-[#E6E4DD] bg-white hover:border-slate-300"
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#111110]">Follow my rules</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Act within agreed boundaries
                    </p>
                  </button>
                </div>

                <div>
                  <textarea
                    rows={3}
                    value={firstOutcome}
                    onChange={(e) => setFirstOutcome(e.target.value)}
                    placeholder="What do you want handled right now?"
                    className="w-full rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-3.5 text-sm focus:border-[#111110] focus:bg-white focus:outline-none"
                  />
                  <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500">
                    {STARTER_SERVICES.map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => setFirstOutcome(s.prompt)}
                        className="cursor-pointer underline decoration-slate-300 underline-offset-4 hover:text-[#111110] hover:decoration-[#111110]"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(accountType === "business" ? 2 : 1)}
                    className="cursor-pointer text-xs font-medium text-slate-500 hover:text-[#111110]"
                  >
                    &larr; Back
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={finishOnboarding}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#111110] px-6 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <Check className="h-4 w-4 text-emerald-400" />
                    {saving
                      ? "Starting..."
                      : firstOutcome.trim()
                      ? "Start First Service"
                      : "Enter Workspace"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
