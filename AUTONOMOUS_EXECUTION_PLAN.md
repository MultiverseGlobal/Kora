# Kora: Autonomous Execution & Agency-Replacement Plan

## 1. Purpose of This Plan

Today, Kora has the **service operating model** (natural-language intake, clarification, structured proposals, explicit approval gates, Operating Memory, Proof-of-Work artifacts, Ongoing Responsibilities, and `/founder` human escalation), **but** its autonomous execution layer is still bounded to:
- A 4-step OAuth/Search/Webhook loop inside Next.js serverless routes (`src/lib/workflows/engine.ts`).
- Read-only public page extraction (`src/lib/integrations/browser.ts`).
- Single inbound webhook + daily cron check-ins (`vercel.json`).

To cross from **"smart AI assistant with approvals"** to an **autonomous service operator** capable of replacing automation agencies (and competing with Zapier/n8n by owning outcomes instead of pipes), Kora needs **3 core engineering pillars** built in sequence, without breaking its safety, permission, and verification guarantees:

1. **Pillar 1 — Real Cloud Browser Control** (Stagehand / Playwright on Browserbase or Steel.dev)
2. **Pillar 2 — Sandboxed Code & Data Runtime** (E2B Firecracker MicroVMs — CodeAct)
3. **Pillar 3 — Native Real-Time App Triggers & Durable Loops** (Composio Triggers + Inngest)

---

## 2. Target Architecture Overview

```text
Customer Request / Real-Time App Trigger (Composio Webhook / Inngest Cron)
        │
        ▼
[1. Intake & Capability Assessor] ──► Category B/C ──► Founder Specialist (/founder) or Honest Refusal
        │ Category A
        ▼
[2. Proposal & Hard Approval Gate] ──► Customer approves scope, apps, & spend/authority limits
        │ Approved
        ▼
[3. Durable Orchestrator (Inngest / Trigger.dev — no 60s Vercel timeout)]
        │
        ├──► OAuth Hands (Composio / Nango)       ──► Gmail, Calendar, Slack, Sheets, HubSpot, Notion
        ├──► Browser Hands (Browserbase / Steel)  ──► No-API portals, forms, logins, screenshots
        ├──► CodeAct Sandbox (E2B MicroVM)        ──► Python/Node scripts, CSV/PDF processing, API glue
        └──► Messaging & Webhooks (Twilio/Resend) ──► Approved SMS, WhatsApp, Email, Custom Webhooks
        │
        ▼
[4. Independent QA & Proof-of-Work Artifacts]
        │
        ▼
[5. Verified Outcome Delivery + Ongoing Responsibility]
```

---

## 3. Pillar 1: Real Cloud Browser Control (No-API Websites & Portals)

### Why it matters
Most real-world business work happens on websites **without public APIs**: supplier portals, Shopify/booking dashboards, lead directories, government/tax portals, and client back-offices. If Kora can only scrape public HTML, it cannot deliver those services autonomously.

### Architecture
- **Primary Driver:** **Browserbase + Stagehand** (or **Steel.dev** Docker/Cloud fallback), controlled via `src/lib/integrations/browser.ts`.
- **Execution Separation:** Because browser workflows take 30–180 seconds, they **must not** run inside standard Vercel request/response routes; they run inside **Inngest step functions** (Pillar 3).
- **Encrypted Session & Credential Vault:**
  - Never pass raw customer passwords or session cookies into LLM prompts or logs.
  - Use Browserbase **Contexts** / Steel.dev **Persistent Profiles** (encrypted per `customerId` + `connectionId`) so a user logs in **once** via a live interactive handoff URL, and Kora reuses the authenticated session under their authority level.

### Concrete Capabilities to Build
1. **Bounded Action Grammar (`BrowserActionStep`):**
   - `goto(url)`
   - `act(instruction)` (Stagehand natural-language click/type/select, never brittle CSS-only selectors)
   - `extract(schema)` (structured Zod JSON extraction from the live DOM)
   - `screenshot(label)` (uploads PNG proof to Supabase Storage / signed URL)
2. **Pre-Submit Safety Gate:**
   - If the customer's authority level is `ask_before_acting` (Level 1), Kora fills out a portal form, captures a **pre-submit screenshot**, pauses the Inngest workflow (`step.waitForEvent`), and asks the customer to approve before clicking final **Submit / Pay / Send**.
3. **Verifiable Proof:**
   - Every browser run attaches `screenshotUrl`, `sessionUrl` (replay link), and extracted record IDs to `ProofArtifact` on the deliverable.

### Verification Criteria
- Kora navigates a real multi-page site, fills a test form or extracts a 10-row table into structured JSON, captures a screenshot, pauses for approval when required, and attaches the screenshot URL to `ProofArtifact`.

---

## 4. Pillar 2: Sandboxed Code & Data Runtime (E2B CodeAct)

### Why it matters
Automation agencies constantly write small Python/Node scripts to clean messy CSVs, reconcile invoices, generate PDFs/spreadsheets, call arbitrary REST APIs, and transform data between tools. Next.js serverless functions cannot safely run dynamic code or heavy file processing.

