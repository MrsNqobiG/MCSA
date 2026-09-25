# Proposal — the staff-trust screens (ST1, ST2, ST3 page, ST4, ST6, ST7) · addendum rule 5: STOP for approval

*Staff-trust addendum v1, rule 5: "New screens not in the mock-up are proposed and approved before they are built … They follow the design system and the accessibility addendum's Block H." None of these screens exists in the mock-up. Each is a native staff page in the same idiom as `/expert`, `/review`, `/moderate` and `/verify`: plain voice (not kasi), help link first, one heading, labelled fields, targets ≥ 48 px, 320 px, server-side authorisation through `src/lib/server/authz.ts` (and so under `scripts/audit/staff-authz.mjs`). All copy below is `⟦COPY-UNREVIEWED⟧`. What is already BUILT and needs no screen decision: ST5 claim leases (ledger L53) and ST3's gate (L54).*

## ST1 — `/staff/watch` "What the system watches you for"

- **Generated, never typed:** built at request time from `config/monitor.v0.json` — the same generate-don't-type rule as the crisis card. Shows every detector that concerns **staff behaviour**: `decrypt_volume`, `justification_clustering`, `off_hours_privileged`, `claim_latency_drift` (the four whose inputs are staff actions). The net-health detectors are listed in a second, shorter section ("the system watches itself too") so nothing is hidden.
- **Per detector:** its plain name; what it reads (from the config's `reads`, e.g. "the reason you type is stored as a hash, never read"); its threshold, floor and human-set ceiling (AD4) as numbers; what happens when it fires ("an alert to a person; nothing is decided about you automatically"); "a person reviews every alert".
- **The guard:** `scripts/audit/staff-watch.mjs` fails the build if a detector in the config whose `reads` names an audit event type or claim timing is missing from the page's staff list (the page and the audit share one classifier function, so they cannot disagree).
- Open to every verified staff role, including a pending expert (so a professional can read it **before** he submits documents — SC1/SC2 link here).

## ST2 — `/staff/record` "My record"

- His **own** audit entries only: event type in plain words ("You viewed a ticket's content", "You opened the reports queue"), time, and the reason **he** typed. Ids are shown only where needed to tell two entries apart, as short ids; never a man's text, handle or anything from the clinical store.
- Server: one query on `audit.log` filtered by `actor = session.accountId` through a new narrow function in the audit module (read-only; the audit role already can SELECT). No route takes an account id as a parameter — there is nothing to change to see someone else's.
- **Tier-1 tests (with the screen):** staff A's session never returns staff B's entries through any route; the response contains no field from the clinical store; a member gets 403.
- Also lists AD3 containment events for his account if AD3 is ever built.

## ST3 — `/staff/rules` "Clinical rules" + a banner on every staff page

- Page: one row per rule set from `clinicalRules()` (already built): file, version, state (Signed / **Not signed** / **Changed since signing**), who signed and when. A line under the table: "A signature here is a clinician's recorded attestation, not cryptographic signing."
- Banner (demo mode only), on `/expert`, `/review`, `/moderate`, `/verify`, `/staff/*`: "These clinical rules are not signed by a clinician. This is a demo." — plain text in the existing demo-note style, not a colour-only signal.

## ST4 — a status strip on every staff page + `/staff/status`

- Strip: one line, from the net-health detectors' latest state (`monitor.alerts`, metadata only): "All clear" or the degraded items ("Roster: no one on call", "Audit writes are buffering (3 waiting)", "1 Tier-1 ticket returned to the queue in the last hour"). A change to degraded is announced through an assertive live region (H3); unchanged states are not re-announced.
- Page: the same items with their counts and times, and the open incidents (AD5) as counts. Never a ticket's content or a person.

## ST6 — practice shifts (`/staff/practice`)

- **Structural separation:** a new schema `practice` with its own login role `mcsa_pr`, holding `practice.tickets`, `practice.events` and `practice.log` (its own log, not the audit chain). The real `clinical` role, the monitor role and the queue code cannot read it (the `store-isolation` audit gains the pair checks), and the practice module cannot read `clinical`. A Tier-1 test proves a practice ticket never appears in, is claimed from, or is counted by the real queue or the monitor, and a real ticket never appears in practice.
- **Flow rehearsed:** receive, claim, justify, view, record progress, resolve — and a lapsed claim returning under ST5 — on synthetic tickets from the fault-injection seeds.
- A persistent **"PRACTICE — not a real person"** bar on every practice screen, as text and in the page title (screen readers hear it first).
- This is where the accessibility addendum's "a staff member using assistive technology completes a full shift" is tested.

## ST7 — exposure and breaks (config the operator sets)

- `config/staff-load.v0.json`, operator-owned, **empty until set**: `distressReviewPerShift` (a number of non-urgent distress-queue items per moderator per shift) and `openCollapsed` (true/false).
- When a moderator reaches the number, `/review` offers a break ("You've read N items this shift. Take a break — others will see new items.") and new **non-urgent** items stop being shown to him; nothing is hidden from the queue. **Tier-1 tickets are never in this queue and are never delayed or hidden** — a test proves an on-call expert stays on the Tier-1 broadcast whatever his count.
- `openCollapsed: true` shows each item as a content note ("Distress disclosure · Fatherhood · 14:02") with a Show button, so he chooses when to read.
- Assignment by fewest active conversations: see `docs/proposals/expert-assignment.md` (already written).

## Not in this proposal (stay behind the lawyer)

SC2–SC4 — the notice, optional consents and re-acknowledgement — wait for the lawful-basis answers in `docs/legal/staff-lawful-basis.md`; their screens are in `docs/proposals/staff-notice-consent.md`.

## Decision requested

Approve any of ST1, ST2, ST3 page, ST4, ST6, ST7 (together or one at a time), or change them. Each is then built with its tests; ST6 adds a schema and a database role (a migration and the release command, no new dependency).
