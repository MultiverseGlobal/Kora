"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  Brain,
  Building2,
  Check,
  ChevronDown,
  Dices,
  GitBranch,
  Lock,
  Rocket,
  ShieldCheck,
  User,
  Webhook,
} from "lucide-react";
import { BRAND, MascotState } from "@/config/brand";
import { KoraCharacter } from "@/components/KoraCharacter";
import { ApprovalSeal } from "@/components/ApprovalSeal";

const MACHINE_STAGES: {
  id: string;
  step: string;
  title: string;
  mascotState: MascotState;
  input: string;
  systemAction: string;
  output: string;
}[] = [
  {
    id: "request",
    step: "01",
    title: "Request",
    mascotState: "intake",
    input: "\"Keep up with my catering enquiries and draft timely replies.\"",
    systemAction: "Extracts objective, channel, and urgency without forcing a form.",
    output: "Engagement: Ongoing Responsibility · Capability: CAT-A",
  },
  {
    id: "clarify",
    step: "02",
    title: "Clarify",
    mascotState: "clarifying",
    input: "2 targeted questions only (channel + qualification criteria).",
    systemAction: "Stores answers in Operating Memory so you never repeat yourself.",
    output: "Context locked · Rules saved",
  },
  {
    id: "propose",
    step: "03",
    title: "Propose & Approve",
    mascotState: "proposed",
    input: "Clear scope, inclusions, exclusions, permissions & timing.",
    systemAction: "Execution stays blocked until you explicitly approve.",
    output: "Authority: Level 1 (Ask before sending)",
  },
  {
    id: "execute",
    step: "04",
    title: "Execute",
    mascotState: "executing",
    input: "New lead arrives via your hosted form or connected webhook.",
    systemAction: "Qualifies priority and drafts a reply matching your rules.",
    output: "Draft queued · No unapproved external send",
  },
  {
    id: "verify",
    step: "05",
    title: "Verify & Deliver",
    mascotState: "completed",
    input: "Independent QA checks output against your acceptance criteria.",
    systemAction: "Delivers verified result and schedules 48h follow-up check.",
    output: "Verified & handed back to you",
  },
];

const CAPABILITY_MODES: {
  id: string;
  label: string;
  mascotState: MascotState;
  badge: string;
  prompt: string;
  reply: string;
}[] = [
  {
    id: "auto",
    label: "Autonomous",
    mascotState: "completed",
    badge: "Category A · Verified",
    prompt: "Turn these meeting notes into a structured client action plan.",
    reply:
      "Done and verified. I checked every action item against your deadline and owners.",
  },
  {
    id: "human",
    label: "Human-Assisted",
    mascotState: "escalated",
    badge: "Category B · Specialist",
    prompt: "Coordinate my restaurant's weekly booking calendar and vendor calls.",
    reply:
      "This needs real human judgment. I've packaged your context and routed it to our team.",
  },
  {
    id: "boundary",
    label: "Honest Boundary",
    mascotState: "unsupported",
    badge: "Category C · Declined",
    prompt: "File a legal motion in court on behalf of my business.",
    reply:
      "I can't act as a licensed attorney or file court documents—and I won't pretend I can.",
  },
];

const USE_CASES = {
  business: [
    {
      type: "Ongoing Responsibility",
      title: "Lead & Enquiry Management",
      desc: "Capture incoming enquiries, qualify priority against your business rules, draft replies for approval, and track 48h follow-ups.",
      status: "Live in Kora",
    },
    {
      type: "One-off Task",
      title: "Operational Briefs & Audits",
      desc: "Turn messy notes, goals, or attached files into a structured, independently verified action plan.",
      status: "Live in Kora",
    },
    {
      type: "Connected Workflow",
      title: "Tool & Webhook Execution",
      desc: "Connect Zapier, Make, n8n, Slack, or CRM webhooks under explicit authority levels and spending limits.",
      status: "Live in Kora",
    },
    {
      type: "Human-Assisted",
      title: "Custom Operations & Coordination",
      desc: "When work goes beyond automation—vendor calls, bespoke setup, or judgment—our team steps in seamlessly.",
      status: "Founder / Team Assisted",
    },
  ],
  individual: [
    {
      type: "One-off Task",
      title: "Research & Decision Briefs",
      desc: "Compare options, weigh trade-offs, and get a clear recommendation instead of 20 open browser tabs.",
      status: "Live in Kora",
    },
    {
      type: "Multi-stage Project",
      title: "Planning & Coordination",
      desc: "Break down a move, trip, or personal project into clear steps, timelines, and verified checklists.",
      status: "Live in Kora",
    },
    {
      type: "Ongoing Responsibility",
      title: "Recurring Personal Admin",
      desc: "Delegate repeatable weekly check-ins and reminders with clear rules and one-click pause anytime.",
      status: "Live in Kora",
    },
    {
      type: "Human-Assisted",
      title: "Specialist Follow-through",
      desc: "When a task needs real human outreach or coordination, Kora hands it cleanly to our team.",
      status: "Founder / Team Assisted",
    },
  ],
};

