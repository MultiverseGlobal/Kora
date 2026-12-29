# Pleroma — Service Model

> **Status:** Foundation Document  
> **Note:** Defines the end-to-end service lifecycle, capability classification, and delivery paths. Specific implementation choices (channels, pricing, initial workflows) are tracked in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md).

---

## 1. Request Intake & Interpretation

1. **Reception:** A customer submits a request in natural language (one-time or recurring).
2. **Interpretation:** Pleroma extracts:
   - Desired outcome and success criteria.
   - Relevant constraints (deadlines, budget, preferences, context).
   - Missing information needed to scope the work.
3. **Targeted Clarification:** Pleroma asks only the minimum follow-up questions required to move from ambiguity to an actionable plan.

---

## 2. Capability Assessment

Every request is classified into one of three execution categories:

### Category A: Independently Executable
- Pleroma has the required tools, integrations, permissions, and reliability to complete the request autonomously.
- Pleroma proposes the plan, time estimate, cost, and required permissions, then executes upon approval.

### Category B: Human-Assisted
- Pleroma can help structure, prepare, or coordinate the work, but human expertise, judgment, or intervention is required to complete it reliably.
- **Initial phase:** Pleroma recommends that the customer speak with the company (initially the founder).
- **Future phase:** Can expand into specialist teams, paid assistance tiers, managed queues, and structured human-in-the-loop workflows.

### Category C: Currently Unsupported
- Pleroma cannot reliably deliver the requested outcome today (neither autonomously nor via available human-assisted capacity).
- Pleroma states this clearly and honestly—without pretending to complete the task or promising unbuilt capabilities.

---

## 3. Pre-Execution Proposal & Approval

Before executing consequential work (Category A or B), Pleroma presents:
- **Proposed approach:** What will be done and how.
- **Estimated time:** Expected turnaround or schedule.
- **Cost:** Transparent pricing or estimate (once commercial model is defined).
- **Required permissions & resources:** Exact access, credentials, or inputs needed from the customer.

Execution proceeds only after required customer approval is granted.

---

## 4. Service Relationships: One-Off vs. Ongoing

Pleroma supports two relationship modes:
- **One-time requests:** Bounded tasks with a clear start, execution, verification, and completion.
- **Ongoing services & recurring responsibilities:** Continuous or scheduled outcomes (e.g., recurring operational tasks, monitoring, periodic reporting) with ongoing state, standing permissions (revocable), and periodic verification.

---

## 5. Execution, Verification & Delivery

1. **Execution:** Work is performed using appropriate tools, integrations, and/or human assistance.
2. **Progress updates:** Long-running or multi-step tasks emit clear status updates so the customer is never left guessing.
3. **Verification:** Before marking a request complete, Pleroma verifies the output against the agreed outcome and acceptance criteria—never assuming a tool call or step succeeded silently.
4. **Delivery:** Pleroma delivers the final result with an explicit completion status (e.g., completed & verified, partially completed with details, or blocked/escalated).
