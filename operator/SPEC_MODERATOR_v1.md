<!-- Received from the operator in session, 30 Sep 2026. Precedence: an operator message (CLAUDE.md §1 item 1). Filed verbatim. STATUS: a SKELETON spec and build brief — nothing in it is approved for build unless the operator says so. Its AI unit (M10) is design-only until a written operator addendum amends the locked no-model rule (CLAUDE.md §2, §12.5; operator decision 30 Sep). F-008 was re-checked in code on 30 Sep; the fix is proposed in docs/proposals/distress-review-outcomes.md. -->

# MCSA — the moderator's experience: spec and build brief (v1, SKELETON, 29 Sept 2026)
**Scope (operator, 29 Sept):**
- **Who:** moderators, including community health workers (CHWs), social workers, volunteers and peer moderators.
- **Devices:** phone **and** laptop equally.
- **AI:** admin-only AI. A human signs off every action; AI never sees the distress queue.
- **Paid or volunteer:** not decided, so the design covers both. The lawyer decides the lawful basis for each.
- **Deliverable:** this spec plus a Claude Code build brief.

## Limitations first
- Every build fact cites the frozen code (`build/st5` @ `0b0dd837`). Every rule cites a fetched source.
- **No SA moderator well-being standard was found.** Samaritans (UK) and the Santa Clara Principles (international, civil society) are used as benchmarks, not law.
- **No real moderator has reviewed this.** CHW or social-worker input is needed (U30).
- Not legal or clinical advice. **[LAWYER] [CLINICIAN] [OPERATOR]** tags mark decisions.

## ⚠ Finding from building this skeleton: F-008 (A, verified in code)
**A distress post a moderator reads leads nowhere.**
- When the pre-sort flags a post, the build creates **one review item and nothing else**. The code comment says "a hit → one human-review item, nothing else" (`src/lib/server/posts.ts:116`, insert at `:123–127`).
- On `/review`, the moderator's **only** action is **"Mark reviewed"** (`src/routes/review/+page.svelte:31–33`; `+page.server.ts` action `reviewed`).
- There is **no** button to raise a crisis ticket, bring in an on-call professional, reach out to the man, or pass him to a grootman.
- `raiseTicket(` is called only from the check-in (`checkin.ts:28`), the ticket API (`api/crisis/tickets`) and the man's own "I'm not safe right now" button (`wire.js:453`) (grep).

So a man whose post shows distress can be "reviewed" and nothing further happens. The man does see a help offer on screen (`offeredHelp`).

**This is the most important moderator gap.** Unit M5 fixes it. Two constraints stay intact: the crisis path stays human, and no enforcement action is ever taken on a distress post.
- **Also:** the pre-sort runs only for men who gave the `crisis_features` consent (`posts.ts:118`). **[CLINICIAN + LAWYER]** must confirm that's intended.

---

## Phase 0 — Diagnostic
- **D1 Ground truth.**
  - Checkable (A): build facts; source rules (POPIA s71, Samaritans, Santa Clara); Baseline status.
  - Judgment (B): quality, fairness and well-being.
- **D2 Grain.** 15 journeys (M1–M15) plus 4 cross-cutting units, **19 units**.
- **D3 Coupling.**
  - Local: each queue's actions and states.
  - Global: one object model with the man's side, the pros and grootmen; two queues kept apart; crisis path never weakened.
- **D4 Silent failures.**
  - (a) An enforcement action leaking into the distress queue.
  - (a) AI touching distress content.
  - (a) Automated sanctions with no human decision (POPIA s71).
  - (a) Moderator harm from exposure.
  - (b) **Blind-risk:** the first three, and the fact that a flagged man goes nowhere (F-008 was found only by reading code).
- **D5 Anchors.**
  - The existing `two-queues` audit and moderator runbook (draft).
  - The staff-trust proposals ST1–ST7.
  - Samaritans staff-well-being guidance.
  - Santa Clara Principles 2.0: notice must be "timely" and explain how to appeal; appeals get "human review by a person or panel of persons who were not involved in the initial decision".
- **Task class: C.**