### Architecture
- **Runtime:** **E2B** (`@e2b/code-interpreter` TypeScript SDK — isolated Firecracker microVMs; Hobby tier includes `$100` credit, $0/mo base, ~`$0.08–$0.17/hr` active compute, pause/resume support).
- **New Module:** `src/lib/execution/sandbox.ts`
- **Bounded CodeAct Loop (max 5 iterations):**
  1. Kora writes a focused Python or TypeScript script inside the isolated E2B sandbox (with customer attachments or OAuth-fetched JSON mounted in `/workspace/input/`).
  2. E2B executes the script and returns `stdout`, `stderr`, and generated output files in `/workspace/output/` (e.g., cleaned `.csv`, `.xlsx`, `.pdf`, `.json`).
  3. If `stderr` occurs, Kora inspects the traceback and self-corrects (up to 2 retries) before failing honestly.
  4. Generated files are uploaded to Supabase Storage and attached as downloadable **Deliverable Artifacts**.

### Security Boundaries
- **Zero Secret Leakage:** E2B sandboxes never receive raw OAuth refresh tokens, `SUPABASE_SERVICE_ROLE_KEY`, or other customers' data. Only scoped, task-specific input data is mounted.
- **Hard Resource Limits:** 60-second per-command timeout, 5-minute max sandbox lifetime per task, auto-killed in `finally`.

### Verification Criteria
- Customer uploads a messy 50-row CSV (e.g., unformatted leads), asks Kora to deduplicate, normalize phone/emails, score priority, and return a clean CSV + summary table. Kora runs Python/pandas in E2B, verifies row counts in `stdout`, and delivers the downloadable file.

---

## 5. Pillar 3: Native Real-Time App Triggers & Durable Loops

### Why it matters
Right now Kora wakes up only when a user submits a request, sends an event to `/api/webhooks/inbound/[customerId]`, or once a day via `vercel.json`. Agencies and Zapier/n8n win because they react **within seconds** to events inside Gmail, Slack, HubSpot, Calendar, and Sheets.

### Architecture
1. **Composio Event Triggers (`@composio/core`):**
   - Add `POST /api/webhooks/composio` with `COMPOSIO_WEBHOOK_SECRET` signature verification and idempotency key deduplication.
   - When a customer connects Gmail, Slack, Calendar, or HubSpot in `/app/connections` (or inline via JIT OAuth) and enables an ongoing responsibility, Kora programmatically calls `composio.triggers.create(customerId, triggerSlug)` (e.g., `GMAIL_NEW_GMAIL_MESSAGE`, `GOOGLECALENDAR_EVENT_CANCELED`, `HUBSPOT_CONTACT_CREATED`).
2. **Inngest Durable Workflows (`/api/inngest`):**
   - Offload both **Category A execution** and **Composio trigger handlers** to Inngest `step.run()` functions so multi-step browser + E2B + OAuth pipelines never hit Vercel's 10–60s serverless timeout.
   - Use `step.waitForEvent("kora/approval.received", { timeout: "7d" })` for mid-execution human approvals (e.g., approving an outbound email, SMS, or portal submission).
   - Add 15-minute Inngest cron schedules for connected-app health checks and stalled-lead recovery.

### Verification Criteria
- Connecting Gmail + enabling an ongoing enquiry responsibility automatically registers `GMAIL_NEW_GMAIL_MESSAGE`.
- Sending a test email to that Gmail triggers `/api/webhooks/composio` -> dispatches an Inngest job -> qualifies the lead -> drafts a reply -> notifies the customer in `/app` within seconds.

---

## 6. Phased Implementation Roadmap

| Phase | Scope | Key Files | Success Gate |
| :--- | :--- | :--- | :--- |
| **Phase 0 (Immediate)** | Verify current production build (`f2fd611`) with Manus QA + confirm Vercel env vars (`GEMINI_API_KEY`, `RESEND_API_KEY`, `COMPOSIO_API_KEY`, `CRON_SECRET`) | `.env` on Vercel | Category A research, Enquiries, Connections, Responsibilities all **PASS** live |
| **Phase 1 (Weeks 1–2)** | **Durable Inngest Pipeline + Composio Real-Time Triggers** | `src/app/api/inngest/route.ts`, `src/app/api/webhooks/composio/route.ts`, `src/lib/integrations/oauth.ts` | Live Gmail/Slack event wakes Kora in <10s, pauses at approval, and completes without timeout |
| **Phase 2 (Weeks 3–4)** | **E2B Sandboxed CodeAct Runtime** | `src/lib/execution/sandbox.ts`, `src/lib/workflows/engine.ts`, Supabase Storage bucket `deliverables` | Kora processes real uploaded CSV/JSON/PDF files via Python/Node and delivers verified output files |
| **Phase 3 (Weeks 5–6)** | **Interactive Cloud Browser Runner (Stagehand + Browserbase/Steel)** | `src/lib/integrations/browser.ts`, `src/lib/workflows/engine.ts` | Kora navigates a real no-API portal, pauses with pre-submit screenshot if Level 1, and attaches proof |
| **Phase 4 (Weeks 7–8)** | **Dogfooding & Commercial Rollout** | Stripe/Paystack live keys, `/founder` specialist completion flow | 1–3 real pilot businesses running ongoing retainers end-to-end |

---

## 7. Commercial & Risk Guardrails

1. **Per-Task Cost Caps:** Track E2B compute seconds, Browserbase session minutes, and LLM token usage per `execution_run` so low-ticket tasks cannot silently burn margin.
2. **Hard Approval Gates Stay Non-Negotiable:** No autonomous loop may send external emails/SMS, submit external portal forms, or trigger payments when `authorityLevel === "ask_before_acting"`.
3. **Human Specialist Parity (`/founder`):** Whenever a browser login is blocked by CAPTCHA/2FA or an API fails repeatedly, Kora pauses cleanly, captures the exact blocker, and routes to `/founder` without faking completion.
