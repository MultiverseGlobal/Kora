# Kora: Outcome Engine & Autonomous Execution Plan

> **Product Promise:** *"Tell Kora what should be true. Kora finds the best current way to make it true, runs the work, and shows you what happened."*
> **Positioning:** Kora is **the system that turns intent into completed outcomes.** Never lead with "AI automation," "agents," or "workflows"—those are internal production details.

---

## 1. The Core Customer Loop (7 Steps)

1. **State what should be true** (*"What should be true when Kora is finished?"*).
2. **Let Kora study current ways to achieve it** (Current-practice research with freshness & evidence checks).
3. **Review Kora's recommended approach** (**Approach Review**: 2–4 candidate approaches, explainable trade-offs, 1 clear recommendation).
4. **Approve the approach** (*Approve this approach*, *Choose another*, *Change a constraint*, *Run a limited pilot*, or *Ask for more detail*).
5. **Let Kora build and run the system** (Durable OAuth, E2B CodeAct, Cloud Browser, Schedules, or Human Specialists).
6. **Review proof that the outcome happened** (Verified Proof-of-Work panel + evidence links—never just "an action was triggered").
7. **Let Kora improve the process when reality changes** (Performance learning: compare predicted vs. actual results and recommend improvements).

---

## 2. Six-Layer Outcome Architecture

```text
Customer Intent ("What should be true?")
        │
        ▼
[1. INTENT LAYER] ──► Converts plain language into an Outcome Contract
        │             (desired_result, people/systems, deadline, constraints,
        │              approval_policy, completion_criteria, escalation_rules)
        ▼
[2. APPROACH LAYER] ──► Current-Practice Research (Tavily/Serper/Exa + Freshness rules)
        │               Generates 2–4 Candidate Approaches + Explainable Scoring
        │               Presents Recommendation & Hard Approval Gate
        ▼
[3. EXECUTION LAYER] (Durable Inngest / Trigger.dev — no 60s Vercel timeout)
        ├──► OAuth Hands (Composio / Nango)       ──► Gmail, Calendar, Slack, Sheets, HubSpot, Notion
        ├──► CodeAct Sandbox (E2B MicroVM)        ──► Python/Node scripts, CSV/PDF/API processing
        ├──► Browser Hands (Browserbase / Steel)  ──► No-API portals, forms, logins, screenshots
        └──► Messaging & Specialists (Twilio/Resend/Founder)
        │
        ▼
[4. STATE LAYER] ──► Tracks Outcome, ExecutionStep, Waiting State, Next Action, Owner, Due Time
        │
        ▼
[5. VERIFICATION LAYER] ──► Checks provider responses, record IDs, screenshots, & acceptance criteria
        │
        ▼
[6. LEARNING LAYER] ──► Records LearningEvents, corrections, and recommends process improvements
```

---

## 3. Core Data Model (Target Schema Extensions)

Building cleanly on Kora's existing `requests`, `proposals`, `execution_runs`, `responsibilities`, and `operating_rules` tables:

- **`Outcome`** (`requests` evolved): `id`, `user_id`, `title`, `desired_result`, `context`, `status`, `priority`, `deadline`, `approval_policy`, `completion_criteria`, `escalation_rules`, `recommended_approach_id`, `next_action`, `owner`, `due_time`, `waiting_state`, `created_at`, `updated_at`, `completed_at`.
- **`Approach`**: `id`, `outcome_id`, `title`, `description`, `what_it_does`, `what_it_automates`, `user_involvement`, `evidence` (source URL, source type, observed date, promotional vs. independent), `freshness`, `score_breakdown` (quality, fit, reliability, freshness, cost, effort, risk, reversibility, human attention, learnability), `risks`, `effort`, `reversibility`, `status` (`candidate | recommended | approved | rejected`).
- **`ExecutionStep`**: `id`, `outcome_id`, `step_type`, `description`, `status` (`complete | in_progress | waiting_for_approval | blocked | needs_clarification`), `input_reference`, `output_reference`, `started_at`, `completed_at`, `error`.
- **`Evidence`** (`ProofArtifact` evolved): `id`, `outcome_id`, `type`, `source_url`, `content_reference`, `verification_status`, `captured_at`.
- **`Decision`**: `id`, `outcome_id`, `question`, `options`, `recommendation`, `user_choice`, `decided_at`.
- **`LearningEvent`**: `id`, `outcome_id`, `event_type`, `observation`, `correction`, `created_at`.

---

## 4. Reusable Outcome Primitives (First Focus: Persistent Follow-Through)

Build around **8 horizontal outcome primitives** instead of vertical industry templates:
1. **`Follow through` (First production-grade primitive):** Keep unfinished work moving across tools, people, and time until a terminal state (`completed`, `cancelled`, `declined`, `blocked_by_user`, `blocked_by_external`, `escalated`).
2. **`Respond`:** Qualify incoming communication and prepare/send approved replies.
3. **`Research`:** Collect and compare current evidence with freshness & source citations.
4. **`Prepare`:** Turn a goal into ready-to-use deliverables and assets.
5. **`Coordinate`:** Move people and systems together (scheduling, approvals).
6. **`Monitor`:** Watch for changes, deadlines, or risks.
7. **`Decide`:** Prepare an explainable recommendation.
8. **`Deliver`:** Produce and verify a final artifact.

