"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, Building2, Check, Shield, Sparkles, User } from "lucide-react";
import { BRAND } from "@/config/brand";
import { KoraCharacter } from "@/components/KoraCharacter";
import { AuthorityLevel } from "@/types/domain";

const STARTER_SERVICES = [
  "Handle incoming customer enquiries and draft timely replies",
  "Create an operational action brief for my weekly team reporting",
  "Organize a personal project checklist and research plan",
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

  async function finishOnboarding() {
    setSaving(true);
    try {
      await fetch("/api/account", {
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

      if (firstOutcome.trim()) {
        const reqRes = await fetch("/api/requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: firstOutcome.trim() }),
        });
        if (reqRes.ok) {
          const reqData = await reqRes.json();
          if (reqData.request?.id) {
            router.push(`/app/requests/${reqData.request.id}`);
            router.refresh();
            return;
          }
        }
      }

      router.push("/app");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F9F8F5] px-4 py-12">
      <div className="grid w-full max-w-4xl gap-8 rounded-3xl border border-[#E6E4DD] bg-white p-7 shadow-[0_10px_36px_rgba(17,17,16,0.05)] sm:p-10 md:grid-cols-12">
        {/* Left Companion Rail: Kora Working Beside You */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-6 md:col-span-5">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              {BRAND.companyName} &middot; Step {step} of 3
            </span>
            <div className="mt-5 flex justify-center">
              <KoraCharacter
                state={step === 3 ? "completed" : step === 2 ? "clarifying" : "onboarding"}
                size={112}
              />
            </div>
            <AnimatePresence mode="wait">
              <motion.p
                key={step}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="mt-5 text-sm leading-relaxed text-slate-700"
              >
                {step === 1 &&
                  `I'm ${BRAND.mascot.name}. Tell me whether I'm helping you personally or running work for a business—then we'll kick off your first service.`}
                {step === 2 &&
                  "Give me your business name so I can tailor proposals, replies, and operating memory to how you work."}
                {step === 3 &&
                  "Pick your control level and hand me one real thing sitting on your plate. I'll take it from there."}
              </motion.p>
            </AnimatePresence>
          </div>

          <div className="mt-6 flex gap-1.5">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`h-1.5 flex-1 rounded-full transition-all ${
                  n <= step ? "bg-[#111110]" : "bg-slate-200"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Right Interactive Step */}
        <div className="flex flex-col justify-center md:col-span-7">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                className="space-y-5"
              >
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#111110]">
                    How are we working together?
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    You can always switch or add organizations later.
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

                <div className="flex justify-end pt-2">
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
                className="space-y-4"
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
                className="space-y-5"
              >
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#111110]">
                    Start your first service
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Pick a starter or describe anything you want handled right now.
                  </p>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                    <Shield className="h-3.5 w-3.5 text-emerald-600" />
                    Control Level
                  </label>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setAuthorityLevel("ask_before_acting")}
                      className={`cursor-pointer rounded-xl border p-3 text-left text-xs transition-all ${
                        authorityLevel === "ask_before_acting"
                          ? "border-[#111110] bg-[#F9F8F5] font-semibold"
                          : "border-[#E6E4DD] bg-white"
                      }`}
                    >
                      Level 1 · Ask before acting
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthorityLevel("work_within_rules")}
                      className={`cursor-pointer rounded-xl border p-3 text-left text-xs transition-all ${
                        authorityLevel === "work_within_rules"
                          ? "border-[#111110] bg-[#F9F8F5] font-semibold"
                          : "border-[#E6E4DD] bg-white"
                      }`}
                    >
                      Level 2 · Work within my rules
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap gap-1.5">
                    {STARTER_SERVICES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setFirstOutcome(s)}
                        className="cursor-pointer rounded-full border border-[#E6E4DD] bg-[#F9F8F5] px-2.5 py-1 text-[11px] text-slate-600 hover:border-[#111110]/40 hover:text-[#111110]"
                      >
                        <Sparkles className="mr-1 inline h-3 w-3 text-emerald-600" />
                        {s}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    value={firstOutcome}
                    onChange={(e) => setFirstOutcome(e.target.value)}
                    placeholder="Or describe what you need handled in your own words..."
                    className="mt-2.5 w-full rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] p-3 text-sm focus:border-[#111110] focus:bg-white focus:outline-none"
                  />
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