## Phase 1 — Units
| # | Journey | Local criteria |
|---|---|---|
| M1 | **Join, get screened, get approved** | Type (CHW / social worker / volunteer / peer); ID; social workers checked on the SACSSP register; CHW proof (certificate + employer letter, per the Hilda research); training finished before any live access; paid vs volunteer basis **[LAWYER]** |
| M2 | Sign in and stay secure | Passkeys first, TOTP (built) as fallback; shared-device safety; session length |
| M3 | **Shift hub (Today)** on phone and laptop | Queue counts; status strip (ST4); exposure budget left; who else is on shift; on-call professional visible; help first |
| M4 | **Enforcement queue** (`/moderate`) | Built: keep/remove with a note (≤300 chars), a typed reason to open. Add: warn, mute, time-limited suspension, removal of posting rights; link to the rule broken; evidence view; **notice to the man, with how to appeal** (Santa Clara) |
| M5 | **Distress queue** (`/review`), **fixes F-008** | Built: mark reviewed, a typed reason to open, GBV legal-open banner. Add: **"Bring in a professional"** (raises a human crisis ticket with the right tier; the man's consent rules apply **[CLINICIAN + LAWYER]**); **"Reach out"** (approved, safe-messaging-checked wording); **"Suggest a grootman"**; **"Refer out"** (GBV and other services via the directory). Never an enforcement action (two-queues rule stays) |
| M6 | **Inner-circle management** | Approve or decline circle requests (Hilda: every request needs approval); circle health (screen D1 exists in the mock-up); pin expert content; rally and word requests (built: opened/declined, word shown) |
| M7 | **Sanctions and appeals** | Graduated actions; appeal decided by a **different** person (Santa Clara); no sanction based solely on automation (POPIA s71); the man can make representations |
| M8 | **Escalation and hand-offs** | To the on-call professional; to the safety team; to outside services; to admin for staff misconduct; GBV routing (config `gbv.v0.json`) |
| M9 | **Verification work** | Built: `/verify` and `/api/verify/credentials/[id]` for moderator or admin. Add a checklist: HPCSA iRegister status (active / erased / suspended) and SACSSP lookup; grootman and moderator screening; periodic re-check |
| M10 | **AI helper for moderators** (admin-only, human signs off) | Sorts spam and scams; drafts replies; summarises long report threads. Every suggestion is approve/edit/reject. **It never receives distress-queue items, and has no code path to the clinical store or triage** (test). POPIA s71 |
| M11 | **Well-being and exposure** | Samaritans: training before live work, breaks and shorter shifts, debriefs, counselling access; reveal-on-demand for distressing text (Das et al. 2020, adapted); ST7 exposure limit, **never delaying Tier-1** |
| M12 | **Training and practice** | ST6 practice shifts on synthetic items; a policy library; calibration exercises for consistency |
| M13 | **Quality and consistency** | Second-review sampling; reversal-on-appeal rate; time to decision; public "Numbers" reporting (Santa Clara) without identifying anyone |
| M14 | **Transparency to the moderator** | ST1 "what the system watches you for"; ST2 "my record" |
| M15 | Leaving or suspension of a moderator | Access removed at once; open items handed over; records kept |
| X1 | Accessibility | WCAG 2.2 AA; screen-reader moderators (runbook H8: headphones, device voices only) |
| X2 | Low data and offline | Queues need a connection. Offline shows cached policy and training only; **no cached content from men** |
| X3 | Notifications | Queue alerts with no content on the lock screen |
| X4 | Build brief | Units, stop points, tests, what must not change |

## Rubric
**(a) Mechanical:**
- every build fact has a file:line;
- every rule cites its source;
- the two-queues separation is preserved (existing audit);
- no enforcement action in M5;
- no AI input from the distress queue;
- every sanction has a human decider and an appeal path;
- Tier-1 is never delayed by an exposure limit.

**(b) Judgment lenses:**
- **No dead ends:** every item a moderator opens has a next step (F-008 lens).
- **Fair:** a man is told what happened and can appeal.
- **Protected:** moderators see the least distressing content necessary.
- **Low-end reality.**
- **Panel lens:** evidence of human-in-the-loop safety.

## Risk register
1. **Enforcement leaks into the distress queue** (blind-risk). The existing `two-queues` audit plus a new test on M5 actions.
2. **AI sees distress content** (blind-risk). An import-graph test plus a test that a pre-sort-flagged item never enters the M10 input.
3. **Automated sanction** (blind-risk). A test: no sanction row without a `decided_by` person.
4. **Dead end after review** (blind-risk, F-008). A test: every reviewed distress item records an outcome (brought in a professional / reached out / referred / no action needed, with reason).
5. **Moderator harm.** The exposure counter plus the well-being unit.

## Phase 1½ — Calibration
- **Probe G** (passes but bad): every action exists, but "no action needed" becomes the default and the easiest button.
  - **Patch:** M5 requires a reason for "no action needed", and M13 samples those decisions.
- **Probe F** (good but fails): a moderator rightly waits for the man to reply before escalating, which looks like a dead end.
  - **Patch:** add a "waiting, follow up at [time]" outcome with a reminder.

---

## Skeleton: build facts (A, from code)
- **Moderator surfaces:**
  - `/moderate` (enforcement, operational store) for `moderator` and `admin`.
  - `/review` (distress, clinical store) for `moderator`, verified `expert` and `admin` (`review/+page.server.ts` `REVIEWERS`).
  - `/verify` and `/api/verify/credentials/[id]` (moderator, admin).
- **Opening a queue:** requires a typed reason, logged as `moderate.queue_viewed` or `review.queue_viewed` (reason truncated to 200 chars).
- **Enforcement:** reports on `post`, `member` or `dm`; status `open`, `kept` or `removed`; decision needs a note ≤300 chars and a decider (`0013_reports.sql`).
  - Actions: `decide` (kept/removed), `rally` (opened/declined), `word` (shown) (`moderate/+page.server.ts`).
- **Distress:** reads `clinical.review_items` where `queue = 'distress'` and status is open (limit 50), joined to post body and handle. The only action is `reviewed` (sets `reviewed_by` and `reviewed_at`).
- **The two queues are separate by construction:** the enforcement page "imports nothing clinical" (code comment); checked by `scripts/audit/two-queues.mjs` (PASS in U0).
- **Moderator runbook** (`docs/runbooks/moderator.md`): a DRAFT, "nothing here is policy until the operator signs it".
- **Staff-trust proposals** ST1–ST7 (`docs/proposals/staff-trust-screens.md`): not approved and not built.

## Skeleton: sources (A)
- **Santa Clara Principles 2.0** (santaclaraprinciples.org, fetched 29 Sept):
  - Foundational: human rights and due process, understandable rules, cultural competence, state involvement, integrity and explainability.
  - Operational: Numbers, Notice, Appeal.
  - "Notices should be timely and should include an explanation of the process through which the user can appeal"; appeals get "Human review by a person or panel of persons who were not involved in the initial decision."
- **POPIA s71** (fetched earlier): no decision with substantial effect "based solely" on automated processing; the person can make representations and must get "sufficient information about the underlying logic".
- **Samaritans, "Supporting staff wellbeing"** and **Das, Dang & Lease 2020** (via a research agent; see the benchmark register §11b).
- **SACSSP "Find a Professional"** (search by first name or surname) and **HPCSA iRegister** (search by surname, names, registration number or register; status active / erased / suspended; secondary source).

## Skeleton: open decisions
1. **[CLINICIAN + LAWYER]** M5 "Bring in a professional": which tier, and does raising a ticket about a man need his consent beyond `crisis_features`?
2. **[CLINICIAN]** Wording for "Reach out" messages (safe-messaging review).
3. **[OPERATOR]** The sanction ladder (warn → mute → suspend → remove) and how long each lasts.
4. **[LAWYER]** Lawful basis for paid vs volunteer moderators (already a question in `docs/legal/staff-lawful-basis.md`).
5. **[OPERATOR]** Approve the staff-trust proposals ST1–ST7 (they cover M3, M11, M12 and M14).
6. **[OPERATOR, locked-decision update]** Admin-only AI for moderators (M10) adds to the AI scope recorded for the pros (P8a, P15).
7. **[OPERATOR]** Publishing moderation "Numbers" (Santa Clara) publicly or only to funders.

---
## Skeleton verification block
**Re-derived by grep:**
- `posts.ts:116` comment and `:123–127` insert; `posts.ts:118` consent gate;
- `review/+page.svelte:31–33` (only the "Mark reviewed" form);
- `raiseTicket(` call sites: `checkin.ts:28`, `api/crisis/tickets/+server.ts:38`, `wire.js:453` (plus the definition at `triage.ts:32`);
- `REVIEWERS = ['moderator','expert','admin']`;
- report status and note constraints (`0013`);
- `moderate` actions `rally`, `word`, `decide`;
- runbook header "DRAFT".

**Candidate defects:**
1. **DISMISSED.** "F-008 overstates it; `wire.js:453` could raise a ticket from a post." Evidence: that line is the man's own **"I'm not safe right now"** button (A7). It raises `not_safe` only if his crisis-features consent (`s.consents[1]`) is on. It is not triggered by a flagged post, so F-008 stands. *(Corrected during this check: I had first written "check-in consent flow"; the code comment at `wire.js:448–450` says A7.)*
2. **REAL, fixed.** I first wrote "moderators only". The verify API allows `moderator` **and** `admin` (`requireStaff(locals, ['moderator','admin'])`), so the skeleton says both.
3. **DISMISSED.** "The Santa Clara version date is unknown." The page says 2.0, developed 2020–21; RDR and CDT articles from Dec 2021 corroborate. Low stakes.

**Result:** 19 units, each present once. Ready to fill M5 first (safety-critical), then M1.
