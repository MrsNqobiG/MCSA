# Men's Conference SA — Build & Platform Plan

**Version 1 · 3 September 2026 · 22 days to deadline (25 Sept, 23:59 SAST) · target submission 23 Sept**

Supersedes section D of the Competition Audit. Incorporates the PWA-core / WhatsApp-channel decision.

---

## Limitations first

- **Effort estimates are judgment, not measurement.** I have not seen your codebase or your velocity. Day counts assume one focused builder and should be re-priced by whoever is building. Treat the *ordering* as the durable content and the *durations* as provisional.
- **The scoring rubric is unseen.** Build priorities are inferred from the competition's public framing and its device/diagnostics partner list, not from a rubric.
- **WhatsApp Business API terms change.** Messaging-window rules, template approval and per-conversation pricing should be verified against current Meta documentation before committing to the channel work in Phase 4.
- **Regulatory statements are reasoned readings, not legal advice.**

---

# PART 1 — PLATFORM ARCHITECTURE

## The boundary rule

> **Meta learns that a man is interested in MCSA. Meta never learns anything about his mental state, his identity inside the platform, or his crisis.**

Everything below follows from that one sentence, and it is the sentence to put in front of a clinical panel.

## The non-linkage decision (new — belongs in the Master Decision Record)

**There is no join key between the WhatsApp channel and the PWA identity.**

The install link is generic and identical for every user. It carries no token, no referral code, no per-user parameter. That means you cannot — even accidentally, even later, even if you wanted to — associate a phone number with a pseudonymous account.

This costs you real things, and you should accept the cost knowingly:

