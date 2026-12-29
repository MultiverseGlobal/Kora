# Pleroma — Product Requirements

> **Status:** Foundation Document  
> **Note:** Translates Pleroma's vision and service model into core capabilities, user journeys, functional/non-functional requirements, and initial priorities. Clearly separates **Established Requirements** from **Proposed Initial Scope**.

---

## 1. Core Product Capabilities (Established)

Pleroma must provide:
1. **Natural-Language Request Intake:** A conversational interface where customers describe desired outcomes.
2. **Clarification & Scoping Engine:** Minimal, targeted follow-up questioning to resolve ambiguity.
3. **Capability Classifier (A / B / C):** Honest classification into Independently Executable, Human-Assisted, or Currently Unsupported.
4. **Proposal & Approval Flow:** Clear presentation of approach, time estimate, cost, and required permissions prior to execution.
5. **Execution & Integration Layer:** Tool/workflow execution for Category A tasks, with progress tracking.
6. **Human Handoff & Escalation:** Seamless routing to human assistance (initially the founder) for Category B tasks or exceptions.
7. **Verification & Delivery:** Explicit verification checks and clear completion status reporting.
8. **Ongoing / Recurring Support:** Ability to manage both one-time requests and recurring service relationships.
9. **Central Brand & Mascot System:** A configurable brand layer (`src/config/brand.ts`) and mascot component (`MascotGuide`) with expressive states across all lifecycle moments—allowing the working name (`Pleroma`) and placeholder character to be replaced cleanly once finalized.

---

## 2. Core User Journeys

### Journey 1: One-Time Independently Executable Outcome (Category A)
1. Customer describes need in natural language.
2. Pleroma asks 1–3 targeted questions (only if needed).
3. Pleroma presents proposed plan, estimated time, cost, and required permissions.
4. Customer approves.
5. Pleroma executes, sends progress updates if long-running, verifies the result, and delivers the outcome with clear completion status.

### Journey 2: Human-Assisted Request (Category B)
1. Customer describes need.
2. Pleroma clarifies enough to understand the goal and recognizes human judgment/expertise is needed.
3. Pleroma honestly explains what it can prepare vs. why human assistance is needed, and recommends speaking with the company (initially the founder).
4. Customer opts in; Pleroma passes structured context to the human operator.

### Journey 3: Unsupported Request (Category C)
1. Customer describes need.
2. Pleroma determines it cannot reliably deliver the outcome today.
3. Pleroma declines honestly without faking capability or promising unbuilt features.

### Journey 4: Ongoing / Recurring Service
1. Customer sets up or transitions a request into an ongoing responsibility.
2. Pleroma tracks schedule/triggers, standing permissions, and recurring verification, reporting outcomes periodically.

---

## 3. Functional Requirements

- **FR-1 (Conversation & State):** Persist request threads, clarifications, proposals, approvals, execution logs, and final outcomes.
- **FR-2 (Capability Registry):** Maintain a structured definition of supported capabilities, required inputs, required permissions, and verification rules so classification is grounded in real system capabilities—not LLM guesswork.
- **FR-3 (Approval Gates):** Enforce a hard gate before any external write, spend, or permissioned action without explicit customer approval.
- **FR-4 (Async Progress):** Support tasks that take longer than a single request/response cycle, with status visibility.
- **FR-5 (Verification):** Run explicit post-execution checks before transitioning a task to `completed`.
- **FR-6 (Escalation Queue):** Capture Category B requests and failed tasks in an operator-visible queue/inbox for founder follow-up.

---

## 4. Non-Functional Requirements

- **Security & Privacy by Design:**
  - Strict tenant/customer data isolation.
  - Encrypted storage for secrets, tokens, and customer credentials; least-privilege scoping.
  - Immutable audit log of proposals, approvals, tool invocations, and outcomes.
- **Reliability & Honesty:**
  - Idempotent/safe retries where possible; explicit failure states when not.
  - Zero silent failures or hallucinated completion claims.
- **Extensibility:**
  - Horizontal core architecture (request → scope → approve → execute → verify → deliver) decoupled from specific domain workflows so new capabilities can be added without rewriting the platform.

---

## 5. Initial Implementation Priorities (Proposed — Pending Founder Confirmation)

To avoid building a speculative mega-platform while preserving the horizontal core:
1. **Priority 1 — Core Request-to-Outcome Spine:** Conversational intake, capability classification (A/B/C), structured proposal/approval, audit trail, and founder escalation queue.
2. **Priority 2 — First 1–2 Concrete Category A Capabilities:** A small, reliable set of end-to-end automated workflows to prove the loop with real customers.
3. **Priority 3 — Ongoing/Recurring Scheduling & Permission Management:** Add after the one-time outcome loop is proven end-to-end.