const FAQS = [
  {
    q: "Is this just another AI chatbot?",
    a: "No. Chatbots give you text and leave you to do the work. Kora scopes the outcome, asks only necessary questions, proposes clear terms, executes within your permissions, and verifies the result.",
  },
  {
    q: "What happens if Kora can't do something automatically?",
    a: "Kora never pretends an unsupported task succeeded. If it requires human judgment or custom coordination, Kora recommends handing it to our team. If it's outside what we offer, we tell you honestly.",
  },
  {
    q: "Do I lose control over my accounts or emails?",
    a: "Never. Everything starts supervised-by-default (Level 1: Ask before acting). You can inspect permissions, set limits, pause work, or revoke access at any time.",
  },
  {
    q: "How does pricing work right now?",
    a: "We are in our early pilot. Standard automated tasks are free in pilot, and custom or human-assisted work uses clear manual quotations—never hidden fees.",
  },
];

const QUICK_IDEAS = [
  "Handle incoming customer enquiries",
  "Organize a weekly client reporting process",
  "Plan a personal move & checklist",
];

const LUCKY_OUTCOMES = [
  "Triage my incoming sales enquiries, qualify serious buyers, and draft warm replies for my sign-off.",
  "Turn my messy weekly team notes into a clean client status brief with owners and deadlines.",
  "Research 5 competing agencies in my niche and summarize their pricing and positioning gaps.",
  "Build a 14-day launch checklist for my new service with verification steps.",
];

const STORY_STEPS = [
  {
    id: "describe",
    title: "Start with your own words",
    desc: "Describe the outcome you want in plain language—no workflows, forms, or technical setup.",
    icon: Dices,
    previewBadge: "01 · INTAKE",
    previewPrompt: "\"Keep up with my catering enquiries and draft warm replies.\"",
    previewSub: "Kora extracts objective, channel, and cadence automatically.",
  },
  {
    id: "remix",
    title: "Review, tweak & seal the plan",
    desc: "See exact scope, inclusions, permissions, and price before anything runs. Tweak any line inline.",
    icon: GitBranch,
    previewBadge: "02 · PROPOSAL & APPROVAL",
    previewPrompt: "Level 1 Authority · Check with me before sending",
    previewSub: "Execution stays locked until you tap Approve.",
  },
  {
    id: "deliver",
    title: "Get the verified outcome",
    desc: "Kora executes via connected apps, durable workflows, or human specialists—then verifies every criterion.",
    icon: Rocket,
    previewBadge: "03 · VERIFIED DELIVERY",
    previewPrompt: "3/3 acceptance checks passed · Ready to use",
    previewSub: "Copy deliverables, accept work, or set it to run weekly.",
  },
];

