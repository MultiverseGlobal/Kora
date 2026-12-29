# Master Research, Brand & Product Blueprint

> **Working Name:** `Pleroma` (temporary identifier; configurable via `src/config/brand.ts`)  
> **Scope:** Synthesizes competitive research, brand/naming/mascot direction, complete customer journey, information architecture, motion spec, service-delivery engine, and technical roadmap.

---

## Epistemic Labels Used in This Document
- **[VERIFIED RESEARCH]:** Observed directly in live product/design research or existing codebase.
- **[RECOMMENDATION]:** Reasoned product/design/architecture decision proposed for founder confirmation.
- **[ASSUMPTION]:** Hypothesis requiring real-customer validation.
- **[UNRESOLVED]:** Decision reserved for the founder.

---

## 1. Competitive Research & Foundable / Polsia Analysis

### Foundable (`foundable.com`) — [VERIFIED RESEARCH]
- **Positioning:** Autonomous AI employee ("Ted") for small businesses—building stores/websites, researching leads, drafting outreach, running ads, posting on social, and handling email/phone.
- **What it does well:** Single recognizable character ("Ted") as the delegation surface; clear stream of work; user-configurable manual approval before outputs go live; native payment/store connection (e.g., Whop).
- **Weaknesses & Gaps:** Heavily skewed toward "spin up a business/store" rather than serving both individuals and established professionals (lawyers, doctors, contractors, restaurants); blurs the line between autonomous AI and genuine capability limits; lacks explicit human-specialist fallback when AI hits nuance.

### Polsia (`polsia.com`) — [VERIFIED RESEARCH]
- **Evolution:** Launched as an autonomous AI "company builder" with continuous multi-hour/multi-day execution loops ("God Mode") and morning recap reports for founder approval, then shifted focus toward consumer personal AI assistants across WhatsApp, X, Instagram, and YouTube.
- **What it does well:** Proactive scheduled operations + concise recap/approval loops rather than forcing users to watch a chat window.
- **Weaknesses & Gaps:** "God Mode" continuous loops created unpredictability and cost/trust anxiety (credits + ad markups + rev-share); pivoting between B2B company-builder and consumer chat assistant diluted its core identity.

### Broader References — [VERIFIED RESEARCH]
- **Duolingo (Duo):** Proves a non-human mascot can anchor both product UX and global marketing using geometric simplicity, modular expression rigging (Rive state machines), and strict `prefers-reduced-motion` accessibility.
- **Linear / Stripe:** Proves high-craft interfaces rely on restrained typography, clear state hierarchy, deterministic action gates, and zero decorative clutter.

