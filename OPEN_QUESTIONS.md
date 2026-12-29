# Pleroma — Open Questions

> **Status:** Living Document  
> **Purpose:** Track unresolved decisions, assumptions requiring validation, and questions that can safely wait—so nothing is silently assumed during implementation.

---

## 1. Critical Decisions Needed Before Building the First Workflow

1. **First Category A Capabilities:** What are the first 1–2 concrete tasks/workflows Pleroma should execute independently end-to-end? (Needs to be small enough to build reliably, yet valuable enough to test with real customers.)
2. **Initial Customer Interface:** Where will the first customers interact with Pleroma?
   - Dedicated web app?
   - Existing messaging channel (e.g., WhatsApp, Slack, Email)?
3. **Founder Escalation Channel (Category B):** How should human-assisted requests reach you initially (e.g., internal admin queue in the app, email/Slack notification, booking link)?
4. **Pricing & Payment in v1:** For the initial build, are we charging customers directly inside the product (e.g., Stripe checkout/quotes), handling billing manually/off-platform during early validation, or running a free/pilot phase first?

---

## 2. Assumptions Requiring Validation

- **Clarification tolerance:** Customers will answer a small number of targeted follow-up questions in natural language rather than expecting zero-question magic or wanting a traditional form.
- **Approval UX:** Customers will review and explicitly approve a structured proposal (approach, time, cost, permissions) before execution begins.
- **Hybrid trust:** Customers will accept a service that honestly routes some requests to human assistance rather than claiming 100% AI automation.

---

## 3. Technical & Security Questions (To Resolve During Initial Architecture)

- **Tech stack preference:** Do you have a preferred stack (e.g., TypeScript/Next.js + Python/Node backend, database preference, hosting/cloud preference), or should I propose the cleanest pragmatic stack?
- **Auth & Customer Accounts:** Email/password, magic links, OAuth, or guest-to-account flow?
- **External Integrations & Permissions:** Which third-party APIs/tools are needed for the first Category A workflow(s), and how will customer credentials/OAuth tokens be scoped and stored?

---

## 4. Decisions That Can Safely Wait

- Final mascot name, visual design, illustration assets, and full brand guide.
- Multi-region / multi-language localization and country-specific compliance.
- Specialist team routing, multi-operator queues, and complex SLA tiers (founder-only escalation is sufficient for v1).
- Self-serve ongoing/recurring subscription billing automation (can follow after one-off outcome delivery is proven).