export function LandingPlayground({ isLoggedIn }: { isLoggedIn: boolean }) {
  const router = useRouter();
  const rootRef = useRef<HTMLElement>(null);
  const [heroPrompt, setHeroPrompt] = useState("");
  const [bottomPrompt, setBottomPrompt] = useState("");
  const [luckyIdx, setLuckyIdx] = useState(0);
  const [storyIdx, setStoryIdx] = useState(0);
  const [koraSpeech, setKoraSpeech] = useState(
    "You have things to do. We've got things handled."
  );
  const [stageIdx, setStageIdx] = useState(0);
  const [approvedDemo, setApprovedDemo] = useState(false);
  const [capIdx, setCapIdx] = useState(0);
  const [audience, setAudience] = useState<"business" | "individual">("business");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const currentStage = MACHINE_STAGES[stageIdx];
  const currentCap = CAPABILITY_MODES[capIdx];

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(".gsap-hero-item", {
        y: 10,
        duration: 0.4,
        stagger: 0.05,
        ease: "power2.out",
        clearProps: "transform",
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  function handleHeroSubmit(e: React.FormEvent) {
    e.preventDefault();
    const target = heroPrompt.trim()
      ? `/app?draft=${encodeURIComponent(heroPrompt.trim())}`
      : "/app";
    router.push(isLoggedIn ? target : `/login?next=${encodeURIComponent(target)}`);
  }

  function handleSurpriseMe() {
    const next = LUCKY_OUTCOMES[luckyIdx % LUCKY_OUTCOMES.length];
    setHeroPrompt(next);
    setLuckyIdx((prev) => prev + 1);
    setKoraSpeech("Ooh, good one. Hit Start and I'll scope it right away.");
  }

  function launchDraft(draftText: string) {
    const target = `/app?draft=${encodeURIComponent(draftText)}`;
    router.push(isLoggedIn ? target : `/signup?draft=${encodeURIComponent(draftText)}`);
  }

  return (
    <main ref={rootRef} className="mx-auto max-w-5xl px-5 pb-24 pt-10 sm:px-8 sm:pt-16">
      {/* 1. Companion-Led Hero */}
      <section className="mx-auto max-w-3xl text-center">
        <div className="gsap-hero-item flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:justify-center">
          <KoraCharacter
            state="discovery"
            size={104}
            onPoke={() =>
              setKoraSpeech("In control—without having to manage the work yourself.")
            }
          />
          <motion.div
            key={koraSpeech}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl rounded-bl-sm border border-[#E6E4DD] bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-[0_2px_8px_rgba(17,17,16,0.04)]"
          >
            {koraSpeech}
          </motion.div>
        </div>

        <h1 className="gsap-hero-item mt-8 font-display text-4xl font-bold leading-[1.05] tracking-[-0.03em] text-[#111110] sm:text-6xl">
          Less to carry. More to accomplish.
        </h1>

        <p className="gsap-hero-item mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
          {BRAND.companyName} is an outcome-driven service company. Describe what you need done in
          ordinary language—we scope it, get your approval, execute using software and human
          specialists, and verify the result.
        </p>

        {/* Direct Outcome Input */}
        <form
          onSubmit={handleHeroSubmit}
          className="gsap-hero-item mx-auto mt-8 flex max-w-2xl flex-wrap items-center gap-2 rounded-2xl border border-[#D8D5CC] bg-white p-2 shadow-[0_6px_24px_rgba(17,17,16,0.06)] transition-shadow focus-within:border-[#111110]"
        >
          <input
            type="text"
            value={heroPrompt}
            onChange={(e) => setHeroPrompt(e.target.value)}
            placeholder="Tell Kora what you want off your plate..."
            className="min-w-[200px] flex-1 bg-transparent px-3.5 py-2.5 text-sm text-[#111110] placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSurpriseMe}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#F9F8F5] px-3.5 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#111110]/30 hover:text-[#111110]"
          >
            <Dices className="h-3.5 w-3.5 text-emerald-600" />
            <span>Surprise me</span>
          </button>
          <motion.button
            whileTap={{ scale: 0.96 }}
            type="submit"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#111110] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            <span>{isLoggedIn ? "Start" : "Get started"}</span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        </form>

        <div className="gsap-hero-item mt-4 flex flex-wrap items-center justify-center gap-2">
          {QUICK_IDEAS.map((idea) => (
            <button
              key={idea}
              type="button"
              onClick={() => setHeroPrompt(idea)}
              className="cursor-pointer rounded-full border border-[#E6E4DD] bg-white/80 px-3 py-1 text-xs text-slate-600 transition-colors hover:border-[#111110]/30 hover:text-[#111110]"
            >
              {idea}
            </button>
          ))}
        </div>
      </section>

      {/* 2. The 4-Layer Emotional Promise */}
      <section className="mt-20 grid gap-4 border-y border-[#E6E4DD] py-10 sm:grid-cols-4">
        {[
          ["01 · Relief", "Stop carrying unfinished tasks around in your head."],
          ["02 · Confidence", "Clear scope, permissions, and verification—never blind trust."],
          ["03 · Freedom", "Get back time and attention for what actually matters."],
          ["04 · Satisfaction", "A finished, verified outcome—not another to-do list."],
        ].map(([title, copy]) => (
          <div key={title}>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
              {title}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{copy}</p>
          </div>
        ))}
      </section>

      {/* 3. Inside the Service Machine + Capability Honesty */}
      <section className="mt-16 grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-[#E6E4DD] bg-white p-6 shadow-[0_2px_10px_rgba(17,17,16,0.03)] sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
              Inside the service machine
            </span>
            <span className="font-mono text-[11px] text-emerald-700">
              Step {currentStage.step} / 05
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {MACHINE_STAGES.map((st, idx) => {
              const active = idx === stageIdx;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setStageIdx(idx);
                    setApprovedDemo(false);
                  }}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-[#111110] bg-[#111110] text-white"
                      : "border-[#E6E4DD] bg-[#F9F8F5] text-slate-600 hover:text-[#111110]"
                  }`}
                >
                  <span className="mr-1 font-mono text-[10px] opacity-65">{st.step}</span>
                  {st.title}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentStage.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="mt-6 space-y-4"
            >
              <div className="flex items-start gap-3.5 rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-4">
                <KoraCharacter
                  state={currentStage.mascotState}
                  size={56}
                  trackCursor={false}
                />
                <div className="min-w-0 flex-1 space-y-2 text-sm">
                  <p className="font-medium text-[#111110]">{currentStage.input}</p>
                  <p className="text-xs text-slate-600">{currentStage.systemAction}</p>
                  <p className="font-mono text-[11px] text-emerald-700">{currentStage.output}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Lock className="h-3.5 w-3.5" />
                  In control—without managing the work
                </span>

                {approvedDemo ? (
                  <button
                    type="button"
                    onClick={() => setApprovedDemo(false)}
                    className="cursor-pointer"
                  >
                    <ApprovalSeal label="Approved & Verified" />
                  </button>
                ) : (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setApprovedDemo(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#111110] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Test Approval Seal
                  </motion.button>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Honest Capability Switcher */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#E6E4DD] bg-white p-6 shadow-[0_2px_10px_rgba(17,17,16,0.03)] sm:p-8 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                Capability Honesty
              </span>
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {CAPABILITY_MODES.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCapIdx(idx)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    capIdx === idx
                      ? "border-[#111110] bg-[#111110] text-white"
                      : "border-[#E6E4DD] bg-[#F9F8F5] text-slate-600 hover:text-[#111110]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentCap.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.16 }}
                className="mt-5 space-y-4"
              >
                <div className="rounded-2xl border border-[#E6E4DD] bg-[#F9F8F5] p-4">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    {currentCap.badge}
                  </span>
                  <p className="mt-1.5 text-sm font-medium text-[#111110]">
                    &ldquo;{currentCap.prompt}&rdquo;
                  </p>
                </div>

                <div className="flex items-start gap-3">
                  <KoraCharacter state={currentCap.mascotState} size={52} trackCursor={false} />
                  <p className="rounded-2xl rounded-tl-sm border border-[#E6E4DD] bg-white p-3.5 text-xs leading-relaxed text-slate-700">
                    {currentCap.reply}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-6 border-t border-[#E6E4DD] pt-4 text-xs text-slate-500">
            <Link
              href={isLoggedIn ? "/app" : "/signup"}
              className="font-semibold text-[#111110] underline underline-offset-4"
            >
              Open {BRAND.companyName} workspace &rarr;
            </Link>
          </div>
        </div>
      </section>

      {/* 4. What Kora Can & Will Do (Businesses & Individuals) */}
      <section className="mt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-emerald-700">
              Horizontal across work &amp; life
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold text-[#111110]">
              Built for businesses and individuals alike.
            </h2>
          </div>

          <div className="inline-flex rounded-full border border-[#E6E4DD] bg-white p-1">
            <button
              type="button"
              onClick={() => setAudience("business")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                audience === "business"
                  ? "bg-[#111110] text-white"
                  : "text-slate-600 hover:text-[#111110]"
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              For Businesses
            </button>
            <button
              type="button"
              onClick={() => setAudience("individual")}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                audience === "individual"
                  ? "bg-[#111110] text-white"
                  : "text-slate-600 hover:text-[#111110]"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              For Individuals
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {USE_CASES[audience].map((item) => (
            <div
              key={item.title}
              className="group flex flex-col justify-between rounded-2xl border border-[#E6E4DD] bg-white p-6 transition-all hover:border-[#111110]/30 hover:shadow-[0_6px_22px_rgba(17,17,16,0.05)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    {item.type}
                  </span>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] text-emerald-800">
                    {item.status}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#111110]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => launchDraft(`${item.title}: ${item.desc}`)}
                className="mt-4 inline-flex w-fit cursor-pointer items-center gap-1 text-xs font-semibold text-[#111110] underline decoration-[#D8D5CC] underline-offset-4 group-hover:decoration-[#111110]"
              >
                Try this outcome <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 4B. Vibe-Code Inspired 3-Step Interactive Scrollytelling Rail */}
      <section className="mt-20 grid items-center gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-emerald-700">
            Zero-friction flow
          </p>
          <div className="space-y-5">
            {STORY_STEPS.map((st, idx) => {
              const Icon = st.icon;
              const isActive = storyIdx === idx;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStoryIdx(idx)}
                  className={`block w-full cursor-pointer text-left transition-opacity ${
                    isActive ? "opacity-100" : "opacity-45 hover:opacity-75"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Icon
                      className={`mt-1 h-5 w-5 shrink-0 ${
                        isActive ? "text-emerald-600" : "text-slate-400"
                      }`}
                    />
                    <div>
                      <h3 className="font-display text-xl font-medium text-[#111110]">
                        {st.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{st.desc}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={STORY_STEPS[storyIdx].id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="relative overflow-hidden rounded-3xl border border-[#252730] bg-[#121317] p-8 text-white shadow-[0_20px_50px_rgba(17,17,16,0.16)] sm:p-10"
            >
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-emerald-500/15 blur-3xl" />
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                  {STORY_STEPS[storyIdx].previewBadge}
                </span>
                <KoraCharacter
                  state={storyIdx === 0 ? "intake" : storyIdx === 1 ? "proposed" : "completed"}
                  size={52}
                  trackCursor={false}
                />
              </div>
              <p className="mt-6 font-display text-2xl font-normal leading-snug text-white">
                {STORY_STEPS[storyIdx].previewPrompt}
              </p>
              <p className="mt-3 text-sm text-slate-300">{STORY_STEPS[storyIdx].previewSub}</p>
              <div className="mt-8 flex items-center gap-2">
                {STORY_STEPS.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStoryIdx(idx)}
                    aria-label={`Step ${idx + 1}`}
                    className={`h-1.5 cursor-pointer rounded-full transition-all ${
                      storyIdx === idx ? "w-8 bg-emerald-400" : "w-3 bg-white/20"
                    }`}
                  />
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* 4C. Vibe-Code Inspired Dark Obsidian Prompt Launchpad */}
      <section className="relative mt-20 overflow-hidden rounded-3xl border border-[#252730] bg-[#121317] px-6 py-14 text-center text-white sm:px-12">
        <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-96 -translate-x-1/2 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="relative mx-auto max-w-2xl">
          <h2 className="font-display text-3xl font-normal tracking-tight text-white sm:text-5xl">
            Bring your next outcome to life.
          </h2>
          <p className="mt-3 text-sm text-slate-300">
            Describe what you want handled in a sentence or two. Kora takes it from there.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              launchDraft(bottomPrompt.trim() || QUICK_IDEAS[0]);
            }}
            className="mt-8 flex flex-col gap-3 rounded-2xl border border-white/15 bg-[#1C1E24] p-3 text-left sm:flex-row sm:items-end"
          >
            <textarea
              rows={2}
              value={bottomPrompt}
              onChange={(e) => setBottomPrompt(e.target.value)}
              placeholder="Describe the outcome you want handled..."
              className="w-full flex-1 resize-none bg-transparent px-2 py-1 text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#111110] transition hover:bg-emerald-100"
            >
              Hand to Kora <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {QUICK_IDEAS.map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => launchDraft(idea)}
                className="cursor-pointer rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs text-slate-200 transition hover:border-emerald-400/50 hover:text-white"
              >
                {idea} &rarr;
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Trust Architecture: Memory, Connections & Authority Levels */}
      <section className="mt-20 grid gap-6 rounded-3xl border border-[#E6E4DD] bg-white p-7 sm:p-10 md:grid-cols-3">
        <div>
          <Brain className="h-5 w-5 text-emerald-600" />
          <h3 className="mt-3 font-display text-lg font-semibold text-[#111110]">
            Operating Memory
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Teach Kora your tone, qualification rules, pricing boundaries, and preferences once—so
            you never start from zero.
          </p>
        </div>

        <div>
          <Webhook className="h-5 w-5 text-emerald-600" />
          <h3 className="mt-3 font-display text-lg font-semibold text-[#111110]">
            Scoped Connections
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Connect email, forms, or Zapier/Make/n8n webhooks with explicit limits and one-click
            revocation.
          </p>
        </div>

        <div>
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          <h3 className="mt-3 font-display text-lg font-semibold text-[#111110]">
            3 Authority Levels
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Start supervised (<em>Ask before acting</em>), then expand to <em>Work within rules</em>{" "}
            or <em>Manage responsibility</em> as trust is earned.
          </p>
        </div>
      </section>

      {/* 6. FAQ & Clear CTA */}
      <section className="mt-20 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-emerald-700">
            Questions &amp; Trust
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-[#111110]">
            Straight answers.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Ready to hand off your first task, project, or ongoing responsibility? Start in under a
            minute.
          </p>
          <Link
            href={isLoggedIn ? "/app" : "/signup"}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#111110] px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800"
          >
            {isLoggedIn ? "Open Workspace" : "Start Your First Service"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="divide-y divide-[#E6E4DD] rounded-2xl border border-[#E6E4DD] bg-white px-6 lg:col-span-7">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-4">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 text-left text-sm font-semibold text-[#111110]"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