### Strategic Opportunity for Our Company — [RECOMMENDATION]
1. **Unified Individual + Business Outcome Platform:** Serve both personal and business outcomes equally through context-aware workspaces—not "store builder only" (Foundable) or "chat assistant only" (Polsia's pivot).
2. **Capability Honesty + Real Human Backup:** Explicit **Category A (Autonomous) / B (Human-Assisted) / C (Unsupported)** routing—never faking completion.
3. **3-Level Supervised Autonomy:** Start supervised-by-default (`Ask before acting`) and unlock `Work within my rules` and `Manage this responsibility` through granular, revocable permissions.

---

## 2. Product Positioning Proposal — [RECOMMENDATION]

> **"Tell us what needs to be done. We'll understand it, work out how to get it done, and deliver the result."**

- **Category:** Outcome-Driven Service Platform (software experience + bounded automation + human specialists).
- **Not:** A ChatGPT wrapper, DIY workflow builder, or freelancer marketplace.

---

## 3. Naming Territories & Curated Shortlist — [RECOMMENDATION / UNRESOLVED]

Evaluated against memorability, global pronunciation, breadth across personal & business services, mascot pairing, and freedom from "AI/bot/auto" clichés:

| Territory | Candidate | Strengths | Trade-offs |
| :--- | :--- | :--- | :--- |
| **1. Character-First Invented** | **Kora** *(Top Pick)* | 2 syllables, warm, globally pronounceable, natural in speech (*"Ask Kora"*) | Common short word; requires domain/trademark check |
| **2. Tactile / Action** | **Tala** | Friendly, rhythmic, works across cultures, pairs easily with a creature mascot | Slightly softer/consumer-leaning |
| **3. Conceptual / Craft** | **Looma** | Evokes weaving complex work into one result; distinct silhouette potential | Close to "Loom" in tech |
| **4. Invented / Enduring** | **Oryn** | Crisp, modern, broad enough for legal/medical/ops/personal | Slightly more abstract; mascot must supply warmth |
| **5. Grounded Noun** | **Harbor** | Signals safety, trust, and offloading burden | Less playful for a Duo-style mascot |

**Recommendation:** **Kora** (or **Tala**) if we want the company and mascot to feel inseparable; **Oryn** if we want a clean institutional parent name paired with a distinct mascot name. **[UNRESOLVED: Final founder choice]**

---

## 4. Mascot Concepts & Character System — [RECOMMENDATION / UNRESOLVED]

To avoid a generic robot or human avatar, three original non-human creature directions:
1. **The Geometric Sprite / Pebble Creature (Recommended):** Rounded, tactile, pebble-like creature with oversized expressive eyes and subtle antenna/ear tufts—scales cleanly from a `24px` favicon to a `400px` hero illustration and rigs cleanly in **Rive**.
2. **The Curious Owl/Fox Hybrid:** Sharp, intelligent, slightly cheeky silhouette; strong editorial personality, though closer to Duolingo's bird territory.
3. **The Origami / Paper Construct:** Morphs shape slightly per state (folded = waiting, open = delivering); very original, harder to read at tiny icon sizes.

**Core Mascot State Machine (13 States):**
`discovery` → `onboarding` → `intake` → `clarifying` → `proposed` → `approved` → `executing` → `verifying` → `completed` | `escalated` | `unsupported` | `failed` | `ongoing`.

---

## 5. Complete Customer Journey & Information Architecture — [RECOMMENDATION]

### Three Engagement Types
1. **Task (`task`):** Defined work completed once.
2. **Project (`project`):** Multi-stage work with multiple deliverables.
3. **Responsibility (`responsibility`):** Ongoing activity managed over time.

### Hybrid Workspace Information Architecture
Instead of a plain chat or chart-heavy dashboard, organize the customer workspace around **7 clear spaces**:
- **Home (`/app`):** Mascot greeting, direct outcome composer, items needing attention, and active work.
- **Work (`/app/work` / `/app/requests/[id]`):** Tasks & Projects with timeline, clarifications, proposals, and deliverables.
- **Responsibilities (`/app/responsibilities`):** Ongoing services with authority level, schedule, permissions, and pause/resume/cancel controls.
- **Decisions (`/app/decisions`):** Dedicated queue of pending approvals, clarifications, and scope/quote decisions.
- **Activity (`/app/activity`):** Chronological, human-readable execution and verification history.
- **Connections (`/app/connections`):** Connected accounts, granular permissions, financial limits, and revocation controls.
- **Account (`/app/settings`):** Personal/business mode, multi-org profiles, commercial/billing records, and security.

---

## 6. Motion & Interaction Specification — [RECOMMENDATION]

- **Engine:** `motion` (React) for UI transitions + **Rive** (`@rive-app/react-canvas`) once final character art is commissioned.
- **Timing:** Snappy mechanical deceleration (`180ms–240ms`, `cubic-bezier(0.16, 1, 0.3, 1)`), spring physics on mascot interactions (`stiffness: 420, damping: 22`).
- **Accessibility:** Mandatory `prefers-reduced-motion` support (`MotionConfig reducedMotion="user"`), never locking critical status or errors behind animation alone.
- **Honesty rule:** No fake progress bars; progress indicators reflect real persisted pipeline stages.

---

## 7. Service-Delivery & Technical Architecture — [VERIFIED / RECOMMENDATION]

- **Stack:** Next.js (App Router) + TypeScript + Supabase (Auth, PostgreSQL, RLS).
- **13-Module Architecture:** Identity/Orgs → Request Interpreter → Capability Registry → Feasibility/Quotation → Proposal/Approval Gate → Bounded Execution Orchestrator → Connectors → Human Escalation → Verification → Delivery → Recurring Scheduler → Granular Permissions & Audit Logs → Commercial Records.
- **Commercial Model:** Transparent breakdown separating `serviceFee`, `thirdPartyCosts`, `specialistFee`, `usageCost`, and `taxes`, with `quotation_status`, `approval_status`, and `payment_status` strictly decoupled. Supports global-ready manual/pilot billing in V1 before integrating regional processors.

---

## 8. Initial Capability Recommendation & Roadmap

- **Strongest First Live Capability [RECOMMENDATION]:** **Lead & Enquiry Management** (triage, qualification, drafted/approved responses, weekly digest). Solves high-frequency pain across industries, supports both one-off setup and ongoing responsibility, and requires only 1 inbound channel + LLM + approval-gated outbound email. **[UNRESOLVED: Founder sign-off]**
- **Phased Roadmap:**
  - **Phase 1 (Current):** Brand/mascot config, 3 engagement types, 3 authority levels, hybrid IA, proposal/approval/verification spine, founder console.
  - **Phase 2:** Select & wire first live Category A capability + real inbound/outbound connector.
  - **Phase 3–4:** Durable background worker (Inngest/Trigger.dev/Supabase Edge) for long-running & recurring responsibilities.
  - **Phase 5–6:** Capability expansion & earned Level 2/3 autonomy.
