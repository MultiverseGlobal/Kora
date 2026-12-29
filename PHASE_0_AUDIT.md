# Phase 0: Repository Audit, System Reconciliation & Acceptance Plan

> **Working Project Name:** `Pleroma` (brand/mascot config currently uses `Kora`, configurable in `src/config/brand.ts`)  
> **Purpose:** Reconciles all existing foundation documents with the current codebase and defines the phase-by-phase verification baseline.

---

## 1. Repository & Documentation Audit (Verified)

### Foundation & Strategy Docs
- `VISION.md`, `PRODUCT_PHILOSOPHY.md`, `SERVICE_MODEL.md`, `OPERATING_MODEL.md`, `PRODUCT_REQUIREMENTS.md`, `OPEN_QUESTIONS.md`
- `BRAND_IDENTITY.md` (updated with the 4-layer emotional promise: Relief, Confidence, Freedom, Satisfaction; *Kora* as mascot; company name kept configurable)
- `RESEARCH_AND_ARCHITECTURE.md`, `MASTER_BLUEPRINT.md` (Foundable, Polsia, Duolingo/Duo competitive synthesis, 10-stage journey, 13-module architecture)

### Implemented Codebase (`src/` + `supabase/`)
- **Database Schema:** `supabase/migrations/0001_initial_schema.sql` (profiles, organizations, organization_members, capabilities, requests, request_messages, proposals, execution_runs, escalations, responsibilities, notifications, audit_logs, request_events, connections, enquiries — with RLS).
- **Domain & Execution Core:**
  - `src/types/domain.ts`, `src/lib/domain/state-machine.ts`, `src/lib/capabilities/registry.ts`
  - `src/lib/ai/client.ts`, `src/lib/domain/classifier.ts`, `src/lib/execution/runner.ts`
  - `src/lib/integrations/email.ts` (Resend outbound email connector)
  - `src/lib/store/repository.ts` & `src/lib/auth/session.ts` (Supabase + Local Demo Mode)
- **Customer & Operator Interfaces:**
  - Public: `/`, `/login`, `/signup`, `/onboarding`, `/e/[customerId]`
  - Workspace (`AppShell` sidebar + `CommandPalette`): `/app`, `/app/enquiries`, `/app/decisions`, `/app/responsibilities`, `/app/activity`, `/app/connections`, `/app/settings`, `/app/requests/[id]`
  - Founder Console: `/founder`

---

## 2. Reconciled 12-Stage Lifecycle Mapping

| Stage | Current Implementation | Gap / Next Phase |
| :--- | :--- | :--- |
| **1. Discover** | `/` (`LandingPlayground`, `KoraCharacter`) | Add FAQ & pricing-approach clarity in Phase 6 |
| **2. Request** | `/app` composer + file attachment preview | Save-as-draft incomplete requests in Phase 3 |
| **3. Understand** | `src/lib/domain/classifier.ts` (OpenAI or honest fallback) | Persist extracted structured fields cleanly |
| **4. Clarify** | `/app/requests/[id]` conversational thread | Add structured choice chips for common answers |
| **5. Assess** | `CAPABILITY_REGISTRY` (`A` / `B` / `C`) | Expand live capabilities only as validated |
| **6. Propose** | `proposals` with included/excluded, time, permissions, terms | Multi-version proposal diffing in Phase 3 |
| **7. Approve** | `/api/requests/[id]/approve` (`approve` / `request_changes` / `reject`) | Separate proposal agreement vs. per-action auth |
| **8. Execute** | `runner.ts` (Category A) & `/founder` (Category B) | Durable background worker (Inngest/Trigger.dev) in Phase 4 |
| **9. Decisions** | `/app/decisions` + `/app/enquiries` reply approval | Unify all mid-execution decisions into `/app/decisions` |
| **10. Verify** | `verificationChecks` in `execution_runs` | Add customer **Accept / Request Correction** action on `/app/requests/[id]` |
| **11. Deliver** | Deliverable card + verification summary | Exportable Markdown/PDF in Phase 6 |
| **12. Continue** | `engagementType` (`task` / `project` / `responsibility`) + `/app/responsibilities` | Automated cron scheduling in Phase 5 |

---

## 3. Phase-by-Phase Readiness & Remaining Gaps

- **Phase 0 (Audit & Research):** Complete.
- **Phase 1 (Brand, Kora, Design System & IA):** Complete (`KoraCharacter`, `MascotGuide`, `AppShell`, `CommandPalette`, `#F9F8F5` design language).
- **Phase 2 (First Complete Customer Journey):** Implemented end-to-end (`signup → onboarding → request → clarify → propose → approve → execute/escalate → verify → deliver`).
  - *Small missing piece to add next:* Explicit **Accept Delivery / Request Correction** buttons on completed deliverables (`Stage 11`).
- **Phase 3–4 (Internal Ops, Live Connectors & Background Execution):** Enquiry intake + Resend email connector implemented; awaiting `.env.local` keys (`OPENAI_API_KEY`, `RESEND_API_KEY`, Supabase) and durable background worker.
- **Phase 5–6 (Projects, Milestones, Automated Schedules & Production Polish):** Schema supports `project` and `responsibility`; milestone UI, automated cron, and accessibility/load testing remain.

---

## 4. Acceptance Criteria Checklist (Baseline)

1. **Customer comprehension:** Visitor understands the outcome promise (*"Less to carry. More to accomplish."*) on `/` without technical jargon.
2. **Request integrity:** No consequential execution occurs before `approval_status === 'approved'` (`assertExecutionAllowed`).
3. **Capability honesty:** Unsupported (`C`) and unconfigured-AI requests are never faked as completed.
4. **Build & Type Safety:** `npm run typecheck` and `npm run build` pass with zero errors.
