# Research & System Architecture — V1 Experience

> **Working Name:** `Pleroma` (configurable via `src/config/brand.ts`)  
> **Purpose:** Synthesizes UX, human-in-the-loop (HITL) state machine, and service-portal research into one connected end-to-end architecture.

---

## 1. What the Complete Experience Looks Like

Instead of a generic chatbot or a cluttered SaaS dashboard, the customer experiences **one guided, milestone-driven service relationship** fronted by a single recognizable mascot personality:

- **Discovery (`/`):** Editorial, outcome-first explanation of how the service works, honest capability boundaries (Autonomous, Human-Assisted, Unsupported), ongoing responsibilities, and clear CTAs—zero fabricated testimonials or metrics.
- **Progressive Onboarding (`/signup`, `/login`, `/app/settings`):** Minimal friction up front; supports personal vs. business usage and organization profiles without blocking first value behind long forms.
- **Action-Oriented Dashboard (`/app`):** Organized around *"What needs my attention?"* (pending clarifications, pending proposals/approvals) and *"What is being handled for me?"* (active work, ongoing responsibilities, completed deliverables).
- **Unified Request Lifecycle (`/app/requests/[id]`):** A single thread combining natural-language intake, file attachments, targeted clarification, inline interactive proposal (scope, inclusions/exclusions, time, price/quote, permissions, verification criteria), explicit approval gate, live progress timeline, and verified delivery.
- **Ongoing Responsibilities (`/app/responsibilities`):** Recurring operational contracts with explicit scope, schedule, permissions, status reports, and pause/resume/cancel controls.
- **Founder / Team Escalation Console (`/founder`):** Full context, conversation history, attachments, quotation preparation, progress updates, and final outcome recording.

---

## 2. How Each Stage Connects to the Next

1. **Discovery → Onboarding:** Visitor understands the outcome model and signs up with minimal fields.
2. **Onboarding → Request Intake:** Customer lands in `/app` with the mascot guiding them to state their outcome in plain language (with optional file attachments).
3. **Intake → Clarification → Capability Assessment:** The system interprets intent (information, deliverable, action, service, or ongoing responsibility), asks only missing questions, and classifies against the **Capability Registry** (`A`, `B`, or `C`).
4. **Assessment → Proposal & Commercial Terms:**
   - **Category A / B:** Generates a structured proposal with inclusions, exclusions, deliverables, verification criteria, estimated time, permissions, and separate `quotation_status`, `approval_status`, and `payment_status`.
   - **Category C:** Communicates the boundary honestly and closes without false promises.
5. **Proposal → Approval Gate → Execution / Escalation:**
   - Customer can **Approve**, **Request Changes**, **Ask Questions**, or **Decline**.
   - **Category A** enters bounded execution only after `approval_status === 'approved'`.
   - **Category B** routes to the Founder Escalation Inbox with full context.
6. **Execution → Verification → Delivery (or Ongoing):**
   - Outputs are checked against explicit `verification_criteria` before transitioning to `completed`.
   - Ongoing needs can be established as recurring responsibilities with standing, revocable permissions.

---

## 3. What Happens Behind the Scenes

- **Separation of Intent Plane vs. Execution Plane:** AI interprets requests, drafts proposals, and executes bounded capability steps—but **deterministic TypeScript state-machine rules** (`src/lib/domain/state-machine.ts`) enforce capability boundaries, approval gates, and audit logging.
- **Structured Context Extraction:** Conversation messages update a structured `structured_context` JSON object so critical constraints, deadlines, and attachment references are never lost in chat history.
- **Immutable Audit Trail:** Every request creation, clarification, proposal, change request, approval, escalation, quotation, execution run, and verification check is logged in `audit_logs`.
- **Tenant Isolation:** PostgreSQL Row Level Security (RLS) isolates customer and organization records; only authenticated owners or staff (`founder` / `operator`) can access a request.

---

## 4. What the Customer Sees

- **One consistent character:** `MascotGuide` reflects the current state (`intake`, `clarifying`, `proposed`, `executing`, `verifying`, `completed`, `escalated`, `unsupported`, `failed`, `ongoing`) with playful, intelligent, trustworthy copy—never obstructing primary controls.
- **Clear Timeline & Ownership:** A visual progress timeline showing exactly where the request stands and who owns the next step (*"Awaiting your approval"*, *"Team reviewing"*, *"Verification in progress"*).
- **Transparent Proposals:** Explicit inclusions, exclusions, permissions, turnaround, and commercial terms before any consequential action runs.
- **Honest Verification & Limitations:** Deliverables include verification check results and clearly label any limitations or simulations.

---

## 5. Appropriate Technologies & Architectural Patterns

- **Next.js (App Router) + TypeScript:** Unified full-stack monolith—fast to iterate, easy for a solo founder to maintain.
- **Supabase (Auth + PostgreSQL + RLS):** Handles authentication, relational state, tenant isolation, and future storage/realtime without custom infra.
- **Bounded Capability Modules (`src/lib/capabilities/`):** Each capability declares inputs, permissions, steps, failure conditions, and verification rules—avoiding brittle, open-ended agent loops.
- **Central Brand Layer (`src/config/brand.ts`):** Decouples company name, mascot identity, and voice lines from product logic.

---

## 6. V1 Scope vs. What Safely Waits

| Included in V1 | Deferred to V2+ |
| :--- | :--- |
| Full 13-stage Request-to-Outcome spine | Payment gateway integration (Stripe/regional providers) |
| Personal & Business organization profiles (multi-org schema ready) | Multi-operator team assignment & SLA queues |
| File attachment context ingestion (text/metadata) | External OAuth credential vault & third-party webhooks |
| Inline proposal + Approve / Request Changes / Decline | Automated cron/background job runner (Temporal/Inngest) |
| Explicit verification checks & audit log | Final company name, custom mascot illustrations & motion |
| Founder escalation inbox + quotation + outcome recording | Email/SMS/WhatsApp notification adapters |

---

## 7. Risks, Limitations & Unresolved Decisions

- **First Live Capability Selection:** One commercial Category A operational service (e.g., Lead & Enquiry Management) still awaits formal founder selection before wiring external integrations.
- **AI Provider Dependency:** Live classification and execution require `OPENAI_API_KEY`; without it, the system honestly routes to human-assisted review rather than fabricating AI responses.
- **Brand & Mascot Finalization:** `Pleroma` and `Companion` remain configurable placeholders until founder naming and character design are finalized.
