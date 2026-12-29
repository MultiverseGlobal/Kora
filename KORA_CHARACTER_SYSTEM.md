# KORA CHARACTER BEHAVIOUR, ANIMATION AND INTERACTION SYSTEM

## 1. Visual Implementation & Rigging Evaluation

| Approach | Visual Quality | Expressiveness | Performance | Mobile & Web | Workflow Fit | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Vector Rig (SVG + Motion)** | Crisp at all sizes (30px–240px) | High (layered limbs, eyes, ears, rotation, opacity) | Excellent (<5KB, GPU transforms) | Native everywhere, zero runtime download | Pure TypeScript/React, instant iteration | **Selected for V1** |
| **Rive (.riv state machine)** | Very high | Very high | Good (~50KB WASM) | Requires Rive asset pipeline | Needs dedicated Rive artist | **Phase 2 upgrade path** |
| **Real-time 3D (Three.js/Spline)** | High | Medium–High | Heavy (MBs, battery drain) | Risky on low-end mobile | Slow iteration, layout risk | **Not recommended** |

**Decision:** Build Kora's V1 rig as a **layered, state-driven Vector Rig (`SVG + motion/react`)** driven by a deterministic **Contextual Behaviour Engine**. Every expression, gesture, and visibility mode is parameterized so a Rive state machine can drop in later without changing application events.

---

## 2. Character Rig Specification

Kora's anatomy is organized into independent transformable layers:
- **`shadow`**: Ground ellipse; scales subtly with breathing/celebration.
- **`head_group`**: Ear tufts, rounded head silhouette, blush/cheek accents. Supports `tilt` (`-8deg` to `+8deg`), `bob` (`y`), and `turn_away` (horizontal scale/shift + back-of-head/ear-tuft view).
- **`eyes_group`**: Left/right sclera, cursor-tracking pupils, eyelids (blink, focused squint, happy arc, concerned slant).
- **`mouth_group`**: Neutral smile, curious `o`, thoughtful flat/line, happy open smile, concerned curve.
- **`limbs_group`**: Left & right paws/hands capable of `rest`, `wave`, `present`, `point`, `cover_eyes` (raised over eyes for strict privacy), and `celebrate`.

---

## 3. Reusable Taxonomy (Base States, Expressions & Gestures)

### Base States (10)
`idle` | `attentive` | `thinking` | `focused` | `waiting` | `discreet` | `concerned` | `celebrating` | `resting` | `away`

### Expressions (9)
`neutral` | `happy` | `curious` | `thoughtful` | `focused` | `surprised` | `concerned` | `reassuring` | `playful`

### Gestures (12)
`wave` | `head_tilt` | `turn_away` | `cover_eyes` | `peek` | `point` | `present` | `nod` | `stretch` | `celebrate` | `rest` | `look_around`

---

## 4. Visibility Modes

| Mode | Size | Where Used |
| :--- | :--- | :--- |
| **`full`** | 96–120px | Welcome, onboarding, major milestones, selected empty states |
| **`contextual`** | 64–84px | Workspace intake, clarification, proposals, execution, delivery |
| **`compact`** | 30–56px | Header mark, inline status acknowledgements, notifications |
| **`discreet`** | 56–72px | Sensitive inputs, passwords, API keys, billing, security settings |
| **`hidden`** | 0px | Focused reading/writing when user minimizes or prefers distraction-free mode |

---

## 5. Privacy Behaviour Family (Critical Rule)

Kora's privacy behaviour is a visual expression of respect—**never a substitute for real security** (masking, secret exclusion from AI context/logs, and server-side auth).

| Sensitivity Tier | Examples | Kora Behaviour | Peeking Allowed? |
| :--- | :--- | :--- | :--- |
| **Ordinary Personal** | Phone, address, birth date | `turn_away` (polite turn) | Optional subtle `peek` only if benign |
| **High Sensitivity** | Financial details, IDs, private docs | `turn_away` + `discreet` waiting pose | **No** |
| **Secrets & Credentials** | Passwords, API keys, tokens, OTPs | `cover_eyes` + `turn_away` (`discreet`) | **Strictly No Peeking** |

---

## 6. Application Event → Behaviour Mapping & Priority Rules

Higher priority **always overrides** lower priority. Lower-priority `idle` animations **never** interrupt `privacy` or `critical_error`.

| Event | Priority | Base State | Expression | Gesture | Mode |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `sensitive_field_focused` | **100 (Critical)** | `discreet` | `neutral` | `cover_eyes` | `discreet` |
| `verification_failed` / `execution_blocked` | **90 (High)** | `concerned` | `concerned` | `rest` | `contextual` |
| `permission_revoked` | **85 (High)** | `resting` | `neutral` | `turn_away` | `discreet` |
| `customer_decision_required` / `proposal_ready` | **75 (Medium-High)** | `attentive` | `reassuring` | `present` | `contextual` |
| `delivery_accepted` / `verification_passed` | **70 (Medium-High)** | `celebrating` | `happy` | `celebrate` | `contextual` |
| `deliverable_ready` | **65** | `celebrating` | `playful` | `present` | `contextual` |
| `execution_started` / `verification_started` | **60** | `focused` | `focused` | `nod` | `contextual` |
| `clarification_requested` | **55** | `thinking` | `curious` | `head_tilt` | `contextual` |
| `request_submitted` / `request_understood` | **50** | `attentive` | `thoughtful` | `nod` | `contextual` |
| `proposal_approved` | **50** | `attentive` | `reassuring` | `nod` | `contextual` |
| `proposal_declined` / `responsibility_paused` | **45** | `resting` | `reassuring` | `rest` | `compact` |
| `user_session_started` | **40** | `attentive` | `warm/happy` | `wave` | `full` |
| `sensitive_field_blurred` | **30** | `idle` | `neutral` | `rest` | `contextual` |
| `idle` (default) | **10 (Low)** | `idle` | `neutral` | `look_around` | `contextual` |

---

## 7. Accessibility, Performance & Sound Guidelines

- **Reduced Motion:** When `prefers-reduced-motion: reduce` is enabled, continuous breathing/floating loops are disabled, transitions become instantaneous opacity/pose swaps, and status text always conveys the exact state.
- **Zero Layout Shift:** `KoraCharacter` reserves fixed `width`/`height` dimensions and never blocks inputs or overlaps interactive controls.
- **Sound Design (Optional / Phase 2):** Disabled/muted by default, never plays during sensitive inputs or errors, and is never required to understand state.