---

## 5. The Three Autonomous Execution Pillars

### Pillar A: Native Real-Time App Triggers & Durable Loops (Inngest + Composio)
- **Composio Event Triggers (`POST /api/webhooks/composio`):** Programmatically register triggers (`GMAIL_NEW_GMAIL_MESSAGE`, `GOOGLECALENDAR_EVENT_CANCELED`, `HUBSPOT_CONTACT_CREATED`, etc.) when a user connects an app and puts Kora in charge of an outcome—with signature verification and idempotency.
- **Inngest Durable Workflows (`/api/inngest`):** Run multi-step follow-through, OAuth, E2B, and Browser pipelines via `step.run()`, pause cleanly for human decisions via `step.waitForEvent("kora/approval.received")`, and run 15-minute monitoring sweeps without Vercel timeouts.

### Pillar B: Sandboxed Code & Data Runtime (E2B CodeAct)
- **New Module:** `src/lib/execution/sandbox.ts` using `@e2b/code-interpreter` (Firecracker microVMs; Hobby tier \$0/mo + \$100 credit).
- **Use Cases:** Clean messy CSVs, reconcile invoices, generate formatted PDFs/spreadsheets, and run custom API glue scripts inside a bounded 5-step loop (60s per command, 5m max lifetime, zero raw secret exposure).
- **Artifacts:** Generated files upload to Supabase Storage and attach as verifiable `Evidence`.

### Pillar C: Interactive Cloud Browser Control (Stagehand + Browserbase / Steel.dev)
- **Upgrade `src/lib/integrations/browser.ts`:** Support `goto(url)`, `act(instruction)`, `extract(schema)`, and `screenshot(label)` with encrypted persistent browser profiles (`customerId` scoped) for portals without APIs.
- **Pre-Submit Safety Gate:** Under *"Ask before sending"* (reversible-only auto-run), Kora fills portal forms, captures a **pre-submit screenshot**, pauses via Inngest `step.waitForEvent`, and submits only after user approval.

---

## 6. Freshness, Evidence & Risk-Based Authority Rules

### Freshness & Evidence Rules
Every researched approach or claim must record: `source_url`, `source_type` (`official_docs | pricing_page | practitioner_case | announcement | industry_report`), `observed_date`, `checked_at`, `what_it_supports`, `bias_type` (`promotional | independent | operational`), and `confidence`. Mark stale or weak evidence honestly.

### Risk-Based Authority Rules
- **Kora acts automatically when:** action is reversible, matches an approved rule, spends no money, makes no sensitive commitment, and fits a known routine pattern.
- **Kora must ask when:** action is legally/financially/reputationally sensitive, situation is unusual, value is high, creates a public commitment, or preference is unclear.

---

## 7. Phased Product Roadmap (6 Stages)

| Stage | Focus | Concrete Deliverables |
| :--- | :--- | :--- |
| **Stage 1: Fix & Verify Foundation (Now)** | Stabilize current production build (`95baaa6`+) | Confirm Gemini 2.5 fallback, Responsibilities form fix, first-name greeting, Category A completion, and Manus live QA pass |
| **Stage 2: Approach Review** | Make Approach Review the core differentiator | Outcome Contract extractor, current-practice research with freshness metadata, 2–4 candidate approaches, explainable scoring, *"Run a limited pilot"*, and approval UI |
| **Stage 3: Outcome Home & Mission Page** | Pure outcome language across UI | Outcome-status room (*Needs you*, *Kora is handling*, *Completed recently*, *Watching for changes*), composer *"What should be true when Kora is finished?"*, live Mission Page timeline, remove remaining config jargon |
| **Stage 4: Persistent Follow-Through** | First production-grade primitive | `Outcome` + `ExecutionStep` tracking (`next_action`, `owner`, `due_time`, `waiting_state`), Composio real-time webhooks, Inngest durable loops, scheduled follow-ups, proof-of-work reports |
| **Stage 5: E2B Sandbox + Cloud Browser + All 8 Primitives** | Full agency-grade hands | E2B `sandbox.ts` for scripts/files, Stagehand interactive browser + pre-submit screenshots, expand `Research`, `Prepare`, `Coordinate`, `Monitor`, `Decide`, `Deliver` |
| **Stage 6: Performance Learning** | Self-improving outcomes | `LearningEvent` tracking, compare predicted vs. actual results, detect repeated failures, recommend process upgrades for user approval |

---

## 8. Definition of Done for First Complete Release

The first release of this Outcome Engine is complete when a user can say:
> *"Make sure every serious enquiry gets handled."*

And Kora autonomously:
1. Asks only the missing high-value questions.
2. Researches current ways of handling the outcome (with source freshness).
3. Presents 2+ candidate approaches and recommends one with clear trade-offs.
4. Waits for approval (*Approve*, *Choose another*, *Pilot*, *Constrain*).
5. Connects or configures the required source contextually.
6. Handles routine cases automatically and escalates unusual/high-value ones.
7. Follows up persistently on waiting conversations until terminal resolution.
8. Verifies delivery/state changes and renders a full **Proof-of-Work** report.
9. Recommends a process improvement when real-world evidence supports one.
