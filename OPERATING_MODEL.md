# Pleroma — Operating Model

> **Status:** Foundation Document  
> **Note:** Defines internal responsibilities, boundaries, escalation, permissions, failure handling, and communication rules.

---

## 1. Internal Responsibilities

To own the customer experience without overpromising, Pleroma's internal operations are divided into four clear responsibilities:
1. **Intake & Scoping:** Understanding natural-language requests, asking minimal clarifying questions, and classifying capability (Category A, B, or C).
2. **Policy & Permission Governance:** Ensuring no unapproved action, unauthorized data access, or unpriced commitment occurs.
3. **Execution & Verification:** Running tools/workflows reliably, tracking long-running state, and verifying outcomes before delivery.
4. **Human Escalation & Service Delivery:** Routing Category B requests and edge-case failures to human operators (initially the founder) with full context so the customer does not have to repeat themselves.

---

## 2. Capability Boundaries

- **Strict honesty:** Pleroma must maintain an explicit registry/understanding of what it can execute independently vs. what requires human assistance vs. what is unsupported.
- **No silent fallbacks:** If an automated step fails or falls outside its reliable boundary, Pleroma must not fabricate results or mask the failure.
- **Progressive expansion:** New capabilities move from Category C → Category B (human-assisted) → Category A (independently executable) only after reliability and verification criteria are met.

---

## 3. Human Escalation

- **When escalation triggers:**
  - The request is classified as Category B (human-assisted).
  - Automated execution encounters an unexpected edge case, ambiguity, or verification failure.
  - A high-risk or irreversible action requires human review.
- **Initial operating reality:** Escalations route to the founder, who handles customer consultation, judgment calls, or manual delivery.
- **Handoff standard:** Escalations must include the original request, clarification history, attempted steps (if any), and the specific reason human assistance is needed.

---

## 4. Permissions, Approvals & Reversibility

- **Least privilege:** Request only the permissions and data strictly required for the approved task.
- **Explicit consent:** Customers must approve the scope, permissions, estimated time, and cost before external side effects occur.
- **Reversibility awareness:** Actions should be classified by impact (read-only, reversible write, irreversible/external side effect), with stricter approval gates for irreversible actions.
- **Revocability:** For ongoing/recurring services, customers must be able to inspect and revoke permissions at any time.

---

## 5. Failure Handling

When a task fails or cannot be verified:
1. **Contain:** Stop further side effects; attempt safe rollback/compensation if applicable.
2. **Diagnose:** Capture what succeeded, what failed, and why.
3. **Communicate:** Inform the customer clearly and honestly—never claim success.
4. **Recover or Escalate:** Offer a concrete next step (retry, adjust scope, or escalate to human assistance).

---

## 6. Customer Communication Standards

- **Clear & conversational:** Avoid technical jargon unless the customer asks for it.
- **Proactive updates:** For tasks that take time, communicate progress at meaningful milestones.
- **Unambiguous completion:** Every delivery must state clearly whether the outcome is complete, partial, or requires follow-up.
- **Consistent voice:** Communication should reflect Pleroma's emerging brand personality (intelligent, helpful, slightly cheeky, always trustworthy) without undermining clarity or seriousness on sensitive tasks.