- No attribution analytics (you won't know which WhatsApp conversations converted to installs)
- No personalised re-engagement (only broadcast, never "you haven't checked in")
- No cross-channel continuity (a man starting on WhatsApp starts fresh in the PWA)

**Why it's worth it:** a tokenised deep link would reconstitute exactly the identified dataset your four-store architecture exists to prevent. It would put a phone-number-to-mental-health-account mapping in your system, which is the single record most damaging to hold and the one an ethics committee would object to hardest. Deliberate non-linkage is a stronger claim than careful linkage, and it is trivially auditable — there is no join column to inspect.

## What crosses the boundary

| Direction | Permitted on WhatsApp | Never on WhatsApp |
|---|---|---|
| Inbound | Fixed-menu selections from a generic menu; "what is this"; event RSVPs | Free-text disclosure, mood, crisis language, any health information |
| Outbound | What MCSA is; generic install link; public event notices; public directory URLs; crisis numbers in every footer | Anything user-specific, any clinical content, any response to a disclosure |
| Stored by MCSA | Nothing keyed to a PWA identity. Opt-in/opt-out state only, in a channel-only store | Any record joinable to operational, clinical, or analytics stores |

## Crisis on WhatsApp is push, never pull

A man should never have to *ask* the WhatsApp bot for help to get a crisis number, because the asking is itself sensitive and it lands on Meta's servers.

**Every outbound WhatsApp message carries the crisis numbers in a static footer.** No intake, no triage, no conversation. If inbound text appears to indicate distress, the bot's only response is the static crisis block plus the install link — it does not acknowledge, engage, assess, or route. That's a deliberately dumb bot, and dumb is the correct safety property here.

## The five stores

Your existing four, plus one new one, kept deliberately isolated:

1. Identified operational
2. Clinical (field-level encrypted)
3. De-identified analytics
4. Append-only hash-chained audit
5. **Channel state (new)** — WhatsApp opt-in/opt-out and broadcast list only. No foreign keys to stores 1–4. Physically separate. Deletable in isolation.

## Where each capability lives

| Capability | Home | Why |
|---|---|---|
| Offline crisis card | PWA, cached | Works on zero data, JS disabled |
| Crisis call-out | Native dialler, click-to-call | No content through any platform |
| Triage capture + Tier-1 broadcast | PWA + backend, af-south-1 | Health data, s72, needs proactive dispatch |
| Expert claim / timeout fallback | PWA + backend | Latency and reliability under your control |
| Free-resource directory | PWA, cached; public read-only mirror on the web | Cacheable, no auth needed to read |
| Practitioner directory + outcome instrumentation | PWA + backend | Clinical data |
| Peer feed, rooms, DMs | PWA | Moderation requires visibility |
| Discovery, install, event notices | WhatsApp | Reach, zero install friction |

---

# PART 2 — BUILD PLAN

## Phase 0 — Gates (3–6 Sept, 3 days, mostly non-build)

Nothing downstream is safe until these land.

1. Written eligibility confirmation from organisers — multi-entry rule and whether a lecturer-attached spin-out qualifies
2. Read the Pre-Application Guidelines PDF; re-plan against the actual rubric
3. Decide minors: 18+ for the entry, or keep 16–17 and submit ethics now
4. Decide the eligibility fallback (SMME registration) and start it if needed
5. Scaffold: repo, af-south-1 environment, five store schemas as empty migrations

**Parallel, non-blocking:** request the SADAG letter of support; open clinical-advisor conversations.

## Phase 1 — Crisis spine (7–14 Sept, 8 days) — *the entry lives or dies here*

| # | Unit | Est. |
|---|---|---|
| 1.1 | Offline crisis card — sub-50KB, JS-off, click-to-call, service worker cache-first | 1.5d |
| 1.2 | "I need help now" always-visible entry point, ≤3 taps from anywhere | 0.5d |
| 1.3 | Axis A/B triage capture — structured, no free-text classification | 1.5d |
| 1.4 | Tier-1 broadcast to on-call roster, first-to-claim, timeout fallback to backup | 2.5d |
| 1.5 | Expert-side claim view (second device for the demo) | 1d |
| 1.6 | Audit log writing on every crisis event, hash-chained | 1d |

**Definition of done:** a real cheap Android on an empty prepaid balance reaches a named human in under three taps, and every step is in the audit log.

## Phase 2 — Directory + pilot (15–19 Sept, 5 days)

| # | Unit | Est. |
|---|---|---|
| 2.1 | Resource schema with provenance and verified-on dates | 0.5d |
| 2.2 | Verified core loaded — crisis tier plus 3–4 domains, ~50–80 entries, every number dialled | 1d build + ~10h calling |
| 2.3 | Directory UI: filter by province, language, cost, walk-in; freshness visible | 1.5d |
| 2.4 | "Did this help?" signal, trust-weighted, **crisis tier flags for human review only** | 1d |
| 2.5 | One verification pilot cycle run; mismatch rate recorded | 1d (parallel) |
| 2.6 | Micro-pilot: 10–20 men, real phones, structured observation | 2d (parallel) |

## Phase 3 — Practitioner layer + evidence (19–21 Sept, 2.5 days)

| # | Unit | Est. |
|---|---|---|
| 3.1 | Practitioner structured disclosure (modality, languages, cost, availability, gender, faith) | 1d |
| 3.2 | Practical matching — language, province, cost, availability. No personality, no profiling | 0.5d |
| 3.3 | Outcome instrumentation stubs: presenting concern at intake, follow-up hooks, per-practitioner domain schema | 1d |

Matching is presented as **designed and instrumented, pre-data** — with the Constantino RCT as the mechanism and an honest statement that no matching signal exists yet.

## Phase 4 — Channel + submission (21–23 Sept, 2.5 days)

| # | Unit | Est. |
|---|---|---|
| 4.1 | WhatsApp front door — fixed menu, generic install link, static crisis footer, no state | 1d **(cuttable — see below)** |
| 4.2 | Demo video on a real three-year-old Android, empty balance | 0.5d |
| 4.3 | Home feed + one room from existing mockup, demo-data banner | 0.5d |
| 4.4 | Submission pack assembly | 0.5d |

**Submit 23 Sept.** Two days of buffer before the portal deadline is not optional — deadline-night portal failures are common and unappealable.

## The cut list — decided in advance, not under pressure

Cut in this order if time runs short:

1. **4.1 WhatsApp front door.** It is an acquisition feature, not a scoring feature. Ship it as documented architecture with the boundary rule and non-linkage decision written up. A panel scores the architecture; it does not score a working bot.
2. 4.3 feed and room — wireframes instead
3. 3.3 outcome instrumentation — schema only, no hooks
4. 2.4 community signal — protocol documented, not built

**Never cut:** 1.1, 1.2, 1.4, 2.2. Those four are the entry.

## What is explicitly not built for the competition

Rooms beyond one, DMs, courses, avatar system, notifications, settings depth, Tier 2/3 screens, production encryption hardening, the assisted-admission request. All are wireframes or architecture documents. The Data Lifecycle already justifies each design; the prototype demonstrates separation, not production hardening.

---

# PART 3 — RISKS

| Risk | Detection | Response |
|---|---|---|
| Eligibility fails | Phase 0 answer | SMME route, or stand down before spending 20 days |
| Crisis spine slips past 14 Sept | Daily check on 1.4 | Cut Phase 3 entirely; spine plus directory is still a strong entry |
| Directory numbers found dead by a judge | Spot-dial your own list before submitting | Verified-on dates already frame this honestly; never claim national coverage |
| Micro-pilot returns bad results | It will return *something* bad | Report it. Honest negative findings at TRL 5 read as rigour, not failure |
| WhatsApp API approval delays | Meta review timelines | 4.1 is cuttable by design; do not let it block anything |

---

## Decisions required

1. Minors — 18+ for the entry, or keep and submit ethics now?
2. Eligibility fallback — register an SMME in parallel?
3. Accept non-linkage, including the loss of attribution analytics?
4. Who dials the ~80 numbers, and who runs the micro-pilot?
5. Is the 8-day crisis-spine estimate realistic against your actual velocity?

---

*Certificate strength: the architecture and ordering are reasoned from the project documents and the audit findings. Effort estimates are judgment and unverified. The rubric this plan optimises for has not been seen.*
