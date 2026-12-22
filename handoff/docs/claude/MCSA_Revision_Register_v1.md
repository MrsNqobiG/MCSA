# MCSA Revision Register v1, 31 Oct 2026

**What this is:** the record behind `MCSA_Master_Plan_v1.md`: one row per reviewed resource, and the full current text, proposed text, evidence and verifier's note for every verified change, plus the unconfirmed, refuted and not-fully-read lists. Wave 1 (W1) is the build review; wave 2 (W2) is the business review.
**Status:** Claude's record of proposals. **No change listed here has been applied** to a project doc, a repo file or a laptop file. Applying anything needs the operator's go (Master Plan §13). No phone number is typed in this register; lines are named only.
**How it was made:** each group's reviewer proposed changes and a verifier re-checked each one (verified, refuted or uncertain). Only verified changes are used as fact. Wave 1 was assembled group by group from `/home/claude/rev/w1parts/*_register.md`, because a safety filter stopped the first wave-1 write-up (per the workflow brief). The group texts are kept as written; only their heading levels were lowered to fit this file, three entries carry a 31 Oct status line (W1.0), and on 31 Oct the register tables' "Applied changes" column was renamed "Adopted into the plan (not yet applied to the doc)" (Review log (final), row 18).

## Summary of counts

Recounted from `/home/claude/rev/w1in/*.json` (wave 1) and `w2_inputs.json` (wave 2). "Unverified notes" are reviewer statements no verifier proved; they sit in each group's unconfirmed list.

| Group | Scope | Resources | Verified | Refuted | Uncertain | Unverified notes | Files not fully read |
|---|---|---|---|---|---|---|---|
| A1 | Build instructions | 33 | 38 | 16 | 1 | 10 | 3 |
| A2 | Build state and audits | 24 | 36 | 17 | 1 | 12 | 4 |
| B | Safety, AI and security | 21 | 43 | 23 | 0 | 8 | 2 |
| C | Roles and features | 21 | 51 | 22 | 0 | 10 | 6 |
| D | Design, language and access | 21 | 23 | 17 | 0 | 11 | 7 |
| E | Tools and repos | 9 | 17 | 19 | 1 | 9 | 3 |
| F1 | Decisions and open questions | 16 | 33 | 9 | 0 | 10 | 8 |
| F2 | Evidence and research | 11 | 18 | 17 | 1 | 14 | 2 |
| **Wave 1 total** | | **156** | **259** | **140** | **4** | **84** | **35** |
| G1 | Competition and funding | 18 | 37 | 16 | 0 | see W2.4 | see W2.4 |
| G2 | Revenue, costs, legal, website | 17 | 20 | 9 | 0 | see W2.4 | see W2.4 |
| **Wave 2 total** | | **35** | **57** | **25** | **0** | | |

## W1. Wave 1 (30–31 Oct): the build review

### W1.0 Status changes made in this register (31 Oct)
The wave-2 final check required that every crisis-card line is dialled by a person before launch, as the canonical record (line 61) and CLAUDE.md §12 item 4 require, and that any proposal to treat the police and ambulance lines differently stays an open operator decision, never applied (Master Plan §11.w2 item 26). So:

| Change | Verified as | Status now | Why |
|---|---|---|---|
| A1-06 | touches=decided | **HELD, not applied; touches=LOCKED (flag)** | Rewrites the master prompt so the police and ambulance lines are never test-dialled. |
| A2-08 | touches=decided (proposal) | **HELD, not applied; touches=LOCKED (flag)** | Puts the same proposal into SESSION_STATE and narrows the dial step to five helplines. |
| A1-33 | touches=none | **Adopted with a carried correction (not yet applied); touches=LOCKED (flag)** | "(never test-dialled)" (WITHDRAWN 31 Oct, do not apply) can read as a rule; use "(not yet dialled by a person)". |

Two other carried corrections from resolving conflicts between groups (Master Plan §0.4):
- **A1-09 and C-13, who opens the distress queue:** canonical line 131 says the founders as admins have "no clinical access"; "break-glass" does not appear in the canonical file. Canonical line 68 says the queue is the on-call rota's, but line 594 (moderator exposure) and line 426 (held anger posts) suggest moderators see some of it today. **Hold both "Moderators never open it" and "admins only by logged break-glass" as operator questions** (Master Plan §11.1 item 2); apply the rest. In C-13 also use the verifier's wording: "F-008's fix is decided (PR-10), not built", not "F-008 is fixed on the pro side". (31 Oct: the New text in A1-09, C-13, A1-37 and A2-25 now carries these corrections.)
- **A1-37, autoplay:** add "unless he turns it on" to the New text, matching canonical line 429 ("he can turn it on anywhere").
- **A2-25, never-shed list:** add GET `/api/me` as an **exact match**, not a prefix. `neverShed()` is a prefix match (load-shed.js:21), so a prefix would also exempt `/api/me/export` and `/api/me/delete`.
- **A1-45, the 29 Sep approval:** state it as "recorded as approved 29 Sep in the Backend spec (a Claude-written record, not in the canonical file); operator to confirm".

### W1.1 A1 build instructions: register and verified changes (wave 1)

Source: /home/claude/rev/w1in/A1_build_instructions.json and the group report /home/claude/rev/clusters/A1_build_instructions.md. Change ids are shortened: '-02' means A1_build_instructions-02. No phone numbers appear here; lines are named only.

Limits first: the reviewer worked from a repo snapshot (build/st5 at b467b27, ledger to L88, 17 Oct). The app and tests were not run. Three repo files were only partly read (listed at the end). Verdicts below come from the review; where a verdict's replacement document was refuted, the reason says so.

Counts: 33 resources; 38 verified changes; 1 unconfirmed change plus 10 unconfirmed review notes; 16 refuted changes; 3 files not fully read. Id -16 was never used.

#### 1. Register

| Resource | Verdict | Reason | Adopted into the plan (not yet applied to the doc) |
|---|---|---|---|
| claude/CLAUDE_CODE_MASTER_PROMPT_v2.md | retire | Out of date against the canonical decisions: no rule saying which decisions win, F-009 still Option A, a crypto format that clashes with the security brief, emergency lines named for test calls, about 20 superseded units. Its replacement (Master Prompt v3, -01) was refuted, so no replacement is ready; until one passes review, apply the verified fixes to v2. | -02, -04, -05, -06, -07, -09 |
| claude/MCSA_Build_Plan_v2.md | retire | Phase 1 does not follow the 29 Oct order (crisis path first); demo set and P2-06 superseded. Its replacement (Build Plan v3, -11) was refuted, and so were the guardrail unit (-10) and Phase 0 status (-12). Apply the verified fixes to v2 meanwhile. | -13, -14, -15 |
| claude/MCSA_Master_Build_Plan_v1.md | retire | Already superseded. Wave 0 S1 to S3 (types, lint, CI gates) was never carried forward; the proposed restoration (-10, -17) was refuted. | none |
| claude/SUPERSEDED_NOTICE_MCSA_Master_Build_Plan_v1.md | revise | Says 'SUPERSEDED in part' while its first bullet says it is superseded by Build Plan v2. The proposed rewording (-17) was refuted, so no verified text yet. | none |
| MCSA_Build_and_Platform_Plan_v1.md | retire (keep with a notice) | Dates, af-south-1, five stores and the not-built list are stale. Keep it, because CLAUDE.md §2 cites it for LOCKED items. Note: -18's notice ends 'Current plan: MCSA_Build_Plan_v3', and v3 was refuted (-11); drop or replace that last sentence when applying. | -18 |
| claude/MCSA_Consolidation_v1.md | revise | Architecture reference only. T70 is now decided; the Part 5 demo is superseded. The status header (-20) was refuted. | -19, -21 |
| claude/CLAUDE_CODE_BRIEF_Security_Hardening_APS_Lessons.md | revise (keep as the single spec for WP-1 to WP-8) | Line references drifted; nothing in it is built yet; the post-quantum gate wording assumes Fly.io. | -22, -23, -24 |
| claude/CLAUDE_CODE_BRIEF_slow_network_tests.md | retire | Built at L71; harsh profile sourced at L78; F-009 now lives in the proposal. | -25 |
| claude/CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md | merge into repo docs/proposals/distress-review-outcomes.md | Migration 0022 is already taken; its outcome list clashes with the proposal the master prompt points to. Its unique safeguards are listed in -26 for carrying over. The matching rewrite of the proposal (-48) is unconfirmed. | -26 |
| claude/MCSA_Coherence_Review_v1.md | revise | The K4 fix is superseded by the 29 Oct Man Power decision; its §5 decisions now live in the canonical file. | -27 |
| repo CLAUDE.md | revise | No canonical file in the precedence list; §1a calls three docs missing that exist in the project; typed numbers; stale consent and autoplay lines. -32 and -34 are LOCKED flags only. Refuted: -28, -31, -36, -38 (stale pointers, wrong file citation, missing approval condition). | -29, -30, -33, -35, -37 (flags: -32, -34) |
| repo docs/HANDOVER.md | revise | Needs a rule that a build agent never opens .env; Node version. | -39, -40 |
| repo docs/DEPLOY.md | revise | No hosting is chosen; migration range 0001 to 0013 is wrong (now 0023); AI setup steps contradict 'Moderator AI: none for now' and $0 demo AI spend. | -41, -42, -43 |
| repo docs/gate0/00-README.md | revise | Add a status line naming what changed in 02 to 05 since Gate 0 (appended after the operator's GATE PASSED line, not a rewrite). | -44 |
| repo docs/gate0/01-stack-recommendation.md | revise | The approved dependency list has drifted from package.json; propose a register and a deps-approved check. | -45 |
| repo docs/gate0/02-screen-reconciliation.md | keep | Gate 0 history; Inventory v2 is now the screen list of record (noted in the README status line). | -44 (via README) |
| repo docs/gate0/03-data-store-matrix.md | keep | History; six stores noted in the README status line. (-31 was refuted.) | -44 (via README) |
| repo docs/gate0/04-signin-recovery-design.md | keep | History; staff passkeys and the staff recovery second factor noted in the README status line. | -44 (via README) |
| repo docs/gate0/05-device-storage-policy.md | revise | Changed by the 17 Oct (L88) and 25 Oct storage decisions. The proposed rows (-46) were refuted (an unencrypted row for condition-named presets had no source), so no verified text yet. | none |
| repo docs/gate0/06-age-policy.md | keep | Matches canonical 18+. | none |
| repo docs/proposals/crisis-ticket-retry.md | revise | A+B decided 17 Oct; consent rule changed 19/24/25 Oct. The proposed rewrite (-47) was refuted because it dropped 'clinician and lawyer to confirm' on a crisis consent rule. No verified text yet. | none |
| repo docs/proposals/distress-review-outcomes.md | revise | Reach-out by the ask-first care thread; reviewers = on-call rota; reason per item; absorbs the F-008 brief. The rewrite (-48) is unconfirmed (see the unconfirmed list). | none (-48 unconfirmed) |
| repo docs/proposals/bigbro-mentorship.md | revise | Cap OPEN; supervisor reads only after a report; grootman may message first; founders coordinate; §12.6 stop stays. | -49 |
| repo docs/proposals/staff-trust-screens.md | revise | Approved Q60; the ST7 number is owned by the clinical lead, with the 26 Oct behaviour. | -50 |
| repo docs/proposals/staff-notice-consent.md | revise | Decision 3 answered 26 Oct; Flexes opt-in. | -51 |
| repo docs/proposals/justification-presets.md | revise | 25 Oct decisions on how often a reason is typed. | -52 |
| repo docs/proposals/expert-assignment.md | revise | He picks the pro; cap set by the clinical lead; 'I'd prefer a man' filter. The rewrite (-53) was refuted because it dropped the Tier-1 broadcast safeguard. No verified text yet. | none |
| repo docs/proposals/help-without-speech.md | keep | Still valid; add a cross-reference to P1-29 and the USSD spec. | -54 |
| repo docs/proposals/chain-incremental-verify.md | keep | Open decision, consistent with LF3; nothing contradicts it. | none |
| repo docs/proposals/containment-scope.md | keep | Open AD3 decision; consistent with the locks. | none |
| repo docs/proposals/presort-spelling-tolerance.md | keep | Deterministic, no model; consistent with P0-10 and the crisis lock. | none |
| repo operator/AUDIT_PLAN_v3.md | keep (operator words, verbatim) | Operator's own words; no edit. A companion status note only. | -55 |
| repo operator/OPERATOR_RESILIENCE_v1.md | keep (operator words, verbatim) | Operator's own words; mostly built L34 to L38. The companion status note (-56) was refuted (it overstated GD3 and LD1 as built). | none |

#### 2. Verified changes in full

Each change is shown with the exact current text and the exact new text from the verified input. 'Touches' says what kind of item it changes: none (a Claude-written doc or fact fix), decided (an operator decision recorded in a doc; also listed in the plan's section 9), LOCKED (flag only, never changed), operator_words (no edit to the operator's file). Verifier notes are added where the verifier raised a caveat; they are not applied to the new text.

##### -02 · claude/CLAUDE_CODE_MASTER_PROMPT_v2.md

- Location: §0 Authority, item 2
- Kind / severity: contradiction / high
- Touches: decided

Current text:

```text
**Operator decisions** are only: the files in `operator/`; the **DECISIONS** block at the end of this prompt
```

New text:

```text
**Operator decisions**, highest first: `operator/OPERATOR_DECISIONS_2026-10-19.md` (canonical; later dated sections win), then the other `operator/` files, then the DECISIONS block below, which applies only where the canonical file is silent.
```

Evidence:

```text
canonical header 'Where any other doc disagrees with this one, this one wins.'; block §R 'The motivational speaker is an LLM from the start' vs canonical 19 Oct 'Pep talk after check-in: dropped'; Q62 'a paid core plus volunteers' vs 19 Oct 'both paid and hired from outside'
```

Verifier note:

```text
The quote exists in master prompt §0.2, where the original splits it across list bullets. All evidence checks out: the canonical header says 'Where any other doc disagrees with this one, this one wins.'; DECISIONS §R says 'The motivational speaker is an LLM from the start'; canonical 19 Oct says 'Pep talk after check-in: dropped'; Q62 says 'a paid core plus volunteers' against canonical 'both paid and hired from outside'. The repo file operator/OPERATOR_DECISIONS_2026-10-19.md is byte-identical to the project canonical (diff empty, 105,513 bytes). Note: ranking 'other operator/ files' above the 3-4 Oct DECISIONS block puts older September addenda above newer October answers. I found no concrete conflict this causes, but the operator should be aware of it.
```

##### -04 · claude/CLAUDE_CODE_MASTER_PROMPT_v2.md

- Location: §3 P1-01
- Kind / severity: contradiction / high
- Touches: decided

Current text:

```text
**P1-01 F-009 (only if DECISIONS approves Option A):** implement `docs/proposals/crisis-ticket-retry.md` Option A exactly.
```

New text:

```text
**P1-01 F-009 A+B (decided 17 Oct):** Option A (bounded in-app retry, client_ref idempotency) plus Option B (the ticket kept encrypted on the phone until signal, sent through the same queue, crisis first), using the same duplicate-proof client_ref as DG1. It changes the Gate 0.5 storage policy (approved 17 Oct, ledger L88). Clinician items before go-live: late-ticket maximum age and the three status lines.
```

Evidence:

```text
canonical 'the offline crisis ticket, retried while the app is open and kept on the phone until signal (F-009 A+B)'; canonical 20 Oct 'when it is, it must use the same duplicate-proof marker'; BUILD_LEDGER L88 'queue a crisis ticket offline (F-009) … recorded here as the operator's approval'
```

Verifier note:

```text
The quote exists (master prompt §3 P1-01). Canonical 'Also in force' lists 'the offline crisis ticket, retried while the app is open and kept on the phone until signal (F-009 A+B)'. Canonical 20 Oct says 'when it is, it must use the same duplicate-proof marker'. BUILD_LEDGER.md:1492 (L88) says 'queue a crisis ticket offline (F-009) ... The first two change the Gate 0.5 device-storage policy and are recorded here as the operator's approval'. The two clinician items (late-ticket maximum age, the three status lines) match the 'Decisions needed' table in docs/proposals/crisis-ticket-retry.md. The touches label 'decided' is right, since this changes Q4 'Option A: Approved'.
```

##### -05 · claude/CLAUDE_CODE_MASTER_PROMPT_v2.md

- Location: §3 P1-10
- Kind / severity: contradiction / high
- Touches: none

Current text:

```text
Envelope `0x02 || keyId(1) || iv(12) || tag(16) || ct`, with associated data `table:column:rowId`
```

New text:

```text
Implement the security brief's WP-3 design exactly (envelope MAGIC "MCS2"(4) || keyId(1) || iv(12) || tag(16) || ct; associated data "mcsa:v2:" + purpose + ":" + rowRef; closed purpose enum). The brief is the single spec for P1-10/10b/10c = WP-3/4/5.
```

Evidence:

```text
claude/CLAUDE_CODE_BRIEF_Security_Hardening_APS_Lessons.md WP-3 'Envelope v2: MAGIC "MCS2"(4) || keyId(1)…' and 'Associated data: "mcsa:v2:" + purpose + ":" + rowRef'. Two incompatible on-disk formats; the format is permanent once rows exist. The brief binds purpose as well as the row, and its 4-byte magic makes a v1 mis-read 2^-32 rather than 1/256.
```

Verifier note:

```text
Master prompt P1-10 says 'Envelope 0x02 || keyId(1) || iv(12) || tag(16) || ct, with associated data table:column:rowId'. Security brief WP-3 says 'MAGIC "MCS2"(4) || keyId(1)...' and '"mcsa:v2:" + purpose + ":" + rowRef', with a closed purpose enum. The two formats are incompatible, as claimed. Re-derived: a random v1 IV starts with the byte 0x02 with probability 1/256, and with the 4-byte magic with probability 2^-32. The brief keeps per-purpose HKDF subkeys and the legacy fallback switch, so nothing in P1-10 is lost. src/lib/server/crypto.ts has no setAAD, MCS2 or seal(, so v2 is not built. The touches label 'none' is right: P1-10 is a Claude-written spec, not an operator decision.
```

##### -06 · claude/CLAUDE_CODE_MASTER_PROMPT_v2.md

- Location: DECISIONS §K P0-09 and §C Q8
- Kind / severity: safety / high
- Touches: decided
- **Status in this register (31 Oct): HELD, not applied. touches=LOCKED (flag only).** This change would treat the police and ambulance lines differently from the other card lines. The canonical record (line 61: "a human dials them before launch"; line 114: "still to be dialled by a human") and CLAUDE.md §12 item 4 ("a human dials them") stand until the operator rules. Open decision: Master Plan §11.w2 item 26.

Current text:

```text
**Never dial [number redacted] or [number redacted].** / He dials the 7 crisis numbers
```

New text:

```text
P0-09: '… second server (§W). Never test-dial the Police or Ambulance lines; they are checked only against their published source.' Q8: 'He dials the crisis-card lines except the Police and Ambulance lines (no test calls to emergency services), the 3 directory records, and the zero-airtime tests, before the shortlist.'
```

Evidence:

```text
Same prompt §0.4 'Never: type a crisis number'; CLAUDE.md §2 card lines 'SADAG ×2 + SADAG WhatsApp, LifeLine, Police, Ambulance … plus the operator-approved GBV row' (7, so Q8 includes the emergency lines); operator/AUDIT_PLAN_v3.md U27 'no test calls to' the emergency lines
```

Verifier note:

```text
Both quotes exist in master prompt §K P0-09 and §C Q8 (numbers redacted in the change, per the label-only rule). The evidence holds. operator/AUDIT_PLAN_v3.md:68 (U27, operator's words) says 'no test calls to' the two emergency lines. I matched those two numbers to the Police and Ambulance entries of docs/extracted/crisis-lines.json without printing them. CLAUDE.md §2 lists six card lines plus the GBV row, which makes 7, so Q8's 'the 7 crisis numbers' includes the emergency lines and contradicts P0-09. Flag for the operator: canonical 19 Oct (line 114) says the police and ambulance numbers are 'still to be dialled by a human'. This change contradicts that parenthetical, so the operator should reconcile the two. The operator's own audit plan supports the safer option.
```

##### -07 · claude/CLAUDE_CODE_MASTER_PROMPT_v2.md

- Location: DECISIONS §K (top of unit list)
- Kind / severity: stale / medium
- Touches: decided

Current text:

```text
**P2-33** Pep-talk engine, LLM, **synthetic mode** (§R): moods Low, Okay, Sharp and Strong only.
```

New text:

```text
Insert at the top of §K: 'Superseded by the canonical file (do not build as written): P2-12/P2-23 → 25 Oct only quick exit and PIN in joining, rest in Settings; P2-21 account at handle step → 24 Oct account only when he posts, books or joins a crew; P2-22 no health/religion presets → 20 Oct goal picks keep healthier body and faith/values with separate consent; P2-32/P2-33/P2-35 pep talks → 19 Oct dropped (staff lines = 25 Oct hand-written support); P2-34 → 20 Oct help card after a heavy tap; P2-44 trained reviewer → 19 Oct on-call professional rota; P2-38/P2-39 in demo set → 26 Oct one perfect path per role; Q7 AI eval spend → 19 Oct Moderator AI none for now and demo AI spend $0; Q62 → 19 Oct all paid; Q66 three mentees → 19 Oct cap OPEN set by the coordinator; §N deploy demo instance → 19 Oct no paid hosting, demo runs from the laptop.'
```

Evidence:

```text
canonical: 'Joining (ON-09/ON-20): only quick exit and the PIN are offered in joining'; 'The account is asked for only when he posts, books or joins a crew'; 'Goal picks keep "healthier body" and "closer to my faith/values"'; 'Pep talk after check-in: dropped'; 'Decided 20 Oct (operator): show the help card'; '"I'm worried about him" flags go to the on-call professional rota'; 'Moderator AI: none for now'; 'Grootman caseload: a small cap per grootman, set by the coordinator (number OPEN)'; 'No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop'
```

Verifier note:

```text
The quote (§K P2-33) exists. Each mapping traced to canonical: 25 Oct 'only quick exit and the PIN are offered in joining'; 24 Oct 'The account is asked for only when he posts, books or joins a crew'; 20 Oct goal picks keep 'healthier body' with separate consent; 19 Oct 'Pep talk after check-in: dropped'; 20 Oct 'show the help card'; 19 Oct worried flags 'go to the on-call professional rota'; 26 Oct one perfect path per role; 'Demo: ... AI spend $0' and 'Moderator AI: none for now'; 19 Oct 'All paid'; 19 Oct cap 'set by the coordinator (number OPEN)'; 'No paid hosting chosen ... the demo runs from the laptop'. Minor wording point: P2-35 (staff pep talks at log-on) is not covered by the 19 Oct line, which is about after-check-in pep talks. It is superseded by 25 Oct 'Who writes the lines: our own hand-written library now'. The parenthetical says this, but the '19 Oct dropped' label should not be read as covering P2-35.
```

##### -09 · claude/CLAUDE_CODE_MASTER_PROMPT_v2.md

- Location: DECISIONS §K P1-31
- Kind / severity: contradiction / medium
- Touches: decided

Current text:

```text
**P1-31** Distress queue: remove `admin` from `REVIEWERS` (break-glass only)
```

New text:

```text
**P1-31** Distress queue: REVIEWERS = the on-call professional rota only (P1-17). [Held for the operator (Master Plan §11.1 item 2): removing admin and moderator.] Operator to confirm the moderator removal against the 26 Oct 'moderator exposure' line.
```

Evidence:

```text
canonical 19 Oct 'Distress queue: the on-call rota only.'; 24 Oct 'Specs out of date … moderators on the distress queue'; code src/routes/review/+page.server.ts:15 "REVIEWERS … = ['moderator', 'expert', 'admin']". Trade-off/flag: canonical 26 Oct 'Moderator exposure: after a set number of distress items in a shift' contradicts this.
```

Verifier note:

```text
The quote exists (§K P1-31). Code: src/routes/review/+page.server.ts:15 has "const REVIEWERS: readonly StaffRole[] = ['moderator', 'expert', 'admin'];". Canonical 19 Oct says 'Distress queue: the on-call rota only. Supersedes 3 Oct "all verified pros".' Canonical 24 Oct lists 'moderators on the distress queue' among out-of-date spec content. The change openly flags the conflict with canonical 26 Oct 'Moderator exposure: after a set number of distress items in a shift' and asks the operator to confirm, which is the right handling. The 'decided' label is correct.
```

##### -13 · claude/MCSA_Build_Plan_v2.md

- Location: Phase 2, P2-06
- Kind / severity: contradiction / medium
- Touches: decided

Current text:

```text
choices (now / by text / grootman / later / no thanks)
```

New text:

```text
an ask-first notice, 'Someone from MCSA would like to check in. Open to it?' — yes opens a private care thread with that staff member or counsellor; no means nothing more happens and the help card is shown; his own 'I'm not safe' opens the care thread at once
```

Evidence:

```text
canonical 19 Oct 'Reaching a man (closes the "staff never initiate" hole)' and 'His own help request = consent.'
```

Verifier note:

```text
The quote exists (Build Plan v2 P2-06). Canonical 19 Oct 'Reaching a man' says: notice 'Someone from MCSA would like to check in. Open to it?'; 'yes opens a private care thread with that staff member or counsellor'; 'no means nothing more happens, and the help card is shown'. Canonical 19 Oct also says 'His own help request = consent ... the care thread with the on-call professional opens straight away.' The rest of the row ('numbers always visible', clinician wording gate) is untouched. The 'decided' label is right: this supersedes Q39.
```

##### -14 · claude/MCSA_Build_Plan_v2.md

- Location: 'Competition demo set' paragraph
- Kind / severity: stale / medium
- Touches: decided

Current text:

```text
**Competition demo set** (if the shortlist is soon): P1-01, P1-02, P1-04, P1-05, P1-12, P2-02, P2-03, P2-04, P2-06, P2-07, P3-01, P3-02, P2-10.
```

New text:

```text
**Competition demo:** one perfect path per role (about 5 screens each, plus the help path), plus showing how MCSA handles failures and bounces back (26 Oct). Synthetic data only; avatars pre-made; AI spend $0.
```

Evidence:

```text
canonical 26 Oct 'Competition demo: one perfect path per role …'; canonical AI 'Demo: synthetic data only; avatars pre-made; AI spend $0.'
```

Verifier note:

```text
The quote exists (Build Plan v2 'Competition demo set'). Canonical 26 Oct says 'Competition demo: one perfect path per role (about 5 screens each, plus the help path), plus showing how MCSA handles failures and bounces back'. Canonical AI section says 'Demo: synthetic data only; avatars pre-made; AI spend $0.' The replacement text adds nothing beyond these.
```

##### -15 · claude/MCSA_Build_Plan_v2.md

- Location: Phase 4 rows P4-13 and P4-15
- Kind / severity: stale / low
- Touches: decided

Current text:

```text
| P4-13 | Grootman (bigbro proposal), Indaba, avatar builder, stickers, Setswana and Afrikaans strings |
```

New text:

```text
P4-13: 'Grootman (§12.6 stop), Indaba (under Better Man → Courses), "Describe your avatar" (live generation after the lawyer's s72 check), sticker art (text-only stickers until then), Setswana and Afrikaans strings (named translators)'. P4-15: 'Deployment (no host chosen), post-quantum TLS check (Node 22.20+ host), provenance at SLSA Level 1 (Q86); L2 only after the GitHub Enterprise decision'.
```

Evidence:

```text
canonical 'Not the SVG builder'; 25 Oct 'Indaba and Events go under Courses'; 25 Oct 'Stickers (A6): text-only stickers'; master prompt Q86 'stay at SLSA Level 1 now'; toolkit post-quantum row
```

Verifier note:

```text
The quote exists as the opening of the P4-13 row. Sources check out: canonical 'Grootman rules: still a §12.6 design stop'; 'Not the SVG builder' and s72 before live generation; 25 Oct 'Indaba and Events go under Courses'; 25 Oct 'Stickers (A6): text-only stickers'; master prompt Q86 'stay at SLSA Level 1 now; prepare for GitHub Enterprise. No public Sigstore'; toolkit 'Node 22.20+'; canonical 'No paid hosting chosen'. Minor: 'L2 only after the GitHub Enterprise decision' is a reasonable reading of Q86 rather than its words. Q86's own wording ('stay at Level 1 now; no public Sigstore') would be safer.
```

##### -18 · MCSA_Build_and_Platform_Plan_v1.md

- Location: under the title
- Kind / severity: stale / medium
- Touches: decided

Current text:

```text
**Version 1 · 3 September 2026 · 22 days to deadline (25 Sept, 23:59 SAST) · target submission 23 Sept**
```

New text:

```text
Add: '**SUPERSEDED for planning (30 Oct 2026).** Kept because CLAUDE.md §2 cites it for LOCKED items (1.1 offline card, 1.2 ≤3 taps, 1.4 Tier-1 broadcast, the WhatsApp boundary and non-linkage, the never-cut list); those passages stand. Out of date: dates and phases; af-south-1 (no host is chosen; a Fly jnb runbook exists); five stores (six are built: operational, clinical, analytics, audit, channel, monitor); "What is explicitly not built" (CLAUDE.md scope covers all mock-up screens); the decisions list (18+ decided 16 Sep; non-linkage adopted). Current plan: MCSA_Build_Plan_v3.'
```

Evidence:

```text
canonical 'Data stores: six, verified in code'; 'Cash: none right now. No paid hosting chosen'; CLAUDE.md 'Scope: all screens in the mock-up … [LOCKED — supersedes the Build Plan's "not built for the competition" list]'; gate0/06 'AGE_POLICY = 18_PLUS'
```

Verifier note:

```text
The quote exists (Build and Platform Plan line 3). The doc does hold 1.1 (offline card), 1.2 (≤3 taps), 1.4 (Tier-1 broadcast), the boundary and non-linkage rule, and 'Never cut: 1.1, 1.2, 1.4, 2.2'. The out-of-date items are real: 'af-south-1' (lines 70, 89) against canonical 'No paid hosting chosen'; 'The five stores' (line 54) against canonical 'Data stores: six'; 'What is explicitly not built' (line 149) against CLAUDE.md:22 '[LOCKED — supersedes the Build Plan's "not built for the competition" list]'; the decisions list (minors, non-linkage) against CLAUDE.md §3.6 18_PLUS and §2 'no join key ever'. A Fly jnb runbook exists (docs/DEPLOY.md:10 '--region jnb').
```

##### -19 · claude/MCSA_Consolidation_v1.md

- Location: Part 2, T70 row
- Kind / severity: stale / low
- Touches: decided

Current text:

```text
**D: not used** (recommended; your answer pending, Q-list)
```

New text:

```text
**D: not used** (operator, 4 Oct: no blockchain; borrow its techniques only)
```

Evidence:

```text
master prompt §D 'no blockchain (borrow its techniques only)'
```

Verifier note:

```text
The quote exists (Consolidation T70 row). Master prompt DECISIONS §D (Q24–Q27) says 'no blockchain (borrow its techniques only)'. §L (4 Oct) says 'Blockchain: still no chain'. The new wording matches the source.
```

##### -21 · claude/MCSA_Consolidation_v1.md

- Location: Part 5, Competition
- Kind / severity: contradiction / medium
- Touches: decided

Current text:

```text
show **three backbone primitives** live: Consent and Contact Gate, Receipts with checkpoints, Reach (retry plus offline);
```

New text:

```text
show one perfect path per role plus failure handling (26 Oct); the backbone appears only on the one 'where this goes' slide (K9).
```

Evidence:

```text
canonical 26 Oct competition demo; claude/MCSA_Coherence_Review_v1.md K9 'One "where this goes" slide.'
```

Verifier note:

```text
The quote exists (Consolidation Part 5). Canonical 26 Oct supports the competition demo text. claude/MCSA_Coherence_Review_v1.md K9 says 'One "where this goes" slide.' The Coherence Review §2 also says 'Where it goes: one slide (the rail, research, partners)'. The canonical story beats list no backbone primitives as live proof.
```

##### -22 · claude/CLAUDE_CODE_BRIEF_Security_Hardening_APS_Lessons.md

- Location: WP-1 Facts
- Kind / severity: fix_error / low
- Touches: none

Current text:

```text
`src/lib/server/triage.ts:57`
```

New text:

```text
`src/lib/server/triage.ts:56`; and change '`src/lib/server/checkin.ts:24` (`checkin.recorded`)' to '`src/lib/server/checkin.ts:29` (`checkin.recorded`)'
```

Evidence:

```text
grep: triage.ts:56 "await auditEvent(opts.raisedBy ?? 'anonymous', 'ticket.created', { ticketId })"; checkin.ts:29 "await auditEvent(accountId, 'checkin.recorded', {})"
```

Verifier note:

```text
The brief's WP-1 has 'src/lib/server/triage.ts:57' and 'checkin.ts:24'. At this snapshot, grep gives triage.ts:56 "await auditEvent(opts.raisedBy ?? 'anonymous', 'ticket.created', { ticketId })" and checkin.ts:29 "await auditEvent(accountId, 'checkin.recorded', {})". The brief's other WP-1 facts still hold: posts.ts:129 review.queued and bookings.ts:26 booking.requested.
```

##### -23 · claude/CLAUDE_CODE_BRIEF_Security_Hardening_APS_Lessons.md

- Location: title block
- Kind / severity: harmonise / medium
- Touches: none

Current text:

```text
**Written against:** a snapshot of commit `0b0dd837`.
```

New text:

```text
Append: '**Status at b467b27 (L88): WP-1…WP-8 all NOT BUILT** (no AUDIT_PSEUDONYM_KEY, known-test-secrets, FIELD_KEYS, seal(, /official, docs/security/limits.md, key-rotation.md, reencrypt-fields.mjs). This brief is the single spec for master prompt P1-03 (= WP-1) and P1-10/10b/10c (= WP-3/4/5).'
```

Evidence:

```text
repo greps returned no hits; docs/security holds only threat-model.md; tools/ has no reencrypt-fields.mjs or audit-reidentify.mjs; master prompt P1-03 restates WP-1
```

Verifier note:

```text
The quote exists (brief title block). Each 'not built' claim was checked by grep or ls. There are no hits for AUDIT_PSEUDONYM_KEY, known-test-secrets, FIELD_KEYS or X-Robots-Tag in src, config, tools or fly.toml; there is no seal( or MCS2 in crypto.ts; docs/security holds only threat-model.md; tools/ has no reencrypt or reidentify script; src/routes has no official route; tests/tier1/notifications-learn.test.ts has no crisis, ticket, distress or lexicon assertion, so WP-6 is not built either. Master prompt P1-03 restates WP-1.
```

##### -24 · claude/CLAUDE_CODE_BRIEF_Security_Hardening_APS_Lessons.md

- Location: Gated item 3
- Kind / severity: stale / low
- Touches: decided

Current text:

```text
If the handshake fails or shows a classical group, ask Fly.io or put a post-quantum-capable edge in front. That's a §12.2 decision.
```

New text:

```text
No host is chosen yet (canonical, 19 Oct). Whichever host is chosen must offer X25519MLKEM768, and the app runs on Node 22.20 or later (toolkit). Choosing or fronting a host is a §12.2 decision.
```

Evidence:

```text
canonical 'No paid hosting chosen'; claude/MCSA_Build_Toolkit_v1.md 'Node 22.20+ and a TLS host offering X25519MLKEM768' (Node version not re-verified by this reviewer)
```

Verifier note:

```text
The quote exists (brief Gated item 3). Canonical says 'No paid hosting chosen; Fly.io has no free tier'. claude/MCSA_Build_Toolkit_v1.md says 'Node 22.20+ and a TLS host offering X25519MLKEM768'. Canonical 29 Oct adopted 'the post-quantum check'. The openssl test command above the replaced sentence stays. Not checked by me: the Node 22.20 version against Node's own release notes; it is sourced only to the project toolkit, as the change itself says.
```

##### -25 · claude/CLAUDE_CODE_BRIEF_slow_network_tests.md

- Location: top
- Kind / severity: stale / low
- Touches: none

Current text:

```text
**No test throttles the connection or makes it slow or lossy.**
```

New text:

```text
Add notice: '**DONE — retire (30 Oct).** Built at L71 (tests/e2e/slow-network.spec.ts, config/network-profiles.v0.json); harsh profile sourced from a published lab preset at L78 (still not SA field data); the service worker's own requests are not throttled (L71). F-009 moved to docs/proposals/crisis-ticket-retry.md (A+B decided 17 Oct).'
```

Evidence:

```text
SESSION_STATE '1 Oct (L71): slow-network tests built'; ledger '## L78 · The "harsh" network profile, from a published preset'; config/network-profiles.v0.json caveat 'NOT South African field data'
```

Verifier note:

```text
The quote exists (slow-network brief line 9). Verified: tests/e2e/slow-network.spec.ts and config/network-profiles.v0.json exist; SESSION_STATE.md:10 says '1 Oct (L71): slow-network tests built'; ledger heading '## L78 · The "harsh" network profile, from a published preset'; the network-profiles caveat says 'NOT South African field data'; BUILD_LEDGER.md:941 says 'SERVICE-WORKER ANSWER (measured, not assumed): NOT throttled'; F-009 is in docs/proposals/crisis-ticket-retry.md (L76).
```

##### -26 · claude/CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md

- Location: §3a migration and outcome enum
- Kind / severity: contradiction / high
- Touches: decided

Current text:

```text
### 3a. Migration `db/migrations/0022_review_outcomes.sql` (clinical store)
```

New text:

```text
Retire with: 'MERGED into docs/proposals/distress-review-outcomes.md (30 Oct). Migration 0022 is taken (0022_webauthn.sql); use the next free number.' Carry into the proposal: consent re-checked at action time; race test (two parallel outcomes → one wins); a 'legacy' value code never writes; empty-directory test; outreach behind a default-off switch; 1–72 h follow-up window.
```

Evidence:

```text
db/migrations lists 0022_webauthn.sql and 0023_ai_suggestions.sql; brief enum ('professional','invited','referred','waiting','no_action','legacy') vs proposal ('professional','reached_out','referred','waiting','no_action'); master prompt P1-02 'implement docs/proposals/distress-review-outcomes.md'
```

Verifier note:

```text
The quote exists (F-008 brief §3a). db/migrations holds 0022_webauthn.sql and 0023_ai_suggestions.sql, so 0022 is taken. The brief's enum includes 'invited' and 'legacy'; the proposal's has 'reached_out' and no legacy. Every safeguard to carry over is in the brief: consent re-checked 'at action time' (§3b.1), the race test (test 10), 'Code must never write legacy' (test 9), the empty-directory test (§3b.3), 'inviteEnabled, default false', and the 1–72 h follow-up window. Master prompt P1-02 says 'implement docs/proposals/distress-review-outcomes.md'.
```

##### -27 · claude/MCSA_Coherence_Review_v1.md

- Location: §3 K4 row, plus status under the title
- Kind / severity: stale / low
- Touches: decided

Current text:

```text
One recognition system. Milestones *award* Man Power; shoutouts are the social layer; nothing else adds a new score
```

New text:

```text
One recognition system. *[29 Oct: Man Power only counts toward Fireside challenges; milestones and shoutouts don't spend or award it beyond the four earning kinds.]* Under the title add: 'Status (30 Oct): §5 decisions are recorded in MCSA_CANONICAL_DECISIONS.md, which wins; §4.1's coherence audit ran (Fix Register v1, Foundations rounds).'
```

Evidence:

```text
canonical 29 Oct 'Its only use is his share of his Fireside's challenge score'; 25 Oct earning kinds
```

Verifier note:

```text
The K4 quote exists (Coherence Review §3 table). Canonical 29 Oct says 'Its only use is his share of his Fireside's challenge score'. The 25 Oct earning kinds include 'a shoutout received', and milestones are not among them, so the note is accurate, if wordy. The status line is supported: canonical says 'Older docs are being fixed doc by doc (see MCSA_Fix_Register_v1.md)', and the K1/K2/K3/K10 decisions from §5 appear in canonical.
```

##### -29 · repo CLAUDE.md

- Location: §1 precedence list
- Kind / severity: harmonise / high
- Touches: decided

Current text:

```text
3. `MCSA-Master-Decision-Record.docx` (decision rationale)
```

New text:

```text
Insert a new item 3: '`operator/OPERATOR_DECISIONS_2026-10-19.md` (canonical decisions; later dated sections win), then the other operator/ addenda.' Make the old item 3 item 4: '`MCSA-Master-Decision-Record.docx` … (rationale only; where it disagrees with item 3, item 3 wins — see its SUPERSEDED notice)'. Renumber the rest.
```

Evidence:

```text
CLAUDE.md line 3 'Where this file or any other doc disagrees with it, that file wins' isn't reflected in §1; project doc claude/SUPERSEDED_NOTICE_MCSA-Master-Decision-Record.md exists
```

Verifier note:

```text
The quote exists in the CLAUDE.md §1 item 3 line, which continues with the Data-Lifecycle doc. CLAUDE.md:3 (READ FIRST) says 'Where this file or any other doc disagrees with it, that file wins. The LOCKED rules below are unchanged.' §1 does not reflect that, so adding the canonical file as item 3 (after operator messages and LOCKED items) makes §1 match. The 'decided' label is right. Minor: 'see its SUPERSEDED notice' points to a project doc (claude/SUPERSEDED_NOTICE_MCSA-Master-Decision-Record.md); find shows no SUPERSEDED notice in the repo.
```

##### -30 · repo CLAUDE.md

- Location: §1a missing-documents register
- Kind / severity: gap / medium
- Touches: none

Current text:

```text
**do not exist in `/docs` or anywhere on this machine** as of 16 Sep.
```

New text:

```text
All three exist in the claude.ai project since 4 Sep 2026 (MCSA_Build_and_Platform_Plan_v1.md, MCSA_Visual_System_v1.md, claude/MCSA_Screen_Design_System_v2.md). Operator action: copy them into /docs; then re-derive the tagged items. The Build Plan's 1.1, 1.2, 1.4 and never-cut lines match §2 (checked 30 Oct).
```

Evidence:

```text
Projects project_info doc list, created_at 2026-09-04 for all three; Build & Platform Plan '1.1 | Offline crisis card — sub-50KB, JS-off, click-to-call, service worker cache-first' and 'Never cut: 1.1, 1.2, 1.4, 2.2.' (Visual and Screen Design System contents not read)
```

Verifier note:

```text
The quote exists (CLAUDE.md:49). Projects project_info shows created_at 2026-09-04 for MCSA_Build_and_Platform_Plan_v1.md (08:34), MCSA_Visual_System_v1.md (09:35) and claude/MCSA_Screen_Design_System_v2.md (23:47). Re-checked the match claim: Build Plan 1.1 'sub-50KB, JS-off, click-to-call, service worker cache-first', 1.2 '≤3 taps', 1.4 'first-to-claim, timeout fallback', and 'Never cut: 1.1, 1.2, 1.4, 2.2' (2.2 is the verified directory core) all match CLAUDE.md §2 'Never cut: 1.1, 1.2, 1.4, directory core'. The change says plainly that the Visual System and Screen Design System contents were not read.
```

##### -32 · repo CLAUDE.md

- Location: §2 'Crisis numbers' bullet
- Kind / severity: safety / medium
- Touches: LOCKED

Current text:

```text
**but the second "SADAG" label is wrong**: `[number redacted]` is the Cipla Mental Health Helpline
```

New text:

```text
FLAG ONLY (LOCKED section): reword to '**but the second "SADAG" label is wrong**: that line is the Cipla Mental Health Helpline', with no digits, so numbers live only in crisis-lines.json.
```

Evidence:

```text
the same bullet: 'You never type a helpline number from memory'; ground rule 1 'No phone numbers … unless copied from a /docs file'. Digits in the constitution are a second copy that can drift.
```

Verifier note:

```text
This is a flag only, correctly labelled LOCKED: the bullet sits under '§2 Non-negotiables [LOCKED unless tagged otherwise]' → 'Product and safety', with no other tag. CLAUDE.md:64 does contain the Cipla helpline digits. I checked by script, without printing, that they equal entry [1] in docs/extracted/crisis-lines.json. Removing the digits from the constitution leaves the json as the single copy, and the label-only wording keeps the meaning. Ground rule 1 does allow numbers copied from /docs, so this is hygiene, not a rule breach.
```

##### -33 · repo CLAUDE.md

- Location: Appendix item 8
- Kind / severity: safety / low
- Touches: none (as verified)
- **Status in this register (31 Oct): adopted with a carried correction (not yet applied); touches=LOCKED (flag only).** When the operator says go, apply the label part as written. Replace the parenthetical "(never test-dialled)" with "(not yet dialled by a person)", so it states a fact, not a rule. Whether those two lines are ever dialled is the operator's open decision (Master Plan §11.w2 item 26).

Current text:

```text
[number redacted] and [number redacted] have no primary-source verification on file.
```

New text (corrected 31 Oct; this replaces the reviewer's "(never test-dialled)" wording, which is withdrawn and must not be applied):

```text
The Police and Ambulance lines have no primary-source verification on file (not yet dialled by a person).
```

Evidence:

```text
as -32; standing rule to refer to lines by label only; AUDIT_PLAN_v3 U27 no test calls to emergency lines
```

Verifier note:

```text
The quote exists (CLAUDE.md:186, appendix item 8; digits redacted in the change). I checked by script, without printing digits, that the two numbers equal crisis-lines.json entries [4] 'Police' and [5] 'Ambulance'. 'Never test-dialled' agrees with operator/AUDIT_PLAN_v3.md:68 and master prompt P0-09. The appendix is not tagged LOCKED, so the 'none' label is acceptable.
```

Note (31 Oct): the verifier accepted the reviewer's "(never test-dialled)" wording. That wording is **WITHDRAWN, do not apply** (status line above; Correction (31 Oct) row 2). The New text above already carries the corrected wording.

##### -34 · repo CLAUDE.md

- Location: §0 Scope
- Kind / severity: contradiction / medium
- Touches: LOCKED

Current text:

```text
Scope: **all screens in the mock-up working against a real backend with saved data** [LOCKED — supersedes the Build Plan's "not built for the competition" list].
```

New text:

```text
FLAG ONLY: ask the operator to confirm the scope is now 'the screens of record in Screen & Journey Inventory v2, with the mock-up's A3 avatar builder replaced by "Describe your avatar"'.
```

Evidence:

```text
canonical 20 Oct 'Screen list of record: the Claude Doc "MCSA Screen & Journey Inventory v2"'; canonical 'Avatar: "Describe your avatar" … Not the SVG builder.'
```

Verifier note:

```text
This is a flag only, correctly labelled LOCKED: CLAUDE.md:22 '[LOCKED — supersedes the Build Plan's "not built for the competition" list]'. Evidence: canonical 20 Oct 'Screen list of record: the Claude Doc "MCSA Screen & Journey Inventory v2"' and canonical 'Avatar: "Describe your avatar" ... Not the SVG builder.' It only asks the operator to confirm and does not change the LOCKED text.
```

##### -35 · repo CLAUDE.md

- Location: §5 first bullet
- Kind / severity: stale / medium
- Touches: decided

Current text:

```text
Consent screens exactly as mocked (A2/A2b): plain-language notice (s18)
```

New text:

```text
Consent screens per the canonical decisions (one consent screen with per-topic cards, 4 Oct §N; onboarding per 24 and 26 Oct: 18+ before any content, Help before every gate, the account only when he posts, books or joins a crew): plain-language notice (s18)
```

Evidence:

```text
master prompt §N 'One consent screen (replaces A2 + A2b)'; canonical 24 Oct onboarding 'ask when it helps him'; 26 Oct onboarding fork
```

Verifier note:

```text
The quote exists (CLAUDE.md §5). Sources: master prompt §N '1. One consent screen (replaces A2 + A2b)'; canonical 24 Oct 'one-tap 18+ confirmation before any content (Help stays reachable before it)', 'Help before every gate', 'The account is asked for only when he posts, books or joins a crew'; 26 Oct 'Man: 18+ check and POPIA consent'. The s18/s11/s26/s27 obligations in the bullet are kept. §5 is not LOCKED-tagged, and the canonical file wins over CLAUDE.md per its READ FIRST line.
```

##### -37 · repo CLAUDE.md

- Location: §9
- Kind / severity: harmonise / low
- Touches: decided

Current text:

```text
data-cost respect (no polling loops, no autoplay, aggressive caching)
```

New text:

```text
data-cost respect (no polling loops; no autoplay except next-lesson autoplay on Wi-Fi and not in battery saver, unless he turns it on, per the 25 Oct decision; aggressive caching)
```

Evidence:

```text
canonical 25 Oct 'Autoplay: next-lesson autoplay only on Wi-Fi and not in battery saver … This file overrides CLAUDE.md's "no autoplay"'
```

Verifier note:

```text
The quote exists (CLAUDE.md:153). Canonical 25 Oct says 'Autoplay: next-lesson autoplay only on Wi-Fi and not in battery saver; he can turn it on anywhere. This file overrides CLAUDE.md's "no autoplay"'. Minor: the new text leaves out 'he can turn it on anywhere'. That makes CLAUDE.md slightly stricter than the decision, not looser. Suggest adding 'unless he turns it on'.
```

##### -39 · repo docs/HANDOVER.md

- Location: §1
- Kind / severity: safety / medium
- Touches: none

Current text:

```text
Set `AGE_POLICY=18_PLUS` and a 32+ character `SESSION_SECRET` in `.env` (the server refuses to start without them).
```

New text:

```text
Append: '**A human sets these. A build agent (Claude Code) never opens, reads or prints .env; it asks the operator.**'
```

Evidence:

```text
claude/MCSA_Build_Toolkit_v1.md 'Our rule: never read .env'; CLAUDE.md §4 'Secrets: env vars only … no secret ever in client code'
```

Verifier note:

```text
The quote exists (docs/HANDOVER.md:29). The toolkit row for repomix says 'Our rule: never read .env'. CLAUDE.md §4 says 'Secrets: env vars only ... .env git-ignored'. The appended sentence adds a build-agent rule consistent with both, and CI supplies its own env, so tests do not depend on an agent reading .env.
```

##### -40 · repo docs/HANDOVER.md

- Location: §0 'What you need' (and package.json engines)
- Kind / severity: optimise / low
- Touches: none

Current text:

```text
Node 22, npm, git.
```

New text:

```text
Node 22.20 or later (post-quantum TLS support per the build toolkit), npm, git. Also propose package.json "engines": { "node": ">=22.20" } and pinning the Dockerfile base to a 22.x minor of at least 22.20.
```

Evidence:

```text
package.json '"node": ">=20"'; Dockerfile 'FROM node:22-bookworm-slim'; toolkit 'Node 22.20+' (not re-verified against Node release notes)
```

Verifier note:

```text
The quote exists (docs/HANDOVER.md:9). Verified: package.json has '"engines": { "node": ">=20" }'; Dockerfile lines 3 and 11 have 'FROM node:22-bookworm-slim'. Canonical 29 Oct says 'post-quantum needs no library, only the existing Node 22.20+'. It is a proposal only and adds no dependency. Not verified: the 22.20 threshold against Node's release notes (sourced to the project toolkit, as stated). Note: if TLS ends at a host proxy, the host's TLS, not Node's, decides post-quantum support.
```

##### -41 · repo docs/DEPLOY.md

- Location: line 3 header
- Kind / severity: stale / medium
- Touches: decided

Current text:

```text
Approved in session 23 Sep 2026 for one app + one Postgres in a South African region.
```

New text:

```text
Add before it: '**Status (19 Oct onward): not in use.** No paid hosting is chosen and the demo runs from the laptop; Fly.io has no free tier. This runbook applies only if the operator chooses Fly, and §12.2 then applies afresh.'
```

Evidence:

```text
canonical 'Cash: none right now. No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop.'; Fix Register F9 'Hosting: "Fly jnb" as the decided host or deploy step'
```

Verifier note:

```text
The quote exists (docs/DEPLOY.md:3). Canonical says 'Cash: none right now. No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop.' L88 (17 Oct) mentions 'a demo deployment, §12.2'. The 19 Oct canonical line is later and wins. The 'decided' label is right.
```

##### -42 · repo docs/DEPLOY.md

- Location: §4 Deploy
- Kind / severity: fix_error / low
- Touches: none

Current text:

```text
The release command runs migrations 0001–0013 and provisions the six store roles
```

New text:

```text
The release command (node tools/migrate.mjs && node tools/provision-db.mjs) runs every migration in db/migrations (0001–0023 at L88) and provisions the six store roles
```

Evidence:

```text
db/migrations ends at 0023_ai_suggestions.sql; fly.toml 'release_command = "node tools/migrate.mjs && node tools/provision-db.mjs"'; handover-drift checks bash blocks only
```

Verifier note:

```text
The quote exists (docs/DEPLOY.md:55). fly.toml:23 has 'release_command = "node tools/migrate.mjs && node tools/provision-db.mjs"'. tools/migrate.mjs:5,26 'Applies db/migrations/*.sql in name order' (readdirSync, all .sql). db/migrations ends at 0023_ai_suggestions.sql. scripts/audit/handover-drift.mjs:14 checks only the bash blocks of HANDOVER.md, which is why the stale DEPLOY line was not caught.
```

##### -43 · repo docs/DEPLOY.md

- Location: §6 AI bullet
- Kind / severity: contradiction / medium
- Touches: decided

Current text:

```text
To show the moderator assistant on demo content: `fly secrets set ANTHROPIC_API_KEY=…` (you type it; never commit it), then set `AI_MODE = "synthetic"`.
```

New text:

```text
AI stays off. Moderator AI is 'none for now' (operator, 19 Oct) and demo AI spend is $0, so don't set an AI key. `live` still refuses to start without the lawyer's sign-off in config/ai-governance.v0.json.
```

Evidence:

```text
canonical 'Moderator AI: none for now (no cash, no resources)'; canonical 'Demo: synthetic data only; avatars pre-made; AI spend $0.'
```

Verifier note:

```text
The quote exists (docs/DEPLOY.md:74). Canonical says 'Moderator AI: none for now (no cash, no resources)' and 'Demo: synthetic data only; avatars pre-made; AI spend $0.' The 'live refuses to start without the lawyer's sign-off in config/ai-governance.v0.json' clause is kept from the original line.
```

##### -44 · repo docs/gate0/00-README.md

- Location: after the GATE PASSED box
- Kind / severity: stale / low
- Touches: none

Current text:

```text
> **GATE PASSED — operator, 16 Sep 2026:**
```

New text:

```text
Append: '> **Status (30 Oct):** history of Gate 0. Changed since: 02 → Screen & Journey Inventory v2 is the screen list of record (20 Oct); 03 → six stores (monitor added); 04 → staff passkeys (L74), with staff recovery requiring the second factor (Q14, not yet built); 05 → revised by the 17 Oct and 25 Oct storage decisions (see 05).'
```

Evidence:

```text
canonical 20 Oct 'Screen list of record'; ledger '## L74 · Passkeys for staff'; master prompt Q14 'require the second factor for staff recovery'; ledger L88
```

Verifier note:

```text
The quote exists at the start of docs/gate0/00-README.md:27. It is appended after the operator's GATE PASSED line, not rewritten. Verified: canonical 20 Oct 'Screen list of record'; six schemas (0001 + 0011); ledger '## L74 · Passkeys for staff'. Q14 is not built: identity.ts:129 recoverWithCode takes a handle, code and passphrase only, with no second factor. L88 records the 17 Oct storage changes, and canonical Q51 (25 Oct) records the last-seen data.
```

##### -45 · repo docs/gate0/01-stack-recommendation.md

- Location: Approved dependency list
- Kind / severity: optimise / medium
- Touches: none

Current text:

```text
**Approved dependency list (additions beyond this need §12.3):**
```

New text:

```text
Add: '**Later approvals (register):** otplib (L41), @simplewebauthn/* (L74), @anthropic-ai/sdk (L75, AI_MODE off), fast-check, @stryker-mutator/* (L80/L85), Rive (24 Oct, not installed), ESLint/Prettier/svelte-check/@types/node/OpenTelemetry (approved 29 Sep, not installed). node-pg-migrate was approved but not used (tools/migrate.mjs). Proposed guard: a deps-approved audit that fails CI if package.json names a package missing from this register.' Also decide whether @anthropic-ai/sdk stays a production dependency while moderator AI is 'none for now'.
```

Evidence:

```text
package.json deps @anthropic-ai/sdk, @simplewebauthn/browser, @simplewebauthn/server, argon2, otplib, pg, zod; dev includes @stryker-mutator/core, fast-check; ledger L41 'MFA on privileged roles (otplib, §12.3 lifted)'; canonical 24 Oct 'Rive approved for celebrations'; Master Build Plan v1 rule 4
```

Verifier note:

```text
The quote exists (docs/gate0/01-stack-recommendation.md:32). Each register entry was checked: L41 'otplib, §12.3 lifted'; L72 'DEPENDENCIES ... @simplewebauthn/server and @simplewebauthn/browser ... @anthropic-ai/sdk'; L74 and L75 install them; L80 'fast-check approved'; L85 'StrykerJS approved'; canonical 24 Oct 'Rive approved for celebrations'; Backend Spec 'APPROVED ... 29 Sept 2026 (§12.3): @types/node, ESLint, Prettier, svelte-check and OpenTelemetry'. package.json shows none of the 29 Sep items and no node-pg-migrate (tools/migrate.mjs is its own runner). The proposed audit adds no dependency.
```

##### -49 · repo docs/proposals/bigbro-mentorship.md

- Location: How a man gets one; supervision; thread
- Kind / severity: stale / medium
- Touches: decided

Current text:

```text
a hard cap of 3 mentees each, config
```

New text:

```text
'cap per grootman set by the coordinator (number OPEN, 19 Oct; config empty until set)'; replace 'a moderator can open a mentor thread with a logged reason' with 'a supervisor may read a mentor thread only after a report or a safety concern, with the read logged and the mentee told; no routine reading (24 Oct)'; replace the opened_by=mentee rule with 'a grootman may message first within a pairing (Q67)'; add 'matching and coordination by the founders for now, a paid coordinator once funded (19 Oct); grootmen are paid, screened and trained (19, 26 Oct); grootman tasks non-clinical only (24 Oct)'. Keep 'still a §12.6 design stop'.
```

Evidence:

```text
canonical 19 Oct 'Grootman caseload: a small cap per grootman, set by the coordinator (number OPEN)'; 'Grootman coordination: the founders, for now'; 24 Oct 'Mentor conversations: a supervisor may read them only after a report or a safety concern'; master prompt Q67 'a grootman may message first within a pairing'; canonical 'Grootman rules: still a §12.6 design stop'
```

Verifier note:

```text
The quotes exist (bigbro-mentorship.md:17 'a hard cap of 3 mentees each, config'; :12 'a moderator can open a mentor thread with a logged reason'; :18 'opened_by = mentee'). Every replacement is sourced: canonical 19 Oct 'a small cap per grootman, set by the coordinator (number OPEN)'; 24 Oct 'Mentor conversations: a supervisor may read them only after a report or a safety concern, with the read logged and the mentee told. No routine reading.'; master prompt Q67 'a grootman may message first within a pairing' (canonical is silent, so it stands); 19 Oct 'Grootman coordination: the founders, for now'; 19 Oct 'All paid' covering grootmen; 26 Oct 'Grootmen are screened and trained'; 24 Oct 'Grootman tasks are non-clinical only'. The §12.6 stop is kept.
```

##### -50 · repo docs/proposals/staff-trust-screens.md

- Location: title; ST7; ST1
- Kind / severity: stale / medium
- Touches: decided

Current text:

```text
`config/staff-load.v0.json`, operator-owned, **empty until set**: `distressReviewPerShift`
```

New text:

```text
Title: 'approved by the operator 4 Oct (Q60: "ST1–ST7: approved"); build per this design'. ST7: 'the number is set by the clinical lead (OPEN, 26 Oct); on reaching it the queue offers a 10-minute pause and routes new items to others if anyone else is on; it never blocks a crisis item when nobody else is on.' ST1: 'one shared "what the system watches about you" page for all roles, grootmen included (24 Oct merge MD-21)'.
```

Evidence:

```text
master prompt 'Q60 ST1–ST7: approved.'; canonical 26 Oct 'Moderator exposure: after a set number of distress items in a shift, the queue offers a 10-minute pause … The clinical lead sets the number (OPEN)'; 24 Oct merges list
```

Verifier note:

```text
The quote exists (staff-trust-screens.md:38). Master prompt §F says 'Q60 ST1–ST7: approved.' Canonical 26 Oct says 'Moderator exposure: after a set number of distress items in a shift, the queue offers a 10-minute pause and routes new items to others if anyone else is on. It never blocks a crisis item when nobody else is on. The clinical lead sets the number (OPEN).' Canonical 24 Oct merges say 'one staff "what the system watches about you" page for all roles, grootmen included (MD-21...)'. Note: the moderators-on-distress-queue tension raised in -09 applies here too.
```

##### -51 · repo docs/proposals/staff-notice-consent.md

- Location: Decision requested 3
- Kind / severity: stale / low
- Touches: decided

Current text:

```text
3. Whether the moderator invitation is a link the operator issues, or a handle the operator pre-creates (today's seed does the latter).
```

New text:

```text
3. Answered 26 Oct: a moderator joins by an invite link from an admin (screened during hiring) → notice and agree → role consents → customisation. Flexes are opt-in per staff member (26 Oct); add 'Flexes' to the optional consents.
```

Evidence:

```text
canonical 26 Oct 'Moderator: joins by an invite link from an admin (screened during hiring)'; 26 Oct 'Flexes are opt-in for each staff member.'
```

Verifier note:

```text
The quote exists (staff-notice-consent.md:53). Canonical 26 Oct says 'Moderator: joins by an invite link from an admin (screened during hiring) → notice and agree → role consents → customisation.' and 'Flexes are opt-in for each staff member.' Adding Flexes to the optional consents is a direct way to apply the opt-in.
```

##### -52 · repo docs/proposals/justification-presets.md

- Location: The control today
- Kind / severity: stale / low
- Touches: decided

Current text:

```text
Every clinical view on `/expert` and every opening of `/review` or `/moderate` requires a typed reason
```

New text:

```text
Append: 'Decided 25 Oct (frequency): pros type a reason once per case (later opens still logged; threads he's already in need none); moderators and admin /verify type one reason per queue per shift; the distress queue asks once per item. Presets remain this proposal's open question.'
```

Evidence:

```text
canonical 25 Oct 'The typed reason is asked once per case'; 'One typed reason per queue per shift'; Q44 'Distress queue … asked once per item'; Q50 'Admin /verify: one typed reason per queue per shift'
```

Verifier note:

```text
The quote exists (justification-presets.md:7). Canonical 25 Oct says 'The typed reason is asked once per case; every later open is still logged. "Ask an expert" and session threads he's already part of need no extra reason.'; 'One typed reason per queue per shift'; Q44 'asked once per item'; Q50 'Admin /verify ... one typed reason per queue per shift'. Presets are correctly left open.
```

##### -54 · repo docs/proposals/help-without-speech.md

- Location: end
- Kind / severity: gap / low
- Touches: none

Current text:

```text
Until then this stays a proposal and the honesty report says the help path assumes a man can speak or type.
```

New text:

```text
Append: 'Related: master prompt v2 P1-29 (a text route to emergency services, numbers only from a verified primary source) and claude/MCSA_USSD_Layer_Spec_v1.md (DRAFT, 28 Oct). Build them together so there is one non-speech route design.'
```

Evidence:

```text
master prompt 'P1-29 Card additions: a text route to emergency services and a children's helpline'; canonical '28 Oct — USSD layer'
```

Verifier note:

```text
The quote exists (help-without-speech.md, Decision requested). Master prompt §K says 'P1-29 Card additions: a text route to emergency services and a children's helpline. Numbers only from a verified primary source and human-dialled'. Canonical says '28 Oct — USSD layer (spec: claude/MCSA_USSD_Layer_Spec_v1.md; DRAFT, nothing built)'. 'Build them together' is a recommendation, labelled as one.
```

##### -55 · repo operator/AUDIT_PLAN_v3.md

- Location: Source freeze
- Kind / severity: stale / low
- Touches: operator_words

Current text:

```text
- **Branch:** `build/st5` at `0b0dd837ab2f10305f3c3bea63bdd2fd7371da15`.
```

New text:

```text
PROPOSAL ONLY (operator words, filed verbatim): no edit. Add a companion operator/AUDIT_PLAN_v3_STATUS.md, written by Claude Code and approved by the operator: 'F-001 fixed L58; U31 done L68; U4 database half L69; harsh profile L78; F-007 measured (see presort-spelling-tolerance); the source freeze is history.'
```

Evidence:

```text
ledger headings L58, L68, L69, L78; file header 'Filed verbatim.'
```

Verifier note:

```text
The quote exists (operator/AUDIT_PLAN_v3.md:25). The header says 'Filed verbatim.', so leaving the doc untouched and labelling this operator_words is correct. Ledger headings: L58 'F-001: the Tier-1 crisis-spine test now tests the pre-sort posts actually use'; L68 'Test effectiveness (audit plan U31)'; L69 'U4 database half'; L78 'harsh network profile'. F-007's measured numbers are in docs/proposals/presort-spelling-tolerance.md ('The measured problem'). Proposal only.
```

#### 3. Unconfirmed (not applied)

##### -48 · repo docs/proposals/distress-review-outcomes.md (unconfirmed)

- Location: Reach out row; storage; page
- Kind / severity / touches: stale / high / decided
- Why unconfirmed: most of it is sourced, but 'this is pro screen PR-10' could not be verified (the Screen & Journey Inventory v2 was not in the corpus), and the canonical file does not say the ask-first notice covers distress-review items. Needs the operator.

Current text:

```text
| **Reach out** | Sends him one message from a fixed list of approved lines, through the staff thread rules (`dm.ts`: staff never initiate today, so this needs that rule widened for this one case) |
```

Proposed text (not applied):

```text
Reach out → 'Sends him the ask-first notice ("Someone from MCSA would like to check in. Open to it?"); yes opens a care thread, no shows the help card. No exception to staff_never_initiates is needed for the message itself (19 Oct).' Add: 'Reviewers: the on-call professional rota only (19 Oct); this is pro screen PR-10, five outcomes, no default (25 Oct Q45).' 'Opening: a typed reason once per item (25 Oct Q44).' Merge the F-008 brief's safeguards (-26). Storage: 'next free migration number (0022 is taken); add "legacy" for rows reviewed before the migration, never written by code'. Flag: operator to confirm the ask-first notice covers distress-review items.
```

Evidence:

```text
canonical 19 Oct 'Reaching a man (closes the "staff never initiate" hole)'; 'Distress queue: the on-call rota only'; 25 Oct 'PR-10 (Q45): five outcomes, no default'; 'Distress queue (Q44, /review): the typed reason is asked once per item.'; db/migrations/0022_webauthn.sql
```

Verifier note:

```text
The Reach out quote exists (distress-review-outcomes.md table; quote ends at the cell boundary). Most of the change is sourced: 19 Oct 'Reaching a man' notice; 'Distress queue: the on-call rota only'; Q44 'the typed reason is asked once per item'; db/migrations/0022_webauthn.sql is taken; 'legacy' comes from the F-008 brief. It honestly flags that canonical lists the ask-first triggers as worried flag, rally request and claimed ticket, not distress-review items. I could not verify 'this is pro screen PR-10'. Canonical says only 'PR-10 (Q45): five outcomes, no default, a named R3 exception', and the Screen & Journey Inventory v2 (a Claude Doc) is not in the corpus. A project_search returned nothing linking PR-10 to /review. The five-outcome count fits, but the screen mapping is an inference.
```

Unconfirmed review notes (from the group's 'unverified' list):

1. The canonical decisions contradict themselves on moderators and the distress queue: 19 Oct 'Distress queue: the on-call rota only' vs 26 Oct 'Moderator exposure: after a set number of distress items in a shift'. Needs an operator ruling before P1-31 or ST7 is built.
2. Toolkit order ('Guardrails into CI first') vs canonical 29 Oct 'crisis path first': canonical wins; proposed running them in parallel.
3. Whether the 19 Oct ask-first notice covers distress-review items (the 19 Oct list names worried flags, rally requests and claimed tickets only).
4. 'Node 22.20+' for post-quantum TLS is relied on from claude/MCSA_Build_Toolkit_v1.md; not re-checked against Node release notes (WebFetch only accepts URLs already in the conversation).
5. Contents of MCSA_Visual_System_v1.md and claude/MCSA_Screen_Design_System_v2.md not read; only their existence in the project since 4 Sep was confirmed via project_info.
6. docs/consolidation/ copies (excluded by rule) not read; they may differ from the project copies the master prompt cites.
7. The canonical file's 'Also in force' list doesn't state whether the 3–4 Oct DECISIONS block (Q1–Q95) remains in force where not superseded; change -02 proposes a rule the operator must confirm.
8. Not saved to corpus (inline-only, exact re-typing not guaranteed): claude/CLAUDE_CODE_MASTER_PROMPT_v2.md, claude/MCSA_Master_Build_Plan_v1.md, claude/MCSA_Consolidation_v1.md. A verifier should re-read them with project_read.
9. Corpus copies of canonical decisions, coherence review and toolkit came from /home/claude/up; matched on size, line count and distinctive tail lines, not byte for byte against project_read.
10. Change id A1_build_instructions-16 was not used (numbering gap only; no finding missing).

#### 4. Refuted (not used)

- -01 (claude/CLAUDE_CODE_MASTER_PROMPT_v2.md): Master Prompt v3 drops v2's unit specs, acceptance tests and extra stops, points to files the repo does not have, and leaves out the 30 Oct 'installing ponytail is a §12 approval' condition.
- -03 (claude/CLAUDE_CODE_MASTER_PROMPT_v2.md): Points the build agent to claude/MCSA_Build_Plan_v3.md, which does not exist in the repo and is itself refuted.
- -08 (claude/CLAUDE_CODE_MASTER_PROMPT_v2.md): Says 'do not create a 2026-10-04 decisions file', leaving the in-force 3-4 Oct decisions with no home in the repo.
- -10 (claude/MCSA_Build_Plan_v2.md): Makes tsc blocking in CI without first fixing the known type errors (no @types/node), so every run would fail, crisis fixes included.
- -11 (claude/MCSA_Build_Plan_v2.md): Build Plan v3 silently drops 18 units from v2 Phases 2 and 3 and inserts a phase before the brotherhood backend without an operator decision.
- -12 (claude/MCSA_Build_Plan_v2.md): Claims P0-03 is done; the 3-4 Oct decisions file was never written and SESSION_STATE still says L75.
- -17 (claude/SUPERSEDED_NOTICE_MCSA_Master_Build_Plan_v1.md): Claims Wave 0 S1 to S3 is restored as G-01, but G-01 covers only S2, and it depends on refuted v3.
- -20 (claude/MCSA_Consolidation_v1.md): Says 'the backbone ... is a later roadmap'; canonical 27 Oct names only the medical information rail and Africa-wide, so this would quietly demote consent work.
- -28 (repo CLAUDE.md): Puts a dead pointer (Build Plan v3, not a repo path) into CLAUDE.md.
- -31 (repo CLAUDE.md): Cites 0001_stores.sql for six schemas (monitor is in 0011) and wrongly describes the monitor's access as definer functions only.
- -36 (repo CLAUDE.md): Ends with a pointer to refuted Build Plan v3; the L7 to L88 range was not verified.
- -38 (repo CLAUDE.md): Lists ponytail under 'Use' without the §12 approval condition, which would read as permission to install it.
- -46 (repo docs/gate0/05-device-storage-policy.md): Adds an unencrypted on-phone row for condition-named accessibility presets with no source; that is a new privacy choice.
- -47 (repo docs/proposals/crisis-ticket-retry.md): Rewrites a crisis-path consent rule and drops 'clinician and lawyer to confirm'; the late-ticket line is an inference.
- -53 (repo docs/proposals/expert-assignment.md): Removes the safeguard that a capped pro stays on the Tier-1 broadcast, without naming the trade-off.
- -56 (repo operator/OPERATOR_RESILIENCE_v1.md): Lists GD3 and LD1 as built; the ledger says 'GD3 draft' and 'LD1 decision'.

#### 5. Files not fully read

- repo_st5/SESSION_STATE.md: consulted only: head (~30 lines) and tail (~40 lines) for ledger position and status
- repo_st5/BUILD_LEDGER.md: consulted only: entry headings plus L88 in full (229 KB file; not assigned)
- repo_st5/package.json, Dockerfile, fly.toml, db/migrations listing, scripts/audit listing, tools listing, config listing, targeted src greps: consulted for evidence only
- Also not read by the reviewer: docs/consolidation/ copies (excluded by rule); contents of MCSA_Visual_System_v1.md and claude/MCSA_Screen_Design_System_v2.md (existence only). Not saved to the corpus, so a verifier should re-read with project_read: claude/CLAUDE_CODE_MASTER_PROMPT_v2.md, claude/MCSA_Master_Build_Plan_v1.md, claude/MCSA_Consolidation_v1.md.

### W1.2 A2 Build state and audits — register (wave 1, 30 Oct 2026)

Source: `/home/claude/rev/w1in/A2_build_state_and_audits.json` and the group report `/home/claude/rev/clusters/A2_build_state_and_audits.md`. Change ids are written short: "05" means `A2_build_state_and_audits-05`.

**Limits first.**
- Only changes the verifier marked verified are given in full below. One change is unconfirmed, 17 are refuted and are not used.
- The reviewer did not run the build, tests or audits; counts were recomputed by reading files (report, "Limits, first").
- Project-doc quotes were checked against transcribed copies, not the originals; three crisis or emergency numbers in those copies were replaced by labels (report, "Limits, first"). No phone number is typed in this file.
- Four sources were not read in full (list at the end).
- Some verdicts say "revise" but have no verified change yet (moderator runbook, Stryker report). Those need a re-drafted change.

#### 1. Register (one row per resource)

| Resource | Verdict | Reason | Adopted into the plan (not yet applied to the doc) |
|---|---|---|---|
| `claude/MCSA_Audit_U0_Build_and_Test_Reproduction.md` | keep | Dated reproduction record (29 Sep, 0b0dd837); every figure re-counts from its own logs and matches ledger L55/L56. Its avatar-parts note is moot after the avatar decision, but a dated record should not be rewritten. | none |
| `claude/MCSA_Fix_Register_v1.md` | revise | Header says nothing is fixed though its Progress sections show fixes; several Still-open items were closed by 24–29 Oct decisions; inventory count 523 recounted to 524 (changes 35–38). | 35, 36, 37, 38 |
| `claude/MCSA_Ecosystem_Audit_Plan_v1.md` | revise | Status '1 done' is stale (U4 db half, U31 done; U15/U16/U18/U21c partial); F-001 fixed; U21b decided; unsourced CLAUDE.md attribution in U27; old avatar/age/name wording (changes 29–34). Not applied: 29, 32, 33, 34 (refuted). | 30, 31 |
| `claude/MCSA_Offline_Demo_Plan_v1.md` | merge into claude/MCSA_Showcase_Readiness_v1.md (as its offline-units section in a v2) | Same day and topic as Showcase Readiness with overlapping units and conflicting orders; after changes 39–47, fold its units and rubric into Showcase Readiness v2 and leave a superseded notice. Not applied: 47 (refuted). | 39, 40, 41, 42, 43, 44, 45, 46 |
| `claude/MCSA_Showcase_Readiness_v1.md` | revise | Its §8 is 'in force' per the canonical file, so it survives; needs the 29 Oct crisis-first order, the corrected lexicon figure, 25 Oct supersessions and two demo-visible false lines (changes 48–53). Not applied: 50 (refuted). Change 40 names the same "5 browsers" wording at Showcase §7 item 14. | 48, 49, 51, 52, 53 |
| `repo:SESSION_STATE.md` | revise | The handoff file Claude Code reads first is a month stale: header 23 Sep, ledger L75, next work as of 2 Oct, asks for a Fly deploy and AI spend the operator closed (changes 01–11). Not applied: 01, 03, 04, 07, 09, 11 (refuted); 02 (unconfirmed). | 05, 06, 08, 10 |
| `repo:BUILD_LEDGER.md` | keep | Append-only and accurate except L88's '31/31 audits'; fix by appending a correction entry (change 12). | 12 |
| `repo:docs/audit/U4-db-grants.md` | keep | Correct generated output (42 rows, 5 flags explained); regenerate after the least-privilege fix (change 14). | 14 |
| `repo:docs/runbooks/backup-restore.md` | revise | Assumes the Fly jnb host; no host is chosen (change 19). | 19 |
| `repo:docs/runbooks/breach.md` | keep | Accurate, states what is missing, references resolve. | none |
| `repo:docs/runbooks/game-day.md` | revise | Ignores the five automated CI drills; lacks claim-lease and live DB-restart scenarios (change 18). | 18 |
| `repo:docs/runbooks/moderator.md` | revise | Puts moderators on the distress queue, contradicting the 19 Oct decision; silent on the off-by-decision AI button (changes 15, 17). Both proposed changes (15, 17) were refuted as written, so the "revise" verdict has no verified text yet. Change 16 (the /review access code) was also refuted. | none |
| `repo:docs/benchmarks/gap-report.md` | revise | Status box stops at 30 Sep; §5 says the build has no AI, false since L75 (changes 20, 21). Not applied: 20 (refuted). | 21 |
| `repo:docs/demo/monitoring-report.md` | revise | 21 Sep copy (6 of 6, 10 detectors); CI now detects 8 of 8 with 16 configured detectors (change 22). | 22 |
| `repo:docs/demo/stryker-report.md` | revise | Crisis spine, check-in and crypto unmeasured; add an honest line and measure them first (change 24). The proposed change (24) was refuted as written, so the "revise" verdict has no verified text yet. | none |
| `repo:docs/demo/redteam-presort.md` | keep | All sums recompute; lexicon unchanged since the run (27 terms). | none |
| `repo:docs/demo/roster-optimisation.md + roster-proposed.json` | keep | Synthetic, labelled, consistent with config (hour caps sum to 152). | none |
| `repo:docs/demo/extraction-accuracy.md, extraction-routing.md, mutation-report.md, restore-drill.md` | keep | Generated, consistent, honest about n = 0 and limits; boundary sentence handled as an operator-words proposal (change 23). | 23 (operator-words proposal only) |
| `repo:operator/BENCHMARKS_v1.1.md` | keep | Operator's register filed verbatim; only a receipt line proposed (change 54). | 54 (operator-words proposal only) |
| `repo:operator/OPERATOR_SHOWCASE_v1.md` | retire | Already a tombstone; replaced by OPERATOR_SHOWCASE_v2.md, the only file that links it. Delete when that link is removed. | none |
| `repo:operator/OPERATOR_SHOWCASE_v2.md` | keep | Executed in L23–L28; operator's words; verbatim boundary line is change 23. | 23 (operator-words proposal only) |
| `repo:config/` | revise | Changes 25 (load-shed never-shed list), 26 (retention vs 7-day undo), 27 (lifecycle knownGap), 28 (copy-overrides confidentiality overclaim). All other config files keep. Change 25 also edits src/lib/server/load-shed.js, where the never-shed list lives. | 25, 26, 27, 28 |
| `repo:scripts/audit/` | revise | run-all should fail on SKIP in CI and print its own N of N (changes 12, 13); db-grants should flag writes on views over audit.log (change 14). | 12 (its GUARD line), 13, 14 |
| `repo:tests/` | keep | 74 files (34 e2e incl. 2 helpers, 26 Tier-1, 10 unit, 4 fixtures). No F-009/DG1/queue-order tests yet, expected and covered by change 03's test-first order. Change 03, which set the test-first order for the missing tests, was refuted; test-first is still required by changes 25 and 45 and by CLAUDE.md §7. | none |

Note: register reasons were written before verification and sometimes cite change numbers that were later refuted; the "Adopted into the plan (not yet applied to the doc)" column (renamed 31 Oct from "Applied changes") and the notes added to each reason are the authority on what is adopted.

#### 2. Verified changes, in full

Each change is a full replacement of the named text. "Touches" says whether it touches a decided item (`decided`), the operator's own words (`operator_words`, proposal only, never applied without the operator) or neither (`none`). The verifier's note is kept because several notes carry a needed adjustment.

##### 05 — repo:SESSION_STATE.md

- **Location:** ## Next build work → Waiting on the operator, item 5
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
5. The F-009 brief (`docs/proposals/crisis-ticket-retry.md`); the AI eval spend; the lawyer items; the earlier items below.
~~~~

**New text:**

~~~~text
5. ~~The F-009 brief~~ — decided 17 Oct: Option A+B (retry while open + kept on the phone until signal); build it as item 3 of 'Next build work'. ~~The AI eval spend~~ — closed 19 Oct: AI spend $0 and no moderator AI for now. Still open: the lawyer items; the earlier items below.
~~~~

**Evidence:** canonical 'Also in force': 'the offline crisis ticket, retried while the app is open and kept on the phone until signal (F-009 A+B)'; 19 Oct 'Moderator AI: none for now'; 'AI spend $0'.

**Verifier's note:** The quote is at SESSION_STATE.md:133. Canonical line 143 has F-009 A+B, and line 173 has "F-009, decided 17 Oct". Canonical line 80 has "Moderator AI: none for now" and line 14 has "AI spend $0". The eval spend is the accuracy run that SESSION_STATE.md:9 says "awaits the operator".

##### 06 — repo:SESSION_STATE.md

- **Location:** ## Honest limits of "green"
- **Kind / severity:** fix_error / medium
- **Touches:** none

**Current text:**

~~~~text
Six crisis numbers still unverified (§12.4). Roster demo-seeded. Broadcast is DB state + dashboard, not a queue worker yet. No MFA on expert role yet (M3). Not load-tested.
~~~~

**New text:**

~~~~text
Seven crisis numbers still unverified (§12.4; the GBV row made it seven, L16). Roster demo-seeded. Broadcast is DB state + dashboard, not a queue worker yet. Staff second factor is built (TOTP L41, passkeys L74); recovery still bypasses it (operator decision H5, re-raised in L84). Load: measured on CI hardware only (L36), never a capacity claim.
~~~~

**Evidence:** BUILD_LEDGER L16 'now 7 numbers'; L41; L74; L84 'Recovery code vs second factor ... Kept as is by operator decision H5'; L36 'Measured (CI hardware ...; never a capacity claim)'.

**Verifier's note:** The quote is at SESSION_STATE.md:87. Each cited fact checks out: L16 "now 7 numbers" (:184); TOTP MFA in L41 (:482-486); passkeys in L74; L84 "Kept as is by operator decision H5" (:1405); L36 "never a capacity claim" (:438).

##### 08 — repo:SESSION_STATE.md

- **Location:** ## §12.4 re-dial list (as of L20)
- **Kind / severity:** safety / medium
- **Touches:** decided
- **Status in this register (31 Oct): HELD, not applied. touches=LOCKED (flag only).** It is framed as a proposal, but it would still put a "police and ambulance lines are never test-called" proposal into SESSION_STATE and narrow the dial step to "the five helplines". Held with Master Plan §11.w2 item 26 until the operator rules.

**Current text:**

~~~~text
All **seven** card numbers still need a human re-dial.
~~~~

**New text:**

~~~~text
All **seven** card numbers still need human verification before launch. The five helplines are dialled by a person (§12.4). **Proposal for the operator:** the police and ambulance lines are emergency services, so a person verifies them against a primary government source and never makes a test call, which would tie up an emergency line. §12.4 stays as written until the operator decides.
~~~~

**Evidence:** operator/AUDIT_PLAN_v3.md:68 (operator's plan, U27): 'no test calls to' the police and ambulance lines; CLAUDE.md §12.4 'a human dials them'; SESSION_STATE '... have no primary-source verification on file at all'.

**Verifier's note:** The quote is at SESSION_STATE.md:91. operator/AUDIT_PLAN_v3.md:68 (operator-filed) does say there are to be no test calls to the police and ambulance lines. A grep confirms CLAUDE.md has no such rule; §12.4 says "a human dials them". The text is framed as a proposal and keeps §12.4 as written until the operator decides, so nothing LOCKED is weakened. The lines are named by label only. The "decided" label fits: it touches the §12.4 stop.

##### 10 — repo:SESSION_STATE.md

- **Location:** ## Waiting on the operator, item '3.'
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
3. Avatar art at ~96 px WebP (landing now downloads ~1 MB of avatar PNGs on first visit)
~~~~

**New text:**

~~~~text
3. Landing weight: a first visit downloads about 0.9 MB, mostly avatar PNGs, and takes about 5.5 s on Lighthouse 3G (L71: 896,563 B, 5,469 ms). The avatar is now "Describe your avatar" (generated; pre-made in the demo; operator, 19 Oct), so the fix is small pre-made images, not resized builder parts. Image tooling is still a §12.3 item.
~~~~

**Evidence:** BUILD_LEDGER L71 '`/` first visit | 375 ms | 6,689 B | 5,469 ms | 896,563 B'; canonical 'Avatar: "Describe your avatar" ... Not the SVG builder.'

**Verifier's note:** The quote is at SESSION_STATE.md:110. The L71 table (BUILD_LEDGER.md:952) has 5,469 ms and 896,563 B, and :957 says "about 0.9 MB ... 5.5 s on 3G". The canonical avatar line is "Describe your avatar ... Not the SVG builder". Note: "mostly avatar PNGs" rests on SESSION_STATE's own "~1 MB of avatar PNGs", not on a per-file breakdown. "The fix is small pre-made images" is an inference, not a decision.

##### 12 — repo:BUILD_LEDGER.md

- **Location:** L88 'Regression' bullet (also the Offline Demo Plan progress log)
- **Kind / severity:** fix_error / medium
- **Touches:** none

**Current text:**

~~~~text
  - audits 31/31;
~~~~

**New text:**

~~~~text
Do not edit L88 (append-only). Append:
## L89 · Correction: L88's audit count — <date>
**FINDING (count):** L88 and the project's Offline Demo Plan say "audits 31/31". `scripts/audit/run-all.mjs` runs 20 audits (its `AUDITS` list), and `e2e-skips` runs separately after the browser tests, so a full run reports at most 20 of 20 plus `e2e-skips`. The 31 most likely counted PASS lines outside the summary block, the slip U0 recorded on 29 Sep (23 against 16). The results are not in question; only the count.
GUARD: `scripts/audit/run-all.mjs` — its summary should print "N of N audits PASS" from `AUDITS.length`.
~~~~

**Evidence:** scripts/audit/run-all.mjs `const AUDITS = [...]` has 20 names; U0 doc 'A first count of 23 was wrong because it included PASS lines outside the summary'.

**Verifier's note:** L88 has "audits 31/31" (BUILD_LEDGER.md, the L88 regression bullet). scripts/audit/run-all.mjs has 20 names in its AUDITS list, and e2e-skips runs separately in ci.yml:134. The U0 doc (claude__MCSA_Audit_U0...md:50) records the earlier slip: "A first count of 23 was wrong because it included PASS lines outside the summary". The proposal is append-only, hedges with "most likely", and names a GUARD file.

##### 13 — repo:scripts/audit/run-all.mjs

- **Location:** last line
- **Kind / severity:** safety / low
- **Touches:** none

**Current text:**

~~~~text
process.exit(fails ? 1 : 0);
~~~~

**New text:**

~~~~text
// In CI a skipped audit is a failure: a missing database variable must never turn store-isolation or db-grants green.
process.exit(fails || (skips && process.env.CI) ? 1 : 0);
~~~~

**Evidence:** run-all prints 'SKIPPED — those audits did NOT run; do not report them as green.' yet exits 0; ci.yml step `audits` gates on exit status; db-grants 'without it, it reports SKIP, never PASS' (L69).

**Verifier's note:** The quote is the last line of run-all.mjs. Operator precedence works out as (fails || (skips && CI)) ? 1 : 0, which is what is intended. The SKIP sources are store-isolation and db-grants (missing PG_URL) and bundle-budget (no build). In ci.yml the audits step runs after the build step (lines 104-111), so bundle-budget only skips when the build has already failed. Nothing else calls run-all.

##### 14 — repo:docs/audit/U4-db-grants.md (+ db/migrations, scripts/audit/db-grants.mjs)

- **Location:** mcsa_mon table, row monitor.audit_events
- **Kind / severity:** safety / low
- **Touches:** none

**Current text:**

~~~~text
| `monitor.audit_events` | view | SELECT, INSERT, UPDATE, DELETE |
~~~~

**New text:**

~~~~text
New migration `0024_monitor_view_readonly.sql` (alone; rollback: re-grant): `REVOKE INSERT, UPDATE, DELETE ON monitor.audit_events FROM mcsa_mon_role;` and make `db-grants.mjs` flag any write privilege on a view over `audit.log`. Regenerate this doc; the row should read `| monitor.audit_events | view | SELECT |`.
~~~~

**Evidence:** 0011_monitor.sql:14 'ALTER DEFAULT PRIVILEGES IN SCHEMA monitor GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO mcsa_mon_role;' precedes :47 'CREATE VIEW monitor.audit_events AS ... FROM audit.log l;'. Writes are blocked today only by audit.log's NOT NULL actor (0002:7) and the audit_no_update trigger (0002:36): defence in depth, not an open hole.

**Verifier's note:** The row is at U4-db-grants.md:86. In 0011_monitor.sql, the default privileges at :14 come before the view at :47-52. The view is a single-table view, so Postgres would allow DELETE through it, but the audit_no_update trigger (0002:36) blocks UPDATE and DELETE. The NOT NULL actor column (0002:7) blocks INSERT. That is defence in depth, as stated. The last migration is 0023, so 0024 is the next number. Note: db-grants' exact expected list (L69b) also needs updating.

##### 18 — repo:docs/runbooks/game-day.md

- **Location:** intro + ## Scenarios (append 6 and 7)
- **Kind / severity:** gap / low
- **Touches:** none

**Current text:**

~~~~text
Nothing in this runbook has been run.
~~~~

**New text:**

~~~~text
Nothing in this human drill has been run. Five automated drills (`tools/gameday.mjs`: server killed, database unreachable, audit store unreachable, roster emptied, server and roster down) already run on every CI build (L36, L47–L51). This monthly drill covers what CI cannot: a real phone, real people and the s22 tabletop.
Append:
6. **Claimed, then silent.** An on-call expert claims a synthetic Tier-1 ticket and goes offline. Confirm the lease returns it and the backup roster is alerted (`claimLeaseSeconds`, CLINICIAN-UNSIGNED placeholder, `config/triage.v0.json`; L53).
7. **Database restart under a running server.** Restart Postgres while the app is open. Confirm the server stays up, `db_connection_dropped` is counted and the next request succeeds (L62: no CI step does this). Toxiproxy (MIT, build toolkit) can automate it later, dev-only, after §12.3 approval.
~~~~

**Evidence:** BUILD_LEDGER L36 'tools/gameday.mjs — five infrastructure faults ... on every CI build'; L53; L62 'no CI step restarts the database under a running server'; Build Toolkit 'Toxiproxy (MIT) between server and database'.

**Verifier's note:** The quote is in game-day.md. tools/gameday.mjs records five scenarios: server killed, database unreachable, audit store unreachable, roster emptied, and server and roster down (L36:439). L53 (:596-597) says a lapsed lease returns the ticket to fallback "So the backup roster is alerted", with claimLeaseSeconds 600 CLINICIAN-UNSIGNED (triage.v0.json:26). L62 (:753) says "no CI step restarts the database under a running server". db_connection_dropped is counted at db.ts:42-43. The Build Toolkit lists Toxiproxy (MIT), and §12.3 is kept.

##### 19 — repo:docs/runbooks/backup-restore.md

- **Location:** host table, row 4
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
| Where are backups stored? Same region (`jnb`)? In South Africa? | ⟦NEEDS-SOURCE⟧. Cross-border storage is a POPIA s72 question for the lawyer |
~~~~

**New text:**

~~~~text
| Where are backups stored? In South Africa? (No host is chosen yet: operator, 19 Oct. The demo runs from the laptop, so today the only backups are the ones the operator makes; fill this row in for whichever host is chosen.) | ⟦NEEDS-SOURCE⟧. Cross-border storage is a POPIA s72 question for the lawyer |
~~~~

**Evidence:** canonical 'No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop.'

**Verifier's note:** The row is at backup-restore.md:48, and the canonical says "No paid hosting chosen ... the demo runs from the laptop". Minor: "today the only backups are the ones the operator makes" reads as if such backups exist, which is not on file. Suggest "no backup is on file".

##### 21 — repo:docs/benchmarks/gap-report.md

- **Location:** ## §5 AI governance
- **Kind / severity:** fix_error / medium
- **Touches:** none

**Current text:**

~~~~text
The build has no AI or ML component (CLAUDE.md §2: no model on the crisis path; none elsewhere).
~~~~

**New text:**

~~~~text
The build has one AI component since 1 Oct (L75): a moderator assistant on reported posts, behind a legal gate, with `AI_MODE` `off` by default and `live` refusing to start without a lawyer's attestation (`config/ai-governance.v0.json`). The operator decided on 19 Oct that there is no moderator AI for now, so it stays off. Nothing touches the crisis path (`scripts/audit/ai-boundary.mjs`).
~~~~

**Evidence:** BUILD_LEDGER L75; config/ai-governance.v0.json 'AI_MODE=live REFUSES TO START unless ...'; canonical 19 Oct 'Moderator AI: none for now'.

**Verifier's note:** The quote is at gap-report.md:79. L75 (:1036+) is the moderator assistant. config/ai-governance.v0.json says "AI_MODE=live REFUSES TO START unless this file carries a complete, intact signature ... AND every legal reference below is filled", and its legal fields are null with status LEGAL-UNSIGNED. ai-boundary.mjs enforces the boundary, and the canonical says "Moderator AI: none for now". "A lawyer's attestation" is a fair short form for the signature plus the lawyer's answers.

##### 22 — repo:docs/demo/monitoring-report.md

- **Location:** top
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
6 of 6 injected faults were detected.
~~~~

**New text:**

~~~~text
Add above the title: "> **Old copy.** This is CI run 35669153174 (21 Sep). Later CI runs detect 8 of 8 injected net-health faults and the slow boil with the absolute ceilings (L35). The detector set has grown from 10 to 16 in `config/monitor.v0.json` (15 run by the server; `directory_decay` runs in the extraction tool). CI publishes the current report to `ci-results` on every run: copy it here before quoting any figure."
~~~~

**Evidence:** BUILD_LEDGER L35 'net-health 8 of 8 injected faults detected'; config/monitor.v0.json lists 16 detectors; directory_decay 'evaluated by tools/extract-directory.mjs, not by the running server'.

**Verifier's note:** monitoring-report.md:12 has "6 of 6 injected faults were detected" from run 35669153174 on 21 Sep. L35 (BUILD_LEDGER.md:427) says "net-health 8 of 8 injected faults detected". config/monitor.v0.json has 16 detectors, and directory_decay is "evaluated by tools/extract-directory.mjs, not by the running server". ci.yml:97 copies the report into the CI results each run.

##### 23 — repo:docs/demo/*.md and generators (scripts/audit/extraction-accuracy.mjs:60, tools/roster-sim.mjs:212, tools/fault-inject.mjs:192)

- **Location:** boundary sentence
- **Kind / severity:** harmonise / low
- **Touches:** operator_words

**Current text:**

~~~~text
No model reads user content, and no model output affects any decision about a person.
~~~~

**New text:**

~~~~text
PROPOSAL (operator's verbatim line, OPERATOR_SHOWCASE_v2.md §Reporting): in these per-tool reports scope it to the tool: "This tool reads no user content, and no model output affects any decision about a person." Since L75 the project has a model that can read a reported post's text when `AI_MODE=live` (today it cannot start without a lawyer's attestation).
~~~~

**Evidence:** OPERATOR_SHOWCASE_v2.md 'this line verbatim'; BUILD_LEDGER L75 'WHAT IS SENT: the reported post's text only'; HONESTY_REPORT already scopes it ('Since 1 Oct (L75 ...): one AI feature exists, outside these blocks').

**Verifier's note:** The boundary line is in fault-inject.mjs:192 and its output, extraction-accuracy.mjs:60 and roster-sim.mjs:212. OPERATOR_SHOWCASE_v2.md:113 asks for the line verbatim in the final honesty report. HONESTY_REPORT:121 already notes "Since 1 Oct (L75 ...)", and L75 :1046 says "WHAT IS SENT: the reported post's text only". It is framed as a proposal, and touches=operator_words is the right label.

##### 25 — repo:src/lib/server/load-shed.js (+ config/load-shed.v0.json)

- **Location:** load-shed.js:18 NEVER_SHED
- **Kind / severity:** safety / high
- **Touches:** decided

**Current text:**

~~~~text
export const NEVER_SHED = Object.freeze(['/help', '/help-card.html', '/api/crisis/', '/api/health', '/api/telemetry/net', '/service-worker.js', '/manifest.webmanifest']);
~~~~

**New text:**

~~~~text
Test first (unit: `/api/me` GET and `/expert` are not shed at any lag; e2e: under a forced 'everything else' shed, a consenting signed-in man's "I'm not safe" still raises a ticket), then exempt GET `/api/me` by an **exact** path match (not a `NEVER_SHED` prefix, which would also exempt `/api/me/export` and `/api/me/delete`; this needs a small change to `neverShed()` or a separate exact-match list) and add `'/expert'` to `NEVER_SHED`. `/api/me` is the read the ticket decision waits on (L67); `/expert` was decided never-shed on 17 Oct. Crisis path: travels alone.
~~~~

**Evidence:** Showcase Readiness F16 'Under load-shedding, `/api/me` is shed, so a consenting man counts as signed out and no ticket is raised' and §8 Q13 '`/expert` is never shed'; config/load-shed.v0.json tier everything_else prefix '/'; L67 'the ticket decision now waits for it'.

**Verifier's note:** The quote is at load-shed.js:18. config/load-shed.v0.json has everything_else prefix '/'. Showcase F16 says "/api/me is shed, so a consenting man counts as signed out and no ticket is raised", Q13 says "/expert is never shed", and L67 makes the ticket wait on /api/me. loadShedConfig will not reject the new entries: no tier prefix collides with them. Note: neverShed() is a prefix match, so '/api/me' would also exempt /api/me/export and /api/me/delete. Consider an exact match for GET /api/me. Test-first and alone is correctly required.

##### 26 — repo:config/retention.v0.json

- **Location:** deletionGraceDays
- **Kind / severity:** contradiction / low
- **Touches:** decided

**Current text:**

~~~~text
"deletionGraceDays": 30,
~~~~

**New text:**

~~~~text
Keep the value; add beside it: "deletionGraceDaysOpen": "Operator, 25 Oct: account deletion is one tap with a 7-day undo (value OPEN). This 30 is the mock-up's S2 copy. The operator and the lawyer set the value; the build changes nothing until then."
~~~~

**Evidence:** canonical 25 Oct 'Deleting his account: one tap with a 7-day undo (value OPEN)'; retention.v0.json source 'Delete your data — Gone in 30 days.'

**Verifier's note:** The quote is in retention.v0.json. deletionGraceDaysSource confirms the 30 comes from the mock-up's S2 copy. Canonical 25 Oct says "one tap with a 7-day undo (value OPEN)". The value is kept and an annotation key is added. No code reads extra keys (rights.ts reads only deletionGraceDays).

##### 27 — repo:config/crisis-ticket-lifecycle.v0.json

- **Location:** knownGap
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
"knownGap": "No code path closes a ticket:
~~~~

**New text:**

~~~~text
"knownGap": "No code path closes a ticket yet. Decided 17 Oct (Showcase Readiness §8 Q15): the claiming expert records an outcome to close it, and the deletion hold is capped at 30 days (placeholder, UNSIGNED). Not built. What 'resolved' means is still a clinician's decision. 'closed' exists in the schema (db/migrations/0004_clinical_crisis.sql); STPA UCA-20 stays OPEN until it is built."
~~~~

**Evidence:** Showcase Readiness §8 'Q15, closing tickets: the claiming expert records an outcome to close it'; canonical 'Also in force' cites Showcase §8.

**Verifier's note:** The quote is in crisis-ticket-lifecycle.v0.json, and 'closed' is in the schema (0004:14). Showcase §8 Q15 says "the claiming expert records an outcome to close it ... capped at 30 days (placeholder ... UNSIGNED)", and UCA-20 is OPEN in stpa-crisis-path.md:75. Only gen-alloy.mjs:110 mentions knownGap, and only as fixed comment text, so the Alloy check is not affected.

##### 28 — repo:config/copy-overrides.v0.json

- **Location:** additions.expertRealHow (and bookingRequested)
- **Kind / severity:** safety / medium
- **Touches:** none

**Current text:**

~~~~text
"value": "Book a session and he confirms from his side. What you say to an expert stays between you.",
~~~~

**New text:**

~~~~text
"value": "Book a session and the expert confirms. What you tell an expert is private, unless they believe someone is in serious danger." (COPY-UNREVIEWED; the lawyer words the exception.) bookingRequested → "Asked. The expert confirms from their side; you'll see it under Settings when they do."
~~~~

**Evidence:** canonical 24 Oct 'he's told plainly that the pro may need to act if an entry shows serious risk (wording lawyer-checked)'; 19 Oct 'Mandatory-reporting and duty-to-warn rules are set with the lawyer (OPEN)'; 26 Oct 'a woman pro or moderator'.

**Verifier's note:** The quote is at copy-overrides.v0.json:26. Today's "stays between you" overclaims, given canonical 24 Oct (the pro "may need to act if an entry shows serious risk (wording lawyer-checked)") and 19 Oct (duty to warn OPEN with the lawyer). The new copy is marked COPY-UNREVIEWED, and the lawyer words the exception. "They" fits the 26 Oct decision that a pro may be a woman.

##### 30 — claude/MCSA_Ecosystem_Audit_Plan_v1.md

- **Location:** Findings table, row F-001
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
| F-001 | **Two pre-sort functions exist, and the test covers the wrong one.**
~~~~

**New text:**

~~~~text
| F-001 | **Fixed 30 Sep (ledger L58):** the dead `triage.presort` was removed and the crisis-spine test now drives the real pre-sort. *Original finding:* **Two pre-sort functions exist, and the test covers the wrong one.**
~~~~

**Evidence:** BUILD_LEDGER L58 'the dead second matcher is removed'.

**Verifier's note:** The F-001 row is at Ecosystem plan :32. L58 (BUILD_LEDGER.md:654) reads "the Tier-1 crisis-spine test now tests the pre-sort posts actually use; the dead second matcher is removed — 30 Sep". The original finding is kept. Same namespace caveat as change 29.

##### 31 — claude/MCSA_Ecosystem_Audit_Plan_v1.md

- **Location:** Part IV, U21b
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
**Decision needed first:** browser speech input may already feed the pre-sort, so is it inside the "no AI on the crisis path" rule?
~~~~

**New text:**

~~~~text
**Decided 19 Oct (operator, written):** voice input is allowed everywhere; speech-to-text only transcribes and decides nothing; the browser recogniser may send audio offshore (POPIA s72), which the lawyer checks.
~~~~

**Evidence:** canonical 19 Oct 'Voice input: allowed everywhere (operator, written, 19 Oct) ... Speech-to-text transcribes and decides nothing.'

**Verifier's note:** The quote is at Ecosystem plan :88. Canonical 19 Oct (lines 70-71) says "Voice input: allowed everywhere (operator, written, 19 Oct) ... Speech-to-text transcribes and decides nothing", and flags that the recogniser may send audio offshore (POPIA s72) for the lawyer. The rest of the U21b row ("Plus accuracy ...") is left intact.

##### 35 — claude/MCSA_Fix_Register_v1.md

- **Location:** top, Status bullet
- **Kind / severity:** contradiction / medium
- **Touches:** none

**Current text:**

~~~~text
- **Status:** nothing below is fixed yet. Fixes are applied one doc per block, highest severity first.
~~~~

**New text:**

~~~~text
- **Status (30 Oct):** many groups are fixed or covered by notices; see the Progress sections. What is still open is in 'Still open', re-checked against the canonical decisions on 30 Oct. Fixes are applied one doc per block, highest severity first.
~~~~

**Evidence:** Same doc '## Progress (19 Oct)' 'Done: superseded notices for 12 old docs ... F15 resolved ... F16 fixed'.

**Verifier's note:** The quote is at Fix Register :6 and contradicts the doc's own Progress (19 Oct) section at :51-55 ("Done: superseded notices for 12 old docs ... F15 resolved ... F16 fixed"). The "re-checked on 30 Oct" wording holds if changes 36-38 are applied with it.

##### 36 — claude/MCSA_Fix_Register_v1.md

- **Location:** ## Still open → Inventory v2 flags
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
  - grootman supervisor reads vs "nobody else reads DMs";
  - who reviews held anger/harm-at-home posts;
  - community partners directory under Better Man (confirm);
~~~~

**New text:**

~~~~text
  - ~~grootman supervisor reads vs "nobody else reads DMs"~~ (closed 24 Oct: a supervisor reads mentor conversations only after a report or a safety concern, logged, and the mentee is told);
  - ~~who reviews held anger/harm-at-home posts~~ (closed 25 Oct: they jump to the front of the moderator queue; risk to others goes to the on-call professional);
  - ~~community partners directory under Better Man~~ (closed 25 Oct: community partners sit in Help);
~~~~

**Evidence:** canonical 24 Oct 'Mentor conversations: a supervisor may read them only after a report or a safety concern'; 25 Oct 'Held anger or harm-at-home posts jump to the front of the moderator queue'; 25 Oct 'community partners in Help'.

**Verifier's note:** Fix Register :119-121 are contiguous. Each closure has its source: canonical 24 Oct line 280 on mentor conversations ("only after a report or a safety concern"); 25 Oct line 426 (held anger and harm-at-home posts go to the front of the moderator queue); 25 Oct line 454 ("community partners in Help").

##### 37 — claude/MCSA_Fix_Register_v1.md

- **Location:** ## Still open → copy clashes; OPEN values; Forgotten items; Answers F17
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
  - copy clashes: "Finishing one unlocks nothing" vs Man Power; neutral app icon vs "MCSA logo, plainly";
~~~~

**New text:**

~~~~text
  - copy clashes: ~~"Finishing one unlocks nothing" vs Man Power~~ (closed 25 Oct: "Finishing one unlocks nothing. It does earn Man Power."); ~~neutral app icon vs "MCSA logo, plainly"~~ (closed 24 Oct: a neutral icon is offered);
Also: strike "Man Power rates" in OPEN values (closed 25 Oct: 10 for a confirmed real-life action, 5 each for showing up, backing a brother and learning; at most 25 a day). In Forgotten items replace "USSD/IVR/telco zero-rating channels" with "USSD: DRAFT spec 28 Oct (`claude/MCSA_USSD_Layer_Spec_v1.md`); IVR and zero-rating still to decide" and strike "traditional healers as partners" (closed 29 Oct: researched as community partners with other spiritual and religious leaders; never on the crisis path). After the F17 answer add "*[Closed 29 Oct: 'most likely to' awards with no winner; crisis audio is native-speaker recordings.]*"
~~~~

**Evidence:** canonical 25 Oct Courses line; 24 Oct neutral icon; 25 Oct 'Man Power points: 10 ... 5 each ... 25 a day'; 28 Oct USSD DRAFT; 29 Oct traditional healers + spiritual leaders; 29 Oct Awards; 29 Oct 'fixed messages are recorded by native speakers'.

**Verifier's note:** The quote is the start of Fix Register :122. Every closure checks out: 25 Oct line 456 "Finishing one unlocks nothing. It does earn Man Power." (learning still earns after 29 Oct); 24 Oct line 293 neutral icon; 25 Oct line 556 points (10/5/25); 28 Oct USSD DRAFT; 29 Oct line 870 traditional healers as community partners, widened to spiritual and religious leaders; 29 Oct awards (no winners); 29 Oct line 881 native-speaker recordings. Note: the "Also:" part is an instruction, not literal text, and must not be pasted into the doc.

##### 38 — claude/MCSA_Fix_Register_v1.md

- **Location:** ## Round 5 (20 Oct), item 1
- **Kind / severity:** fix_error / low
- **Touches:** none

**Current text:**

~~~~text
11 journeys, 523 entries (about 513 distinct screens; 10 cross-listed)
~~~~

**New text:**

~~~~text
11 journeys, 523 entries as first counted (recounted 29 Oct: 524; journey 2 has 46)
~~~~

**Evidence:** canonical 29 Oct 'Foundations review follow-ups': '524 entries (not 523; journey 2 has 46)'.

**Verifier's note:** The quote is at Fix Register :91. Canonical 29 Oct line 820 says "524 entries (not 523; journey 2 has 46)". Dropping the old "about 513 distinct" figure is reasonable, since it was derived from the 523 count.

##### 39 — claude/MCSA_Offline_Demo_Plan_v1.md

- **Location:** Status line
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
Status: PLAN. Nothing in this document has been built yet.
~~~~

**New text:**

~~~~text
Status: PLAN, partly built. U0, U1 and U2 are done (ledger L88, 17 Oct: the service worker keeps the app page, so a cold open with no signal shows the app on 29 of 29 member screens, and `/help` is unchanged). Everything else is not built.
~~~~

**Evidence:** BUILD_LEDGER L88 'Offline order: this exact page → the app page → the crisis card ... all 29 screens open as the app'; plan U2 row 'keep the app page from each successful navigation'.

**Verifier's note:** The status line is at Offline Demo Plan :3. L88 shows U0 (cloud copy at 01677ab), U1 (the RED spec) and U2 (the service worker keeps the app page; offline order: this exact page, then the app page, then the crisis card; /help untouched) done, with 29 of 29 screens opening as the app.

##### 40 — claude/MCSA_Offline_Demo_Plan_v1.md

- **Location:** Limits item 1 (same wording in D1; Showcase §7 item 14 'across 5 browsers')
- **Kind / severity:** fix_error / medium
- **Touches:** none

**Current text:**

~~~~text
every demo step passes an automated offline test on 5 browser engines
~~~~

**New text:**

~~~~text
every demo step passes an automated offline test on the 5 browser projects (3 engines: Chromium, Firefox and WebKit, plus Pixel 7 and iPhone 15 emulation), and a rehearsal on the operator's phone. Playwright's WebKit cannot complete a navigation while the network is blocked, so WebKit and the iPhone profile get only a cache-level proof; if the demo phone is an iPhone, the real-phone rehearsal is the only full offline proof
~~~~

**Evidence:** BUILD_LEDGER L77 'Chromium, Firefox and WebKit on desktop, plus an Android phone (Pixel 7 on Chromium) and an iPhone (iPhone 15 on WebKit)' and 'No navigation completes while the tool blocks the network'; L79b 'Offline card on both WebKit projects: the cache-level proof'.

**Verifier's note:** The quote is in Offline Demo Plan Limits item 1. L77 (BUILD_LEDGER.md:1121) lists the five targets with three engines, and the WebKit tool-limit section (:1165-1171) says "No navigation completes while the tool blocks the network", with WebKit falling back to a cache-level proof. L79b (run 36984205762) says "Offline card on both WebKit projects: the cache-level proof". L77 also says "Mobile here is emulation".

##### 41 — claude/MCSA_Offline_Demo_Plan_v1.md

- **Location:** Phase 0, D1 first bullet
- **Kind / severity:** contradiction / low
- **Touches:** none

**Current text:**

~~~~text
  - each of the 40 screens opens from cold with no signal;
~~~~

**New text:**

~~~~text
  - each of the 29 member screens opens from cold with no signal (M1); staff screens say "needs signal";
~~~~

**Evidence:** Same doc M1 'the current test covers 29 member screens; "40" counted every mock-up screen'; Fix Register F16 'Offline Demo Plan 40/40 vs 29/29' marked fixed though D1 and Probe F still say 40.

**Verifier's note:** D1 at Offline Demo Plan contains "each of the 40 screens". The same doc's M1 says the current test covers 29 member screens, and "40" counted every mock-up screen. Probe F marks staff routes "needs signal". L88 has 29 of 29.

##### 42 — claude/MCSA_Offline_Demo_Plan_v1.md

- **Location:** Calibration probes, Probe F
- **Kind / severity:** contradiction / low
- **Touches:** none

**Current text:**

~~~~text
Patch: M1 scopes to the 40 member screens; staff routes are marked "needs signal".
~~~~

**New text:**

~~~~text
Patch: M1 scopes to the 29 member screens; staff routes are marked "needs signal".
~~~~

**Evidence:** Same doc M1; BUILD_LEDGER L88 '29 of 29 member screens'.

**Verifier's note:** The Probe F quote is in the Offline Demo Plan, and it contradicts the doc's own M1 (29 member screens) and L88 (29 of 29).

##### 43 — claude/MCSA_Offline_Demo_Plan_v1.md

- **Location:** Limits item 3
- **Kind / severity:** optimise / high
- **Touches:** none

**Current text:**

~~~~text
Service workers run only on HTTPS or localhost, and the phone can't reach the PC's localhost.
~~~~

**New text:**

~~~~text
Service workers run only on HTTPS or `localhost`. On an Android phone with Chrome, USB port forwarding (Chrome DevTools remote debugging) maps a `localhost` port on the phone to the laptop, so the phone opens the production build at `http://localhost:<port>`, which is a secure context. That needs no hosting, no cost, no tunnel and nothing exposed to the internet, and fits "the demo runs from the laptop". To rehearse offline: install, then stop the forward (or unplug) and switch on airplane mode for the cold open. If the demo phone is an iPhone this does not apply; it needs an HTTPS tunnel or a hosted instance (§12.2). Not yet tried on the operator's phone.
~~~~

**Evidence:** https://developer.chrome.com/docs/devtools/remote-debugging/local-server: 'Host a site on a development machine web server, then access the content from an Android device through a USB cable' / 'go to the localhost port that you specified'; https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts: '`http://localhost` | ✅ Secure'; canonical 'the demo runs from the laptop'; L77 (only WebKit dropped the Secure cookie on http://localhost).

**Verifier's note:** The quote is Limits item 3. I opened both URLs. developer.chrome.com local-server: port forwarding "works through a listening TCP port on your Android device that maps to a TCP port on your development machine", traffic goes over USB, and you "go to the localhost port that you specified". MDN Secure Contexts: "http://localhost ✅ Secure", and "Only secure contexts are allowed to register service workers". L77 says only WebKit dropped the Secure cookie on http://localhost. The repo has no HTTPS redirect (HSTS only, which browsers ignore over http). The text says it has not been tried on the operator's phone and keeps §12.2 for iPhone, a tunnel or hosting.

##### 44 — claude/MCSA_Offline_Demo_Plan_v1.md

- **Location:** Phase 1 table, U11 row
- **Kind / severity:** optimise / medium
- **Touches:** none

**Current text:**

~~~~text
| U11 | Demo instance + rehearsal on the operator's phone (airplane mode, cold open) + backup video | **§12.2 deploy approval** |
~~~~

**New text:**

~~~~text
| U11 | Rehearsal on the operator's phone from the laptop over USB port forwarding (Android Chrome): install, then cold open in airplane mode; plus a backup video | none for an Android phone (no deploy); **§12.2** only if an iPhone, a tunnel or a hosted instance is used |
~~~~

**Evidence:** Change 43 sources; canonical 'No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop.'

**Verifier's note:** The U11 row is in the Offline Demo Plan. The change follows from change 43 and the canonical line "the demo runs from the laptop". There is no deploy and no paid resource, and §12.2 is kept for an iPhone, a tunnel or hosting.

##### 45 — claude/MCSA_Offline_Demo_Plan_v1.md

- **Location:** Phase 1 table, U8 row and unit order
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
| U8 | Crisis ticket offline (F-009): read the brief, then build only what it and the operator approve | **STOP: crisis path (§12)** |
~~~~

**New text:**

~~~~text
| U8 | Crisis ticket offline, F-009 A+B as decided 17 Oct: retried while the app is open and kept on the phone until signal, with the same one-time ID as DG1 (20 Oct). **Runs before U4 and U5** (operator, 29 Oct: crisis path first) | Crisis rule: test-first and alone; status lines CLINICIAN-UNSIGNED |
~~~~

**Evidence:** canonical 'Also in force' F-009 A+B; 20 Oct 'it must use the same duplicate-proof marker'; 29 Oct 'crisis path first'.

**Verifier's note:** The U8 row is in the Offline Demo Plan. Supporting sources: canonical line 143 (F-009 A+B); line 173 ("must use the same duplicate-proof marker"); line 810 (crisis path first); L88 (the operator approved queueing the ticket offline on 17 Oct). Note: the L76 brief also lists the late-ticket tier as a clinician item, so the gate should say "status lines and late-ticket tier CLINICIAN-UNSIGNED".

##### 46 — claude/MCSA_Offline_Demo_Plan_v1.md

- **Location:** Phase 1 table, U7 gate and U9 row
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
| operator: approve storing last-seen posts on the phone |
~~~~

**New text:**

~~~~text
U7 gate: "none: approved 17 Oct (ledger L88) and confirmed 25 Oct (Q51)". U9 job: add ", plus the neutral icon he may choose instead (24 Oct; whether an installed web app can change its icon is not checked and may need a reinstall)"; U9 gate: "operator: logo source file and the neutral icon art".
~~~~

**Evidence:** BUILD_LEDGER L88 'keep recent posts and messages on the phone (encrypted) ... recorded here as the operator's approval'; canonical 25 Oct Q51; 24 Oct neutral icon 'may need a reinstall'.

**Verifier's note:** The U7 gate quote is in the Offline Demo Plan. L88 says "keep recent posts and messages on the phone (encrypted) ... recorded here as the operator's approval". Canonical 25 Oct Q51 confirms it. Canonical 24 Oct line 293 ("a neutral app icon is offered ... not checked, and it may need a reinstall") supports the U9 additions.

##### 48 — claude/MCSA_Showcase_Readiness_v1.md

- **Location:** §1 table, 'Honest numbers' row
- **Kind / severity:** fix_error / medium
- **Touches:** none

**Current text:**

~~~~text
The lexicon caught 44 of 91 synthetic distress posts (48%); 0% on misspelt and SMS-style posts
~~~~

**New text:**

~~~~text
The lexicon caught 44 of 91 synthetic positives across distress and three GBV categories (48%); distress alone 19 of 45; 0 of 9 misspelt and 0 of 16 SMS-style posts; it falsely matched 15 of 19 harmless posts (too few for a rate)
~~~~

**Evidence:** repo docs/demo/redteam-presort.md 'Positives caught ... 44 of 91 (48%)', 'distress | 45 | 19 | 26', 'misspelt | 9 | 0', 'sms | 16 | 0', 'Negatives falsely matched: 15 of 19'. Recomputed 19+9+6+10=44; 45+15+14+17=91.

**Verifier's note:** The quote is at Showcase :26. Recomputed from repo docs/demo/redteam-presort.md: caught 19+9+6+10=44, positives 45+15+14+17=91, distress 19 of 45, misspelt 0 of 9, sms 0 of 16, negatives falsely matched "15 of 19 — too few for a rate".

##### 49 — claude/MCSA_Showcase_Readiness_v1.md

- **Location:** §2a table (add two rows after C1)
- **Kind / severity:** gap / medium
- **Touches:** none

**Current text:**

~~~~text
| C1 | The landing logo is a shield with a cross, not the MCSA logo the operator supplied
~~~~

**New text:**

~~~~text
Add after C1:
| C2 | A demo notification says the crisis numbers "were re-checked. All current." They have not been checked by phone | notifications | `src/lib/mockup/logic.js:330` (generated); override in `wire.js` |
| C3 | The privacy screen says "Men's Conference SA NPC" runs the app (the entity is a (Pty) Ltd) and "all three languages" (there are five) | popia / privacy | `logic.js:384`, `Phone.svelte:77` (generated); override in `wire.js` |
~~~~

**Evidence:** canonical 'Known code fix (found 19 Oct)'; 'Legal entity: (Pty) Ltd ... "Men's Conference SA NPC runs this app" is wrong'; verified at b467b27 logic.js:330, logic.js:384, Phone.svelte:77 ('... NPC ... all three languages').

**Verifier's note:** The C1 row is at Showcase :52. C2 and C3 are unused IDs in §2a, and the four-column format matches. Verified at source: logic.js:330 has "Your crisis numbers were re-checked. All current."; logic.js:384 has "Men's Conference SA NPC runs this app"; Phone.svelte:77 has "Responsible party: Men's Conference SA NPC ... Full notice, all three languages". The canonical has the (Pty) Ltd entity and five languages.

##### 51 — claude/MCSA_Showcase_Readiness_v1.md

- **Location:** §8, Q3, Q10 and Q13
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
- **Q3, stickers:** the operator will commission art. Until it lands, the sticker button stays hidden in the demo build.
~~~~

**New text:**

~~~~text
Append to Q3: "*[Superseded 25 Oct: text-only stickers (the phrase alone) until the art arrives.]*" Append to Q10: "*[25 Oct: this check and the in-the-moment counsellor ask are one screen; clinician and lawyer to confirm.]*" Append to Q13: "*[Not built at b467b27: `NEVER_SHED` in `src/lib/server/load-shed.js` has no `/expert`, and `/api/me` is still shed (F16), which can stop a consenting man's ticket. See change 25.]*"
~~~~

**Evidence:** canonical 25 Oct 'Stickers (A6): text-only ... supersedes the 17 Oct "sticker button hidden in the demo"'; 25 Oct merged ask + 'Is this you?' screen; load-shed.js:18.

**Verifier's note:** The Q3 quote is at Showcase :252. Canonical 25 Oct line 447 says "Stickers (A6): text-only ... supersedes the 17 Oct 'sticker button hidden in the demo'", and line 401 records the merged ask and "Is this you?" screen (clinician and lawyer to confirm). load-shed.js:18 has no '/expert', and everything_else '/' sheds /api/me. Note: replace "See change 25" with a reference readers can follow (e.g. the build list), since change IDs are not visible in the doc.

##### 52 — claude/MCSA_Showcase_Readiness_v1.md

- **Location:** §5 rows 4 and 12; §6 Already-open items; §4 reporting rule
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
extends Block M's 10 detectors
~~~~

**New text:**

~~~~text
Row 4: "extends Block M's 15 server detectors". Row 12: add "For the help card, fixed messages are native-speaker recordings (a cached 'Listen' link that says the numbers are not yet checked; 25 Oct Q31 and 29 Oct voices), not the phone's own voices, which may not cover isiZulu." §6: replace "the Fly deploy;" with "~~the Fly deploy~~ (closed 19 Oct: no paid hosting; the demo runs from the laptop);". §4: replace "(k is an operator decision; 5 is common practice — a judgement, not a sourced value)" with "(decided 17 Oct, Q8: k = 10, the same as the canonical 'cells under 10 hidden')".
~~~~

**Evidence:** config/monitor.v0.json (16, directory_decay not server-run); canonical 25 Oct Q31; 29 Oct native recordings; 'the demo runs from the laptop'; same doc §8 Q8 '10 men'.

**Verifier's note:** The quotes are at Showcase :171 (row 4), :226 ("the Fly deploy;") and :152 (the k sentence). monitor.v0.json has 16 detectors, and directory_decay is not server-run, which gives 15. Canonical 25 Oct Q31 has the cached "Listen" link saying the numbers are not yet checked, and 29 Oct line 881 has native-speaker recordings. Q8 (:258) says "fewer than 10 men", and the canonical says cells under 10 are hidden. The phrase "may not cover isiZulu" is hedged.

##### 53 — claude/MCSA_Showcase_Readiness_v1.md

- **Location:** §1 Must NOT be said (add two lines)
- **Kind / severity:** gap / low
- **Touches:** none

**Current text:**

~~~~text
- "Palantir-grade".
~~~~

**New text:**

~~~~text
- "Palantir-grade";
- "AI moderation" or "AI-assisted moderators" (operator, 19 Oct: moderator AI none for now; the code's assistant stays off);
- "MCSA NPC" (the entity is a (Pty) Ltd, 19 Oct).
~~~~

**Evidence:** canonical 19 Oct 'Moderator AI: none for now'; 'Legal entity: (Pty) Ltd'.

**Verifier's note:** The quote is at Showcase :36. Canonical 19 Oct says "Moderator AI: none for now" and "Legal entity: (Pty) Ltd. The app notice 'Men's Conference SA NPC runs this app' is wrong".

##### 54 — repo:operator/BENCHMARKS_v1.1.md

- **Location:** §11 What the build has today, Security bullet
- **Kind / severity:** stale / low
- **Touches:** operator_words

**Current text:**

~~~~text
  - **No passkeys.**
~~~~

**New text:**

~~~~text
PROPOSAL (operator's register, filed verbatim; not rewritten): add one receipt line under the header comment: "Build facts in §11 are as of 29 Sep. Since then: staff passkeys (L74), ASVS self-assessment (L84). Current status lives in `docs/benchmarks/gap-report.md`."
~~~~

**Evidence:** BUILD_LEDGER L74 'Passkeys for staff ... 1 Oct 2026'; BENCHMARKS header 'Filed verbatim'.

**Verifier's note:** BENCHMARKS_v1.1.md:161 has "No passkeys.", and the header comment says "Received from the operator ... Filed verbatim". L74 is staff passkeys and L84 is the ASVS work. The change is framed as a proposal that adds a receipt line beside the operator's text, not inside it, and touches=operator_words is the right label.

#### 3. Unconfirmed (not applied)

##### 3a. Unconfirmed change

**02 — repo:SESSION_STATE.md, ## Ledger position** (stale, medium, touches none)

Current text:

~~~~text
`BUILD_LEDGER.md` through **L75** (L53–L70 built on `build/st5`, merged to `main` on 1 Oct at `cf0768a`).
~~~~

Proposed text (NOT applied):

~~~~text
`BUILD_LEDGER.md` through **L88** (17 Oct, offline cold open). L53–L75 are merged to `main` (last merge `90ca044`, 1 Oct). L76–L88 are on `build/st5` only: the build agent cannot push to `main`, so the operator merges at a green CI run.
~~~~

Evidence: BUILD_LEDGER L75 'L75 moderator AI `90ca044` ... each fast-forwarded to `main`'; L78 'pushing to `main` from the build agent is blocked'; L79b 'Not merged: the operator merges'; last entry L88.

Why unconfirmed: The quote is at SESSION_STATE.md:151. The ledger backs "L75 90ca044 ... each fast-forwarded to main" (BUILD_LEDGER.md:1101-1104) and "Not merged: the operator merges" (:1216, :1328). The proposed text, though, states as a fact that L76-L88 are on build/st5 only. The corpus copy has no .git, so I cannot check whether the operator merged to main after 2 Oct. L88 itself was run from a cloud copy at HEAD 01677ab and says nothing about merging. Running git log on main would settle it.

##### 3b. Reviewer statements that were said but not proved

- The canonical decisions file was not at /home/claude/corpus/project/claude__MCSA_CANONICAL_DECISIONS.md as the task stated; it was read with the Projects tool instead.
- Project-doc corpus copies are transcriptions of the Projects tool output (three crisis/emergency numbers replaced by labels, noted in each file); a verifier should re-read the originals.
- Whether commit b467b27 contains code changes after ledger L88 (no ledger entry after L88; some files carry 30 Oct times).
- The cause of the '31/31 audits' count: the count is impossible from run-all's 20 names; the cause is inferred from U0's identical slip.
- The demo phone's OS: the USB port-forwarding rehearsal works only for Android Chrome; not tried on the operator's phone.
- That Android Chrome keeps the Secure session cookie on http://localhost (inferred from L77, where only WebKit dropped it).
- Whether the weekly Stryker workflow has ever measured triage/checkin/crypto (no CI access).
- Whether the operator's computer shell is still down (Offline Demo Plan limit 4, dated 17 Oct).
- Whether the 20 Oct-approved git commit of the repo pointer files happened.
- That Postgres would route writes on monitor.audit_events to audit.log (auto-updatable view): reasoned from the definition, not run; blocked today either way by NOT NULL actor and triggers.
- Showcase Readiness §0/§3 sources (76 screenshots, four operator documents) and its T1 claim about slow-network.spec.ts:195 were not re-checked.
- roster-proposed.json per-slot data, OPERATOR_DECISIONS_2026-10-19.md body beyond line 80, and most scripts/audit files other than the six read in full were checked only for the specific claims they bear on.

#### 4. Refuted (not used)

- **01** (repo:SESSION_STATE.md): Says the decisions file runs to 29 Oct; it runs to 30 Oct.
- **03** (repo:SESSION_STATE.md): Puts the Screen & Journey Inventory v2 update last; the canonical makes it the build phase's first job.
- **04** (repo:SESSION_STATE.md): Rewords "dial the 7 crisis numbers" to "verify", putting the change-08 proposal into effect before the operator decides.
- **07** (repo:SESSION_STATE.md): Changes "a human dials" to "a human verifies", softening the CLAUDE.md §12.4 stop.
- **09** (repo:SESSION_STATE.md): Claims the live operator items are carried into change 03; they are not, so moving the section would hide open operator decisions.
- **11** (repo:SESSION_STATE.md): Treats a ledger mention as proof a screen is wired; the ledger itself lists map, search and saved as still demo.
- **15** (repo:docs/runbooks/moderator.md): Tells moderators to "take no action" on distress disclosures, which would leave held anger and harm-at-home posts with nobody.
- **16** (repo:src/routes/review/+page.server.ts): Narrowing /review to on-call experts would remove moderators from harm-at-home review before a moderator-queue route exists.
- **17** (repo:docs/runbooks/moderator.md): Content right, but the edit anchors on half a line and would leave a sentence stuck to the new bullet.
- **20** (repo:docs/benchmarks/gap-report.md): New status box is headed "2 Oct (L68–L87)" but cites L88 and 17 and 24 Oct decisions.
- **24** (repo:docs/demo/stryker-report.md (+ SESSION_STATE 'Build next')): Says the crisis spine is covered only by T1–T7; hand-made mutants also cover check-in (C2, C4, E2) and crypto (E1).
- **29** (claude/MCSA_Ecosystem_Audit_Plan_v1.md): "All other units: not started" has no source and is partly contradicted (U20, U23 have related work).
- **32** (claude/MCSA_Ecosystem_Audit_Plan_v1.md): Paraphrases §12.4 as "verifies" and adds a verification rule that appears in neither the plan nor CLAUDE.md.
- **33** (claude/MCSA_Ecosystem_Audit_Plan_v1.md): The current build still ships the avatar PNGs, so a U20 audit still needs them.
- **34** (claude/MCSA_Ecosystem_Audit_Plan_v1.md): Narrows Children's Act reporting to an under-18 who discloses; disclosure of harm to a child by an adult is also plausible scope (lawyer to confirm).
- **47** (claude/MCSA_Offline_Demo_Plan_v1.md): Writes "20/20 audits pass", a result nobody observed; the run's output is not on file.
- **50** (claude/MCSA_Showcase_Readiness_v1.md): Presents "Then the rest of this list, in its order" as the operator's 29 Oct words; the operator did not say it.

#### 5. Files not fully read

- `/home/claude/corpus/repo_st5/docs/demo/roster-proposed.json`: Top-level keys and status read by script (status 'PROPOSED — not loaded'); the per-slot week data was not read line by line — it is tool output whose figures are reported in roster-optimisation.md
- `/home/claude/corpus/repo_st5/operator/OPERATOR_DECISIONS_2026-10-19.md`: First 80 lines and all section headings; confirmed it carries the canonical sections to 29 Oct; content compared via the canonical file
- `/home/claude/corpus/repo_st5/scripts/audit/ (22 files)`: Read in full: run-all, ratchet, handover-drift, screen-parity, stpa-trace, e2e-skips; db-grants and others grepped for the relevant checks only. Line counts for all 22 taken.
- `/home/claude/corpus/repo_st5/db/migrations/0011_monitor.sql, 0002_audit_chain.sql (parts), src/lib/server/load-shed.js (NEVER_SHED), src/lib/server/authz.ts (1-45), src/routes/review/+page.server.ts (grep), docs/proposals/crisis-ticket-retry.md (1-60), src/lib/mockup/logic.js and Phone.svelte (grep)`: Consulted only to verify specific claims

#### Counts

- Resources in register: 24
- Verified changes given in full: 36
- Unconfirmed: 1 change + 12 unproved reviewer statements
- Refuted: 17
- Files not fully read: 4

### W1.3 B safety, AI and security: register and verified changes (wave 1)

Source: /home/claude/rev/w1in/B_safety_ai_security.json and the group report /home/claude/rev/clusters/B_safety_ai_security.md. Change ids are shortened: '-02' means B_safety_ai_security-02. No phone numbers appear here; lines are named only.

Limits first: the reviewer worked from a repo snapshot (build/st5 at b467b27). Nothing was run: no tests, no Alloy, no app. Code claims come from reading the source. No web sources were used; every outside claim comes from a project doc or a repo file. Some server files were read only at the lines a claim pointed to (listed at the end). The triage PDF has no text layer; the reviewer and the verifier viewed all 11 pages as images. Confidence: high on the code facts (re-read at source with line numbers) and on contradictions with the decision record (quoted on both sides); lower on the optimisation changes, which are judgement.

Counts: 21 resources; 43 verified changes; 0 uncertain changes plus 8 unconfirmed review notes; 23 refuted changes; 2 files not fully read. Ids -09, -26, -28 and -47 were never used in the report.

#### 1. Register

| Resource | Verdict | Reason | Adopted into the plan (not yet applied to the doc) |
|---|---|---|---|
| claude/MCSA_AI_Placement_and_Net_v1.md | revise | In force per decisions, but Net-trigger contradiction (§2 vs §4), C3/§1E overclaims, stale detector count, no primary Tier-1 alert noted, 5-language matcher unbuildable. Refuted (not used): -04, -06, -07 | -01, -02, -03, -05, -08, -10 |
| claude/MCSA_NonLLM_AI_Register_v1.md | revise | 5-language mechanical matcher impossible from English-only base; OCR DEMO contradicts 24 Oct; property tests already exist; detectors 16 not 10; voice s72 flag missing; demo list should follow crisis-first order. Refuted (not used): -11, -16, -17 | -12, -13, -14, -15, -18 |
| claude/MCSA_AI_Helper_Proposals_v1.md | revise | Stays a proposal; gate labels G0-G13 collide with MCSA goals G0/G4-G7; reachability and 'closed' in B1 card are not real today. Refuted (not used): -19 | -20, -21 |
| claude/MCSA_Backend_Security_Safety_Spec_v1.md | revise | 29 Sept skeleton with no status; L74, L82-L86 closed parts of B2/B8/B9/B10; B3 lacks Tier-1 alert; B9 ASVS fit done 2 Oct. Refuted (not used): -22, -27 | -23, -24, -25 |
| claude/MCSA_Permission_Layer_Spec_v1.md | revise | M-b/C7 pre-authorised check-in and 'expert never initiates' settled differently on 19 Oct; journal_entries missing; AI summary shown as demo against 24 Oct. Refuted (not used): -30, -33 | -29, -31, -32, -34 |
| claude/MCSA_Staff_Privilege_Lessons_v1.md | revise | Distress-queue access superseded 19 Oct; passkeys built; admins decided; code gap /review REVIEWERS unrecorded. Refuted (not used): -38 | -35, -36, -37, -39, -40 |
| claude/MCSA_APS_Security_Lessons_v1.md | revise | Valid rationale; add b467b27 status (nothing built), line refs, hosting-not-chosen and PQ edge wording; items 1-4 duplicate ASVS backlog. Refuted (not used): -43 | -41, -42 |
| claude/MCSA_Trust_Optimisation_and_Maintenance_v1.md | revise | GBV row Backed only with consent; claim-lease row stale (ST5 built); newer promises lack rows incl. unbacked alert. Refuted (not used): -45, -46, -48 | -44 |
| claude/MCSA_Research_Programme_and_AI_DDIL_v1.md | revise | Pre-sort vs matcher status conflated; disclosure check missing 25 Oct guards; read-aloud and commit refs stale | -49, -50, -51, -52 |
| claude/MCSA_USSD_Layer_Spec_v1.md | revise | 'Free & private' false; numbers one screen deeper than claimed; retention line contradicts data table; phone number would land in clinical store. Refuted (not used): -54, -56 | -53, -55, -57 |
| MCSA Proposed App Triage  Escalation System.pdf | keep | Historical evidence brief; needs a superseded-in-part notice beside it (name, 16-17 users, staged NLP on crisis path, raw numbers not a source). Refuted (not used): -70 | none |
| docs/safety/stpa-crisis-path.md | revise | Missing UCAs: no alert delivery, duplicate tickets, unauthenticated flood, unreachable anonymous Tier-1, heavy-tap help card, multi-server sweep; date. Refuted (not used): -58 | -59 |
| docs/safety/models/crisis-ticket-gen.als | keep | Generated and consistent with lifecycle table; bounds stated | none |
| docs/security/threat-model.md | revise | 23 Sep; gap 2 largely closed; optimistic auth rate-limit row; no AI-provider component; md5 weakness; deps list stale. Refuted (not used): -61, -63 | -60, -62, -64 |
| docs/standards/asvs-5.0-map.md | keep | Totals recompute (272=92+59+32+83+6); spot-checked rows still hold at b467b27; add spot-check note | -65 |
| docs/gbv/G0-reconcile.md | keep | Historical; add answered-22-Sep pointer | -66 |
| docs/legal/staff-lawful-basis.md | revise | Q5 assumes Fly jnb hosting (not chosen); rows missing for passkeys, Flexes, caps, support line. Refuted (not used): -68 | -67 |
| operator/OPERATOR_AI_v1.md | keep | Operator words; pointer to later decisions is proposal only | -69 (proposal only: a pointer above the title; the operator's words are not changed) |
| operator/OPERATOR_GBV_v1.md | keep | Answered in config/gbv.v0.json | none |
| operator/OPERATOR_CRISIS_LABEL_v1.md | keep | Done; historical | none |
| operator/OPERATOR_STAFF_TRUST_v1.md | keep | Operator addendum; ST5 and ST3 built, ST1/2/4/6/7 not | none |

#### 2. Verified changes in full

Each change shows the exact current text and the exact new text from the verified input. 'Touches' says what kind of item it changes: none (a Claude-written doc or a fact fix), decided (an operator decision recorded in a doc; would be listed in the plan's section 9), LOCKED (flag only, never changed), operator_words (no edit to the operator's words). In this group every verified change is 'none' except -69 (operator_words, a pointer proposal only). Verifier notes are shown where the verifier raised a caveat; they are not applied to the new text.

##### -01 · claude/MCSA_AI_Placement_and_Net_v1.md

- Location: §1A row C1, Status
- Kind / severity: fix_error / medium
- Touches: none

Current text:

```text
Built; CLINICIAN-UNSIGNED
```

New text:

```text
Axis A built (source defaults in config/triage.v0.json); Axis B (reachability) is a schema column nothing writes, so it is always 'unknown'; all values CLINICIAN-UNSIGNED
```

Evidence:

```text
db/migrations/0004_clinical_crisis.sql:12 "reachability text NOT NULL DEFAULT 'unknown'"; no src file names reachability; docs/submission/HONESTY_REPORT.md:23 "Reachability (Axis B) is captured but nothing feeds it"
```

Verifier note:

```text
Quote at AI_Placement L21. db/migrations/0004_clinical_crisis.sql:12 has reachability DEFAULT 'unknown'; no src file writes reachability (grep: only the migration + a test comment); HONESTY_REPORT M1 row says 'Reachability (Axis B) is captured but nothing feeds it'; config/triage.v0.json has sourceDefaults and status CLINICIAN-UNSIGNED. READ-COVERAGE NOTE for this whole cluster: read fully: CANONICAL_DECISIONS, AI_Placement, NonLLM_Register, Backend_Spec, Permission_Layer, Staff_Privilege, Trust doc, USSD spec, stpa-crisis-path.md, threat-model.md, staff-lawful-basis.md, triage PDF (11 pages, image-only, viewed). Read in part (targeted sections only): AI_Helper (U1/U3/U5/gates), APS doc (L6-L9 + roadmap), Research doc (A5-A6, Part B, D3-D4), asvs-5.0-map.md (cited rows, Found-while-mapping, Gaps), BUILD_LEDGER (headings, L72-L74), Build_Toolkit (lines 1-40 + grep), HONESTY_REPORT (M-rows).
```

##### -02 · claude/MCSA_AI_Placement_and_Net_v1.md

- Location: §1A row C3, Why + Status
- Kind / severity: fix_error / medium
- Touches: none

Current text:

```text
Proves for *all* cases that a ticket can't be lost, double-claimed or silently dropped. Tests only show some cases
```

New text:

```text
Checks every behaviour of the ticket state table within bounded scopes (up to 3 tickets, 2 experts, 12 steps); a fast-check model test already drives the real code against the same table. Neither proves the SQL under every database interleaving. Status: Built: Alloy in CI (L83), fast-check model test (L80), STPA trace (L82)
```

Evidence:

```text
docs/safety/models/crisis-ticket-gen.als:81-86 'for 3 but 2 Expert, 1..12 steps'; config/crisis-ticket-lifecycle.v0.json 'drives the REAL code with random command sequences (fast-check)'; stpa-crisis-path.md §5 'Neither proves the SQL is right under every interleaving'
```

Verifier note:

```text
Quote at L23. crisis-ticket-gen.als checks use 'for 3 but 2 Expert, 1..12 steps' (one check 'for 2'); crisis-ticket-lifecycle.v0.json status says the fast-check model test drives the REAL code; STPA §5 says 'Neither proves the SQL is right under every interleaving'. ci.yml runs gen-alloy --check + Alloy 6.2.0 (L83); ledger L80/L82/L83 headings exist.
```

##### -03 · claude/MCSA_AI_Placement_and_Net_v1.md

- Location: §1B row O2
- Kind / severity: fix_error / low
- Touches: none

Current text:

```text
on top of the existing 10 Block M detectors
```

New text:

```text
on top of the existing 16 monitor detectors (config/monitor.v0.json)
```

Evidence:

```text
config/monitor.v0.json detectors: 16 entries (tier1_unclaimed ... directory_decay)
```

Verifier note:

```text
config/monitor.v0.json has 16 detector entries. Nuance worth keeping: 15 are evaluated by the server monitor (monitor-core.js); directory_decay is evaluated by tools/extract-directory.mjs, not the running server (config 'reads' field; ledger L23). HONESTY_REPORT still says 10.
```

##### -05 · claude/MCSA_AI_Placement_and_Net_v1.md

- Location: §2 Design item 3
- Kind / severity: contradiction / high
- Touches: none

Current text:

```text
After a "heavy" check-in or "I'm not safe", he is **asked** "Let your net know?" and he decides.
```

New text:

```text
**He triggers it, never an algorithm.** Only his own "Call my net" button sends it (decided 17 Oct, §4). After a heavy check-in his Net appears on the help card, below the numbers (decided 20 and 25 Oct); he taps it himself. There is no "Let your net know?" prompt.
```

Evidence:

```text
Same doc §4: 'Trigger: only his own "Call my net" button. No prompts after a check-in or after "I'm not safe"'; decisions 25 Oct 'the help card on top (numbers, his Net, Breathe with me)'
```

Verifier note:

```text
Quote at L78. Same doc §4 (L106): 'Trigger: only his own "Call my net" button. No prompts after a check-in or after "I'm not safe"'. Decisions 20 Oct (help card with his Net), 24 Oct ('below the numbers and his Net') and 25 Oct ('help card on top (numbers, his Net, Breathe with me)') support Net below the numbers.
```

##### -08 · claude/MCSA_AI_Placement_and_Net_v1.md

- Location: §1B row O6
- Kind / severity: harmonise / medium
- Touches: none

Current text:

```text
**Text-to-speech** (neural or the phone's own voices) | Read-aloud of lessons, webinars, the help card and the composer, in 5 languages
```

New text:

```text
**Spoken help** | Fixed messages (help card, tour, key lines): native-speaker recordings in all 5 languages (adopted 29 Oct); long content: the phone's own voices where available, labelled; no neural isiZulu voice (no commercially usable data found)
```

Evidence:

```text
Decisions 29 Oct 'SA-language read-aloud audio' adopted; 'No free commercial isiZulu voice data was found, so fixed messages are recorded by native speakers'; Build Toolkit 'Native-speaker recordings'
```

Verifier note:

```text
Quote at L36. Build Toolkit L27 'Help card, tour and key lines read aloud in all 5 languages' by native-speaker recordings; decisions 29 Oct say no free commercial isiZulu voice data was found. 'labelled' (phone voices) is a small design addition that fits the honesty rules. Guardrail column is unchanged.
```

##### -10 · claude/MCSA_AI_Placement_and_Net_v1.md

- Location: §1A row C2
- Kind / severity: safety / high
- Touches: none

Current text:

```text
Built against the clinician's word list in 5 languages
```

New text:

```text
Built first over the existing English list (config/lexicon.v1.json: 9 distress terms, 6 per GBV category; isiXhosa and isiZulu ⟦NEEDS-SOURCE⟧; Setswana and Afrikaans have no entries). Other languages wait for a native-speaker, clinician-signed base list; no term is written from memory or translated
```

Evidence:

```text
config/lexicon.v1.json {en: 9, xh: ⟦NEEDS-SOURCE⟧, zu: ⟦NEEDS-SOURCE⟧}; OPERATOR_GBV_v1 G1 'Do not write vernacular idioms from memory'; CLAUDE.md §9 'no translation is ever written, machine-translated or inferred'
```

Verifier note:

```text
Quote at L22. lexicon.v1.json: distress en 9 terms, each GBV category en 6, xh/zu '⟦NEEDS-SOURCE⟧', no Setswana/Afrikaans keys. OPERATOR_GBV_v1.md:29 'Do not write vernacular idioms from memory'; CLAUDE.md §9 'no translation is ever written, machine-translated or inferred'. The C2 Status column still says the matcher is a proposal, so 'Built first' reads as a build instruction, same as the original wording.
```

##### -12 · claude/MCSA_NonLLM_AI_Register_v1.md

- Location: §1 OCR row verdict; §18 item 7
- Kind / severity: contradiction / medium
- Touches: none

Current text:

```text
7. Credential OCR. **New dependency: stop, shown first.**
```

New text:

```text
OCR verdict: **ROADMAP: off until legally cleared** (24 Oct). §18 item 7: 'Credential OCR: not in the demo (24 Oct: pro verification pre-fill stays on the roadmap, off until legally cleared).'
```

Evidence:

```text
Decisions 24 Oct: 'AI features already designed (pro verification pre-fill E2, PR-27, N120, PR-38) stay on the roadmap, off until legally cleared. Not built now.'
```

Verifier note:

```text
Quote at L155. Decisions L326 (24 Oct): 'AI features already designed (pro verification pre-fill E2 ...) stay on the roadmap, off until legally cleared. Not built now.' Screen_Inventory_v1:848 says E2 '[D] OCR pre-fill of the registration number', so the OCR row is that feature.
```

##### -13 · claude/MCSA_NonLLM_AI_Register_v1.md

- Location: §17 Automated reasoning row
- Kind / severity: fix_error / low
- Touches: none

Current text:

```text
**Built (Alloy, L82–83)**; DEMO; property tests to add (fast-check already installed)
```

New text:

```text
**Built:** Alloy model checked in CI (L83); fast-check model test driving the real code (L80); STPA hazard trace (L82). DEMO
```

Evidence:

```text
BUILD_LEDGER.md '## L80 · Model-based testing of the crisis ticket (fast-check)', '## L82 · STPA', '## L83 · ... Alloy 6'; tests/tier1/crisis-ticket-model.test.ts
```

Verifier note:

```text
Quote at L138. Ledger headings L80 (fast-check, 2 Oct), L82 (STPA), L83 (Alloy 6 in CI); tests/tier1/crisis-ticket-model.test.ts exists; fast-check 4.10.2 in devDependencies.
```

##### -14 · claude/MCSA_NonLLM_AI_Register_v1.md

- Location: §17 Statistical process control row
- Kind / severity: fix_error / low
- Touches: none

Current text:

```text
**DEMO** (10 detectors built; extend)
```

New text:

```text
**DEMO** (16 detectors built in config/monitor.v0.json; extend)
```

Evidence:

```text
config/monitor.v0.json: 16 detectors
```

Verifier note:

```text
Quote at L141. 16 entries in config/monitor.v0.json (one, directory_decay, runs in the extraction tool, not the server monitor). Suggest '16 detectors configured in config/monitor.v0.json'.
```

##### -15 · claude/MCSA_NonLLM_AI_Register_v1.md

- Location: §13 Speech-to-text row, Guardrail
- Kind / severity: gap / medium
- Touches: none

Current text:

```text
Nothing extra sent by us
```

New text:

```text
Nothing extra sent by us; but the phone's recogniser may send his audio to the browser or keyboard maker, likely offshore (POPIA s72; possibly health information; lawyer after the competition). A one-line notice the first time he uses voice; typing and the numbers always work without voice
```

Evidence:

```text
Decisions 19 Oct: 'the browser's recogniser may send audio to the browser maker, likely offshore (POPIA s72; possibly health information)'; 'Proposed: a one-line notice the first time he uses voice'
```

Verifier note:

```text
Quote at L111. Decisions L71-72 (19 Oct): the recogniser may send audio to the browser maker, likely offshore (POPIA s72; possibly health information), and a one-line notice the first time he uses voice; 24 Oct merges list a shared 'voice-input notice' screen. Saying 'browser or keyboard maker' fits this row's keyboard-dictation route.
```

##### -18 · claude/MCSA_NonLLM_AI_Register_v1.md

- Location: §6 two-axis triage row
- Kind / severity: fix_error / low
- Touches: none

Current text:

```text
| **Two-axis triage rules** (clinician-owned) | **Built**; DEMO |
```

New text:

```text
| **Two-axis triage rules** (clinician-owned) | **Axis A built** (reachability, Axis B, is captured as 'unknown' and nothing feeds it); DEMO |
```

Evidence:

```text
As B-01
```

Verifier note:

```text
Quote at L67. As B-01: reachability column defaults to 'unknown' and nothing in src writes it; HONESTY_REPORT 'captured but nothing feeds it'.
```

##### -20 · claude/MCSA_AI_Helper_Proposals_v1.md

- Location: U3 table B1 row
- Kind / severity: fix_error / low
- Touches: none

Current text:

```text
whether he's likely reachable
```

New text:

```text
reachability (shown as 'unknown' today: nothing writes it yet)
```

Evidence:

```text
As B-01
```

Verifier note:

```text
Quote at AI_Helper L73 (B1 row). Reachability is never written (see B-01).
```

##### -21 · claude/MCSA_AI_Helper_Proposals_v1.md

- Location: U3 table B1 row timeline
- Kind / severity: fix_error / low
- Touches: none

Current text:

```text
fallback, closed)
```

New text:

```text
fallback; 'closed' exists in the schema but no code sets it yet (lifecycle knownGap))
```

Evidence:

```text
config/crisis-ticket-lifecycle.v0.json knownGap 'No code path closes a ticket'; STPA UCA-20
```

Verifier note:

```text
Quote at L73. crisis-ticket-lifecycle.v0.json knownGap: 'No code path closes a ticket: 'closed' exists in the schema ... but nothing sets it'; STPA UCA-20 OPEN.
```

##### -23 · claude/MCSA_Backend_Security_Safety_Spec_v1.md

- Location: B9 row
- Kind / severity: stale / medium
- Touches: none

Current text:

```text
(Level 3 fit **[to be confirmed against ASVS text]**)
```

New text:

```text
(ASVS 5.0.0 fetched and mapped 2 Oct: all L1+L2 rows plus L3 for V6–V8, 272 rows; its 15 'Gaps worth fixing first' are B9's backlog)
```

Evidence:

```text
docs/standards/asvs-5.0-map.md 'Scope ... 272 rows in all' and '## Gaps worth fixing first'
```

Verifier note:

```text
Quote at L73. asvs-5.0-map.md: fetched 2 Oct (commit cdc8a0f), scope 'every Level 1 and Level 2 ... plus every Level 3 requirement in V6, V7 and V8 ... 272 rows in all'; 'Gaps worth fixing first' has 15 items. Keep it clear that other L3 chapters (crisis/clinical) were not mapped.
```

##### -24 · claude/MCSA_Backend_Security_Safety_Spec_v1.md

- Location: B3 row
- Kind / severity: gap / high
- Touches: none

Current text:

```text
a transactional outbox for notifications
```

New text:

```text
a transactional outbox for notifications, **starting with the Tier-1 alert to every on-call expert** (none exists today: a broadcast is a dashboard state), with a test that one ticket gives exactly one alert per on-call expert
```

Evidence:

```text
HONESTY_REPORT.md:23; src/routes/expert/+page.svelte:58; triage.ts:58-63
```

Verifier note:

```text
Quote at L67. Evidence holds: no alert to experts exists (HONESTY_REPORT M1; expert page refresh button; triage.ts:58-63). This is consistent with LOCKED 'every on-call expert still gets the broadcast'. Any push/SMS sender stays a §12.3 stop when built.
```

##### -25 · claude/MCSA_Backend_Security_Safety_Spec_v1.md

- Location: B8 row
- Kind / severity: harmonise / low
- Touches: none

Current text:

```text
automated dependency updates; release and rollback runbook
```

New text:

```text
automated dependency updates; the adopted free scanners (Semgrep CE, gitleaks, osv-scanner; Build Toolkit, §12.3 each); SBOM generated without --omit dev; release and rollback runbook
```

Evidence:

```text
MCSA_Build_Toolkit_v1.md 'Code guardrails' row; ASVS map 15.1.2 '--omit dev leaves out SvelteKit, Svelte and devalue'
```

Verifier note:

```text
Quote at L72. Build Toolkit 'Code guardrails' row names Semgrep CE, gitleaks and osv-scanner, and 'Every new dependency still needs §12.3'. ASVS 15.1.2 PARTIAL: '--omit dev leaves out SvelteKit, Svelte and devalue'; ci.yml:80 uses --omit dev. Trade-off not stated: the SBOM would then also list dev-only tools.
```

##### -29 · claude/MCSA_Permission_Layer_Spec_v1.md

- Location: §5 'MCSA team check-in' row; §8 M-b; §11 C7; §12 Q4
- Kind / severity: stale / high
- Touches: none

Current text:

```text
**He pre-authorised it:** "the MCSA team may check in on me if they're worried"
```

New text:

```text
| **MCSA check-in** (on-call professional → man) | **Ask-first notice, in the moment** (19 Oct): after a worried flag, a rally request or a claimed ticket he gets "Someone from MCSA would like to check in. Open to it?"; yes opens a care thread, no means nothing more and the help card shows. **His own help request is consent:** the care thread opens at once. Worried flags go to the on-call professional rota; moderators see only that a flag exists |. M-b and C7: 'superseded by the ask-first notice (19 Oct)'; §12 Q4 closed.
```

Evidence:

```text
Decisions 19 Oct 'Reaching a man (closes the "staff never initiate" hole)'; 'His own help request = consent'; 'I'm worried about him flags go to the on-call professional rota ... Staff moderators see only that a flag exists'
```

Verifier note:

```text
Quote at Permission L144. Decisions 19 Oct L87-91 (ask-first notice wording, yes gives a care thread, no shows the help card), L111 ('His own help request = consent'), L115 (worried flags go to the on-call professional rota; moderators see only that a flag exists). Minor: the row label '(on-call professional → man)' is narrower than 19 Oct's 'that staff member or counsellor' for rally requests; prefer 'MCSA staff or counsellor → man'.
```

##### -31 · claude/MCSA_Permission_Layer_Spec_v1.md

- Location: §3 grants.categories
- Kind / severity: gap / medium
- Touches: none

Current text:

```text
`categories text[]` from a closed list: `summary`, `medications`, `safety_plan`, `appointments`, `signed_notes`, `ai_signed_summaries`, **never** `private_process_notes`;
```

New text:

```text
`categories text[]` from a closed list: `summary`, `medications`, `safety_plan`, `appointments`, `signed_notes`, `journal_entries` (only the entries or parts he picks; pros in a care relationship only; never grootmen), **never** `private_process_notes`; `ai_signed_summaries` is reserved for later (off until legally cleared);
```

Evidence:

```text
Decisions 24 Oct 'Journal requests ... He chooses which entries, or which parts ... Grootmen cannot request entries'; 25 Oct 'Tasks and journal requests are only for men he's in a care relationship with'; 24 Oct PR-27/N120/PR-38 off until legally cleared
```

Verifier note:

```text
Quote at L97. 24 Oct L233-236: a pro may ask; he chooses which entries or parts; the copy goes to the clinical store for that pro only; grootmen cannot request. 25 Oct L421: care relationship only. Decisions L12/L14 (AI off until legally cleared; AI spend $0) support reserving ai_signed_summaries. Not verified: that ai_signed_summaries is one of PR-27/N120/PR-38 (those IDs were not found in local docs), but the general L12 rule covers it.
```

##### -32 · claude/MCSA_Permission_Layer_Spec_v1.md

- Location: §8 row P-f
- Kind / severity: stale / medium
- Touches: none

Current text:

```text
| **P-f** | AI-drafted summary → **signed by the pro** → only then shareable | Pro |
```

New text:

```text
| **P-f** | *(Roadmap, off until legally cleared; not in the demo, AI spend $0)* AI-drafted summary → **signed by the pro** → only then shareable | Pro |
```

Evidence:

```text
Decisions 'Demo: synthetic data only; avatars pre-made; AI spend $0'; 24 Oct 'AI features already designed ... off until legally cleared'
```

Verifier note:

```text
Quote at L174. Decisions L12 (AI 'stays off until it's legally cleared'), L14 ('AI spend $0'), L326 (designed AI features off until legally cleared).
```

##### -34 · claude/MCSA_Permission_Layer_Spec_v1.md

- Location: §7 first bullet
- Kind / severity: harmonise / low
- Touches: none

Current text:

```text
only for men with a booking, a referral or an active care relationship
```

New text:

```text
only for men in a care relationship: a booking, a care thread or a claimed case (25 Oct)
```

Evidence:

```text
Decisions 25 Oct 'Tasks and journal requests are only for men he's in a care relationship with (a booking, care thread or claimed case)'
```

Verifier note:

```text
Quote at L160. Decisions 25 Oct L421 define a care relationship as 'a booking, care thread or claimed case' (stated for tasks and journal requests; applying it to access requests is a reasonable harmonisation).
```

##### -35 · claude/MCSA_Staff_Privilege_Lessons_v1.md

- Location: §6 item 1; §4 T4 row
- Kind / severity: stale / high
- Touches: none

Current text:

```text
1. **Verified pros keep access to the distress queue, as today.**
```

New text:

```text
1. *[Superseded 19 Oct: "Distress queue: the on-call rota only."]* Verified pros reach the distress queue only while on the on-call rota. T4 row: '(distress queue: **only while on the on-call rota**, 19 Oct; each item logged)'
```

Evidence:

```text
Decisions 19 Oct 'Distress queue: the on-call rota only. Supersedes 3 Oct "all verified pros"'; this doc's data-class summary already says 'plus T4 only on the rota'
```

Verifier note:

```text
Quote at Staff L113. Decisions L68: 'Distress queue: the on-call rota only. Supersedes 3 Oct "all verified pros"'. The doc's own data-class line L91 already says 'T4 only on the rota'. Also stale but not covered by this change: §5 row 9 'Distress-queue access for pros: kept (operator, 3 Oct)'.
```

##### -36 · claude/MCSA_Staff_Privilege_Lessons_v1.md

- Location: §4 T2 Moderator row, Can see
- Kind / severity: stale / medium
- Touches: none

Current text:

```text
Posts and reports in their queues; **distress items one at a time, each logged**
```

New text:

```text
Posts and reports in their queues, including held anger or harm-at-home posts at the front (25 Oct); **no distress queue** (on-call rota only, 19 Oct); only that a worried flag exists. Open question for the operator: does 26 Oct 'distress items in a shift' mean those held posts?
```

Evidence:

```text
Decisions 19 Oct distress queue + 'Staff moderators see only that a flag exists'; 24 Oct 'Specs out of date ... moderators on the distress queue'; 25 Oct held anger posts in moderator queue
```

Verifier note:

```text
Quote at L79. Decisions L68, L115, L272 (24 Oct: 'moderators on the distress queue' listed as out of date) and L426 (held anger posts at the front of the moderator queue). It honestly raises the 26 Oct moderator-exposure 'distress items in a shift' line (L594) as an open question.
```

##### -37 · claude/MCSA_Staff_Privilege_Lessons_v1.md

- Location: §5 row 7
- Kind / severity: stale / medium
- Touches: none

Current text:

```text
| 7 | **Passkeys (WebAuthn) for staff,** required for pros and admins, plus step-up before high-risk actions | P-2 | **Probably yes** (a WebAuthn library, CLAUDE.md §12.3) | Before real users |
```

New text:

```text
| 7 | **Passkeys for staff: built as an option beside TOTP (L74, @simplewebauthn/server).** Still to do: require them for pros and admins, and step-up before decrypt, export and role change | P-2 | Done (dependency approved 1 Oct) | Requirement + step-up before real users |
```

Evidence:

```text
src/lib/server/passkeys.ts header 'L74 — passkeys (WebAuthn) for STAFF, a second factor beside the 6-digit code'; ASVS map 6.3.3 'TOTP stays acceptable', 7.5.3 no step-up
```

Verifier note:

```text
Quote at L105. passkeys.ts header: 'L74 — passkeys (WebAuthn) for STAFF, a second factor beside the 6-digit code (operator, 1 Oct 2026: dependency approved; staff only)'; ledger L72/L74 (1 Oct); ASVS 6.3.3 'TOTP stays acceptable'; 7.5.3 GAP (no step-up before decrypt).
```

##### -39 · claude/MCSA_Staff_Privilege_Lessons_v1.md

- Location: §2 table, new row after P-8
- Kind / severity: gap / high
- Touches: none

Current text:

```text
| **P-8** | **One app process holds all six store credentials** |
```

New text:

```text
Add: | **P-9** | **The distress queue admits moderators, admins and every verified expert** (REVIEWERS = ['moderator','expert','admin']) | src/routes/review/+page.server.ts:15 | Breaks 19 Oct 'on-call rota only' and 'admins ... no clinical access' (review items live in the clinical store). Fix: allow only experts currently on call, test-first |
```

Evidence:

```text
src/routes/review/+page.server.ts:15 "const REVIEWERS: readonly StaffRole[] = ['moderator', 'expert', 'admin']"; decisions 19 Oct both lines
```

Verifier note:

```text
review/+page.server.ts:15 "const REVIEWERS: readonly StaffRole[] = ['moderator', 'expert', 'admin']"; review items are read from clinical.review_items (L24-26). This conflicts with 19 Oct L68 and L131. Overlaps the existing P-3/P-4 rows. The moderator part of the fix depends on the open question raised in B-36 (26 Oct moderator exposure line).
```

##### -40 · claude/MCSA_Staff_Privilege_Lessons_v1.md

- Location: §5 row 1
- Kind / severity: optimise / medium
- Touches: none

Current text:

```text
**Per-item logging on the distress queue:** log each item a reviewer actually opens (expand-to-read)
```

New text:

```text
**Per-item logging on the distress queue:** each item opens with its own typed reason (25 Oct Q44), sent in a POST body, not the URL; log item id + account ref so it appears in his access log
```

Evidence:

```text
Decisions 25 Oct Q44 'the typed reason is asked once per item'; ASVS map 14.2.1 'staff justification text travels in the query string on /review'; review/+page.server.ts:19 url.searchParams.get('why')
```

Verifier note:

```text
Quote at L99. Decisions L476 (Q44: 'the typed reason is asked once per item'); review/+page.server.ts:19 reads url.searchParams 'why'; ASVS 14.2.1 PARTIAL on justification in the query string.
```

##### -41 · claude/MCSA_APS_Security_Lessons_v1.md

- Location: L6 'MCSA today' bullet
- Kind / severity: harmonise / low
- Touches: none

Current text:

```text
**MCSA today:** Fly.io terminates TLS at its edge proxy.
```

New text:

```text
**MCSA today:** hosting is not chosen (19 Oct; the demo runs from the laptop). The deploy config targets Fly.io, where TLS ends at the host's edge proxy, so the post-quantum check is on whichever host's edge is chosen; the Node version (22.20+, Build Toolkit) matters only where Node itself terminates TLS.
```

Evidence:

```text
Decisions 'No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop'; ASVS map 12.1.1 'TLS terminates at Fly's edge'; Build Toolkit post-quantum row
```

Verifier note:

```text
Quote at APS L71. Decisions L59 ('No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop'); fly.toml targets Fly jnb; ASVS 12.1.1 'TLS terminates at Fly's edge'; Build Toolkit post-quantum row (Node 22.20+ and a TLS host).
```

##### -42 · claude/MCSA_APS_Security_Lessons_v1.md

- Location: L9 code bullets
- Kind / severity: stale / low
- Touches: none

Current text:

```text
`src/lib/server/triage.ts:57`: `auditEvent(opts.raisedBy ?? 'anonymous', 'ticket.created', …)`.
```

New text:

```text
`src/lib/server/triage.ts:56` (b467b27): `auditEvent(opts.raisedBy ?? 'anonymous', 'ticket.created', …)`. **Still unfixed at b467b27**, as are `posts.ts:129` and `md5(l.actor)` in `0011_monitor.sql:51`.
```

Evidence:

```text
triage.ts:56, posts.ts:129, 0011_monitor.sql:51 read at b467b27
```

Verifier note:

```text
Read at b467b27: triage.ts:56 is auditEvent(opts.raisedBy ?? 'anonymous', 'ticket.created', ...); posts.ts:129 auditEvent(input.accountId, 'review.queued', ...); 0011_monitor.sql:51 md5(l.actor). All still present.
```

##### -44 · claude/MCSA_Trust_Optimisation_and_Maintenance_v1.md

- Location: §2 register, GBV row Status
- Kind / severity: fix_error / high
- Touches: none

Current text:

```text
| A GBV disclosure reaches a person, not an algorithm, and nobody is contacted automatically |
```

New text:

```text
Status: **Backed only for men who gave crisis-features consent.** Without it a post is never pre-sorted, so no review item exists (posts.ts:118). The wording must say so (§3).
```

Evidence:

```text
src/lib/server/posts.ts:118 'if (await hasConsent(input.accountId, 'crisis_features'))'; this doc §3 'declining it currently means a GBV disclosure creates no human-review item'; its rule 'a row may not read Backed without a named test, audit or code path'
```

Verifier note:

```text
posts.ts:118 'if (await hasConsent(input.accountId, 'crisis_features'))' gates the pre-sort and the review item; the doc's own §3 (L50) says declining means no human-review item; the register rule (L41) forbids 'Backed' without a named test or code path for that case.
```

##### -49 · claude/MCSA_Research_Programme_and_AI_DDIL_v1.md

- Location: Part B table, Disconnected row 1
- Kind / severity: fix_error / medium
- Touches: none

Current text:

```text
| **Disconnected** | **On-phone pre-sort + misspelling-proof matcher** | Rules | Phone | Help card at once with no signal | Built (English); 5 languages planned |
```

New text:

```text
| **Disconnected** | **On-phone pre-sort**; misspelling-proof matcher next | Rules | Phone | Help card at once with no signal | Pre-sort built (English list only); matcher approved, not built; other languages wait for native-speaker, clinician-signed lists |
```

Evidence:

```text
config/lexicon.v1.json; this doc 'the five-language misspelling-proof matcher is planned'
```

Verifier note:

```text
Quote at Research L75. The doc's own line says 'the word list is English only today; the five-language misspelling-proof matcher is planned'; lexicon.v1.json is English only; the matcher was approved 17 Oct (register decisions; AI_Placement §3). Native-speaker, clinician-signed lists follow CLAUDE.md §9 and GBV G1.
```

##### -50 · claude/MCSA_Research_Programme_and_AI_DDIL_v1.md

- Location: A6 second bullet
- Kind / severity: stale / medium
- Touches: none

Current text:

```text
an **automatic disclosure check** (rules from A5: cells under 10, rounding, secondary suppression)
```

New text:

```text
an **automatic disclosure check** (cells under 10, rounding, secondary suppression, plus the 25 Oct dominance and zero checks and an overlapping-query guard, all logged)
```

Evidence:

```text
Decisions 25 Oct 'k ≥ 10: kept, plus automated dominance and zero checks and an overlapping-query guard on every output, all logged'
```

Verifier note:

```text
Quote at L52. Decisions L552 (25 Oct): 'k ≥ 10: kept, plus automated dominance and zero checks and an overlapping-query guard on every output, all logged'. A5 itself could get the same update.
```

##### -51 · claude/MCSA_Research_Programme_and_AI_DDIL_v1.md

- Location: Part B Read-aloud row
- Kind / severity: harmonise / low
- Touches: none

Current text:

```text
| **Disconnected** | **Read-aloud** with the phone's own voices | On-device speech | Phone | Works offline where the phone has voices (varies, unverified) | DEMO |
```

New text:

```text
| **Disconnected** | **Spoken help**: native-speaker recordings of fixed messages cached on the phone; phone voices for long content where available | Recorded audio / on-device speech | Phone | The help card can be heard with no signal | DEMO (recordings) |
```

Evidence:

```text
Decisions 25 Oct Q31 cached audio 'Listen' link; 29 Oct native-speaker recordings
```

Verifier note:

```text
Quote at L77; 6 cells match the table. Decisions L463 (Q31 cached 'Listen' audio on the help cards) and 29 Oct native-speaker recordings support it. Keep the dropped caveat that phone voices vary and are unverified offline.
```

##### -52 · claude/MCSA_Research_Programme_and_AI_DDIL_v1.md

- Location: D3 heading
- Kind / severity: stale / low
- Touches: none

Current text:

```text
### D3. Gaps found in the code (laptop branch build/st5, 940f9af; read, not yet run)
```

New text:

```text
### D3. Gaps found in the code (laptop branch build/st5, 940f9af; re-read at b467b27 on 30 Oct: DG1 still present, checkin.ts inserts and raises a ticket with no duplicate check)
```

Evidence:

```text
src/lib/server/checkin.ts:25-37
```

Verifier note:

```text
checkin.ts:25-37 inserts and calls raiseTicket with no duplicate check; there is no client id or idempotency key in src (grep).
```

##### -53 · claude/MCSA_USSD_Layer_Spec_v1.md

- Location: Menu, Start screen
- Kind / severity: safety / high
- Touches: none

Current text:

```text
MCSA. Free & private.
```

New text:

```text
MCSA (first line only; screen = 87 characters). Add under the screen: 'No "free" until zero-rating is contracted; never "private": USSD is plain text to the network and the provider.'
```

Evidence:

```text
Same spec: 'Not private: USSD travels in clear text', 'Cost: skipped for now', 'either the man pays 20c per 20 seconds or MCSA pays it'; design rule 7 'Screen titles say "MCSA" only'
```

Verifier note:

```text
Recounted: the original Start screen is 104 characters; with the first line 'MCSA' it is 87. The spec itself supports the note: 'Not private: USSD travels in clear text' (L18), 'Cost: skipped for now', 20c per 20 seconds (L114), and rule 7 'Screen titles say "MCSA" only'.
```

##### -55 · claude/MCSA_USSD_Layer_Spec_v1.md

- Location: Screen 1.2
- Kind / severity: contradiction / medium
- Touches: none

Current text:

```text
A counsellor will call this number. We keep it only until they call.
```

New text:

```text
A counsellor will call this number. We keep it only until your request is closed.
```

Evidence:

```text
Same spec data table: 'Callback request (counsellor) | His number ... | Ticket closed (retention set with the lawyer)'
```

Verifier note:

```text
Quote at L57. It contradicts the data table (L101 'Ticket closed') and rule 4 ('until the call is closed'); the proposal aligns the copy. Note: the table says retention is 'set with the lawyer', so the wording stays draft until the lawyer and clinician sign it (L120).
```

##### -57 · claude/MCSA_USSD_Layer_Spec_v1.md

- Location: Menu 2
- Kind / severity: harmonise / low
- Touches: none

Current text:

```text
Pick your province:
```

New text:

```text
Please pick your province: (72 characters)
```

Evidence:

```text
Decisions 29 Oct H17 'says please when we ask him to do something ... Applies to all roles, the USSD layer and the tour'
```

Verifier note:

```text
Recounted at 72 characters. Decisions L743 (H17): 'says please when we ask him to do something ... Applies to all roles, the USSD layer and the tour'.
```

##### -59 · docs/safety/stpa-crisis-path.md

- Location: Header
- Kind / severity: fix_error / low
- Touches: none

Current text:

```text
*L82, 1 Oct 2026.*
```

New text:

```text
*L82, 2 Oct 2026.*
```

Evidence:

```text
BUILD_LEDGER.md:1334 '## L82 · STPA hazard analysis ... — 2 Oct 2026'
```

Verifier note:

```text
BUILD_LEDGER.md:1334 '## L82 · STPA hazard analysis of the crisis path ... — 2 Oct 2026'.
```

##### -60 · docs/security/threat-model.md

- Location: §2 last row; Open GAP 2
- Kind / severity: stale / medium
- Touches: none

Current text:

```text
**rotation on privilege change: GAP** (no privilege-change path exists yet — MFA and verification are M3)
```

New text:

```text
rotation on privilege change: **largely closed** — a verification decision deletes the expert's sessions and TOTP/passkey enrolment revokes every session; still open: recovery-code regeneration revokes none (ASVS 7.4.3)
```

Evidence:

```text
ASVS map 7.4.2 'a verification decision deletes the expert's sessions (src/lib/server/experts.ts:147-148)' and 7.4.3
```

Verifier note:

```text
experts.ts deletes the expert's sessions on a verification decision ('sessions rotate on any privilege change'); mfa.ts confirmEnrolment and passkeys.ts enrolment delete all sessions; ASVS 7.4.2/7.4.3 rows say the same and that recovery-code regeneration revokes none. The Open GAP 2 line should be updated to match.
```

##### -62 · docs/security/threat-model.md

- Location: New §4b before '## 5. Directory extraction (Block X)'
- Kind / severity: gap / medium
- Touches: none

Current text:

```text
## 5. Directory extraction (Block X)
```

New text:

```text
Insert '## 4b. The moderator assistant (L75)' with rows: T/E prompt injection through post text | post wrapped as untrusted data, schema-validated output, suggestion only | tests/tier1/ai-moderation.test.ts, scripts/audit/ai-boundary.mjs ; I men's words sent offshore | AI_MODE off by default, synthetic only until the legal gate is signed | config/ai-governance.v0.json, env gate ; I distress content reaches AI | pre-sort re-run at send time; GAP: a post flagged under an older lexicon version or with a worried flag on its author is not caught (AI Helper U5)
```

Evidence:

```text
src/lib/server/ai/prompt.js 'The post is untrusted data inside <post> tags'; moderation-assist.ts:58; env.ts checkAiGate; AI Helper U5 guarantee 2
```

Verifier note:

```text
prompt.js:25 'The post is untrusted data inside <post> tags'; moderation-assist.ts:58 re-runs presortWith(lexicon) at send time and skips 'possible_distress'; AI_MODE defaults to 'off' and 'live' needs the legal sign-off (env.ts checkAiGate; fly.toml comment); config/ai-governance.v0.json, tests/tier1/ai-moderation.test.ts and scripts/audit/ai-boundary.mjs exist; AI_Helper U5 guarantee 2 names the two unsolved cases.
```

##### -64 · docs/security/threat-model.md

- Location: §1 monitor row
- Kind / severity: fix_error / medium
- Touches: none

Current text:

```text
a view exposing hashes of actor/reason
```

New text:

```text
a view exposing hashes of actor/reason — **unsalted md5**, recomputable by anyone holding the account list (APS lesson L9; replace with a keyed HMAC)
```

Evidence:

```text
db/migrations/0011_monitor.sql:49,51 md5(...); APS doc L9
```

Verifier note:

```text
0011_monitor.sql:49 md5(reason) and :51 md5(l.actor) are unsalted; APS L9 recommends a keyed HMAC.
```

##### -65 · docs/standards/asvs-5.0-map.md

- Location: 'Read this first', end of list
- Kind / severity: stale / low
- Touches: none

Current text:

```text
- **Requirement texts are summarised in at most 12 words**, not reproduced.
```

New text:

```text
Append bullet: '- **Spot-check at b467b27 (30 Oct):** rows 2.4.1, 6.3.4, 7.3.1, 11.2.2, 14.2.1 and 15.3.4 still read as written (code unchanged at the cited lines); the map was not re-run.'
```

Evidence:

```text
auth.ts:12 12h TTL no idle check; http.ts:9 buckets; crypto.ts format; review/+page.server.ts:19 ?why=; crisis ticket route unthrottled
```

Verifier note:

```text
Re-checked at b467b27: crisis tickets route has no limiter or auth (2.4.1); identity.ts recoverWithCode + recover/+page.server.ts:25 issues a session with no second factor (6.3.4); auth.ts:61 expires_at only, TTL at line 12 (7.3.1); crypto.ts:5-8 wire format with no key id (11.2.2); review/+page.server.ts:19 ?why= (14.2.1); fly.toml/Dockerfile have no ADDRESS_HEADER and signup:22 is keyed per IP (15.3.4).
```

##### -66 · docs/gbv/G0-reconcile.md

- Location: Title line
- Kind / severity: stale / low
- Touches: none

Current text:

```text
# GBV addendum — G0 reconcile (read-only)
```

New text:

```text
# GBV addendum — G0 reconcile (read-only) · ANSWERED 22 Sep 2026: see config/gbv.v0.json operatorDecisions (Q1 yes, Q2 witness + own behaviour, Q3 human review + legal-OPEN banner, Q4 "Better Man Journey", Q5 no)
```

Evidence:

```text
config/gbv.v0.json operatorDecisions dated 2026-09-22
```

Verifier note:

```text
config/gbv.v0.json operatorDecisions dated 2026-09-22: Q1_gbvLineOnCrisisCard true; Q2 demo personas witness + own_behaviour; Q3 human review only + legal-OPEN banner; Q4 'Better Man Journey'; Q5_minorsMaySeeOrJoin false. G0-reconcile.md has the 'Operator questions' section.
```

##### -67 · docs/legal/staff-lawful-basis.md

- Location: Questions for the lawyer, item 5
- Kind / severity: stale / medium
- Touches: none

Current text:

```text
5. Cross-border: none of this leaves the SA region by design (hosting decision, Fly.io `jnb`); confirm no s72 analysis is needed for staff data.
```

New text:

```text
5. Cross-border: hosting is not chosen yet (19 Oct; the demo runs from the laptop). The design requires an SA region; confirm no s72 analysis is needed for staff data once the host is chosen, and note that passkey and TOTP enrolment use the staff member's own device and platform.
```

Evidence:

```text
Decisions 'No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop'
```

Verifier note:

```text
Quote at staff-lawful-basis L25. Decisions L59 (no hosting chosen; demo on the laptop); CLAUDE.md Gate 0 defaults to an SA region. The passkey/TOTP note is a reasonable lawyer flag (ledger L74 notes passkeys synced to Google/Apple accounts).
```

##### -69 · operator/OPERATOR_AI_v1.md

- Location: Top of file (pointer only)
- Kind / severity: stale / low
- Touches: operator_words

Current text:

```text
# OPERATOR: AI, under irreproachable ethics, legality and accuracy · v1 · 1 Oct 2026
```

New text:

```text
Proposal only: add above the title '> Later operator decisions (OPERATOR_DECISIONS_2026-10-19.md): 19 Oct "Moderator AI: none for now"; 24 Oct (locked) "Any AI on men's data is opt-in, ethics-approved and lawyer-cleared". This file's words are unchanged.'
```

Evidence:

```text
OPERATOR_DECISIONS_2026-10-19.md lines 80 and 209
```

Verifier note:

```text
OPERATOR_DECISIONS_2026-10-19.md line 80 'Moderator AI: none for now ...' and line 209 'Data is his (locked) ... Any AI on men's data is opt-in, ethics-approved and lawyer-cleared' quoted exactly; the title is line 3 of OPERATOR_AI_v1.md (line 1 is a comment). Pointer only; touches=operator_words is correct.
```

#### 3. Unconfirmed (not applied)

No change in this group came back uncertain. These review notes could not be confirmed and are not claimed as fact:

- 0.37 F1 suicidality figure (AI Placement §0): source study not named. Note: the verifier of -07 reports that MCSA_Citation_Verification_v1.md:14 names it (Lamichhane 2023, arXiv preprint 2303.15727, a ChatGPT evaluation), so the citation should be fixed that way, not called unnamed; this was not re-checked here.
- APS doc external claims (RFC 10024 date, Arc mainnet date, Fly PQC status): not re-fetched
- Jev/Laya figures (NonLLM §20): labelled third-party in doc; not re-fetched
- Node 22 support status (Backend spec open decision 6): not fetched
- Web Push delivery to installed PWAs on target phones and which library/VAPID approach fits: §12.3 question, not checked
- Whether 26 Oct 'distress items in a shift' for moderators conflicts with 19 Oct 'distress queue: on-call rota only': operator question
- NIST SP 800-63B-4 quotes in Staff Privilege doc: not re-fetched
- Server files outside crisis/triage/AI/reports/auth (bookings, dm, experts, identity, rights, mfa, monitor etc.) were not read in full

#### 4. Refuted (not used)

| Id | Doc | Why refuted |
|---|---|---|
| -04 | claude/MCSA_AI_Placement_and_Net_v1.md | Adds an unsourced fact ('F-009 is being built'); nothing is built, it is only first in the 29 Oct build order. |
| -06 | claude/MCSA_AI_Placement_and_Net_v1.md | 'No alert exists at all' is overbroad: monitor detectors write operator alerts; correct is 'no alert reaches an on-call expert today'. |
| -07 | claude/MCSA_AI_Placement_and_Net_v1.md | The 0.37 F1 source is known (Lamichhane 2023, arXiv 2303.15727, per MCSA_Citation_Verification_v1); 'not named' is wrong. |
| -11 | claude/MCSA_NonLLM_AI_Register_v1.md | Also edits the 17 Oct operator-decision bullet, which does not contain the quote, so touches=none is wrong; re-issue as row-only. |
| -16 | claude/MCSA_NonLLM_AI_Register_v1.md | Proposed row has 4 cells in a 5-column table, drops the privacy guardrail, and clashes with phone-voice lessons. |
| -17 | claude/MCSA_NonLLM_AI_Register_v1.md | Changes the 17 Oct operator decision on synthetic demo models without better evidence and leaves §12 and §17 contradicting it. |
| -19 | claude/MCSA_AI_Helper_Proposals_v1.md | Renames only G0 in the decision record, leaving G12 and G13 stale, and edits a second doc under one change. |
| -22 | claude/MCSA_Backend_Security_Safety_Spec_v1.md | 'Still not built: B5, B12' is overbroad; parts of both are built, B6 is missing, and the SBOM line is L73 not L86. |
| -27 | claude/MCSA_Backend_Security_Safety_Spec_v1.md | Narrows B11 to moderator AI and drops in-country and on-device options for other AI parts, loosening a POPIA s72 guardrail. |
| -30 | claude/MCSA_Permission_Layer_Spec_v1.md | Overstates the record: later decisions add other pro-to-man routes (tasks, journal requests, session and Ask-an-expert threads). |
| -33 | claude/MCSA_Permission_Layer_Spec_v1.md | Pilot cut leaves C5, C7 and C14 unplaced, and the cited 29 Oct order covers the Step-up items, not the Permission Layer. |
| -38 | claude/MCSA_Staff_Privilege_Lessons_v1.md | 'Two named people still needed before real users' is unsourced. |
| -43 | claude/MCSA_APS_Security_Lessons_v1.md | Row 2 (audit-actor pseudonyms) is an audit-privacy item, not the same work as the cited ASVS key-management rows. |
| -45 | claude/MCSA_Trust_Optimisation_and_Maintenance_v1.md | The §7 item 6 text leaves out SC1 to SC4, which are part of the staff-trust addendum and not built. |
| -46 | claude/MCSA_Trust_Optimisation_and_Maintenance_v1.md | 'Backed by policy' breaks the register's own rule, and the alert promise is quoted as shown copy when it is not. |
| -48 | claude/MCSA_Trust_Optimisation_and_Maintenance_v1.md | 24 Oct keeps time in the app as a secondary measure (never rewarded, never a target); it does not rule it out. |
| -54 | claude/MCSA_USSD_Layer_Spec_v1.md | Adding the required 'not yet checked' label pushes the Help now screen to about 165 characters, over the 160 limit. |
| -56 | claude/MCSA_USSD_Layer_Spec_v1.md | Puts the phone number in the channel store with a new clinical-to-channel link that the store separation is meant to avoid. |
| -58 | docs/safety/stpa-crisis-path.md | Proposed STPA rows would fail the stpa-trace audit (bad or missing file paths, a DG1 the ledger lacks); the UCA-26 hazard is wrong. |
| -61 | docs/security/threat-model.md | Mis-cites the ASVS map: the recovery-code bypass is 'Gaps worth fixing first' #1, not 'Found while mapping' 2. |
| -63 | docs/security/threat-model.md | Dependency list still leaves out @simplewebauthn/browser (and dev tools fast-check and Stryker). |
| -68 | docs/legal/staff-lawful-basis.md | Proposed rows have 6 cells in a 7-column table; row 14's storage place is unsourced and row 15 is an inference. |
| -70 | MCSA Proposed App Triage  Escalation System.pdf | Overstates the LOCKED rule: a clinician keyword lexicon that pre-sorts into the human queue is allowed; only AI/ML/NLP/classifier ordering is out. |

#### 5. Files not fully read

- repo_st5/src/lib/server/ (bookings, dm, experts, feed, identity, learn, metrics, mfa, monitor, monitor-core, passkeys, rally, reactions, rights, load-shed, log, db, notifications, consent-wording, audit-queue): scope choice: only lines cited by claims were read (passkeys header, notify signature, db pool line); rest not needed for crisis/triage/AI/reports claims
- repo_st5/config/triage.v0.json, crisis-ticket-lifecycle.v0.json, ai-governance.v0.json, lexicon.v1.json (counts), monitor.v0.json (detector list), gbv.v0.json (decisions); src/routes/api/crisis/tickets/+server.ts; src/routes/review/+page.server.ts (1-40); expert page refresh line; fly.toml AI lines; ci.yml run steps: targeted reads to verify claims

### W1.4 C Roles and features — register (wave 1, 31 Oct 2026)

Source: `/home/claude/rev/w1in/C_roles_and_features.json` and the group report `/home/claude/rev/clusters/C_roles_and_features.md`. Change ids are written short: "04" means `C_roles_and_features-04`.

**Limits first.**
- Only changes the verifier marked verified are given in full below (51). 22 changes are refuted and are not used. The input lists no change as uncertain; the reviewer's unproved notes and the unsourced parts inside verified changes are in the unconfirmed list (section 3).
- The reviewer edited nothing. Repo facts come from the snapshot `repo_st5` at commit b467b27; the role specs themselves cite the older commit 0b0dd837 (report, "Limitations first").
- The canonical decisions file was read in full by the reviewer. The Master Prompt v2 DECISIONS were read only through search snippets. The Claude Docs "MCSA Screen & Journey Inventory v2" and "Ecosystem Map" were not read (report, "Limitations first").
- The Feature Walkthrough types two emergency numbers, so it was not saved to the corpus; its quotes were checked by eye. No phone number is typed in this file; lines are referred to by name.
- Six sources were not read in full (list at the end).
- Some verdicts say "revise" but every change proposed for them was refuted (Independent Practice Network Scope; the three repo SPEC_* files). Those need a re-drafted change before anything is applied.

**How to apply (from the verifier's notes).** Several current texts are recorded operator answers or operator messages (the repo `operator/SPEC_*` files are filed verbatim as operator messages; the Interaction Rules Audit batches and the Feature Walkthrough "operator decisions" record operator answers). The operator's own words are never rewritten: where a change replaces such a line, keep the old line, mark it "superseded <date>", and put the new text under it. The project marks superseded lines in place rather than deleting them (canonical 28 Oct, cited in the verifier's note on refuted change 33). Change 15's verifier says the same for the operator's 29 Sept "Who" bullet.

#### 1. Register (one row per resource)

| Resource | Verdict | Reason | Adopted into the plan (not yet applied to the doc) |
|---|---|---|---|
| `claude/MCSA_Pro_Experience_Spec_v1.md` | revise | 29 Sept skeleton declared out of date by canonical (24 Oct). Stale AI units P8a/P15/C8, open pro DMs (P11), Inner circles, paid slots, Stanley-Brown, PHQ-9 item 9 routed through the word pre-sort (safety), inconsistent unit counts. P16 records unit is valid and should move to its own doc. Not applied: 01, 02, 05, 07, 09, 12 (refuted). Note: the refutation of 12 found P16 is not wholly valid (its C8 'AI in filing' stays off until legally cleared), so the 'move P16 to its own doc' part does not stand yet. | 03, 04, 06, 08, 10, 11 |
| `claude/MCSA_Grootman_Experience_Spec_v1.md` | revise | Routine supervision reads contradict 'only after a report or safety concern'; voice calls, Big Brother award, report pause, cap of 3, AI helper and debriefs superseded; eleven later grootman decisions missing. Consolidate into one §12.6 approval request. Not applied: 23, 25, 27 (refuted). | 21, 22, 24, 26, 28, 29 |
| `claude/MCSA_Moderator_Experience_Spec_v1.md` | revise | Distress queue now on-call rota only (code still admits moderator/expert/admin), moderator AI 'none for now' though L75 code exists behind AI_MODE, two paid tiers, Fireside management, open decisions answered (Q59-Q61), line citations drifted. Not applied: 18, 20 (refuted). | 13, 14, 15, 16, 17, 19 |
| `claude/MCSA_Screen_Inventory_v1.md` | retire | Canonical 20 Oct: v1 stays for history; v2 and canonical win. Many stale lines. Keep as history with a SUPERSEDED banner (change 30); never build from it. Merge into / replaced by: Claude Doc 'MCSA Screen & Journey Inventory v2' (screen list of record, canonical 20 Oct). | 30 |
| `claude/MCSA_Interaction_Rules_Audit_v1.md` | revise | Best record of who-can-say-what. Worried flags go to the on-call pro rota; counts hidden by default (N6 line obsolete); room mods paid; 'Met in a Fireside'; 'replies'; code holes re-verified at b467b27 and still unfixed. Not applied: 33 (refuted). | 31, 32, 34, 35 |
| `claude/MCSA_Welcome_Milestones_Onboarding_v1.md` | revise | §7 onboarding contradicts 24-26 Oct decisions (role fork, account timing, research switch, PIN) - a G0 barrier; welcome card auto-posts against 25 Oct; missing special-info consent for health/faith picks; OCR pre-fill and pro announcement flags. Not applied: 36, 37 (refuted). | 38, 39, 40 |
| `claude/MCSA_Show_Me_Around_Spec_v1.md` | revise | Current and consistent with 29 Oct. Minor: H17 courtesy on tour lines, one overpromise, a Playwright check for R17 without the tour. | 41, 42, 43 |
| `claude/MCSA_Hospitality_Standard_v1.md` | revise | Sound standard. Fix 24 px vs CLAUDE.md ≥48 dp, stale boundaries register, 7-day vs day-30 comparison, build order vs 29 Oct crisis-first, naming and a guessed target. Not applied: 47 (refuted). | 44, 45, 46, 48 |
| `claude/MCSA_Experience_Excellence_v1.md` | revise | Useful research plan. Fix guessed targets (28 Oct measure-first), M1 account-timing conflict (operator to confirm), debriefs (26 Oct), monthly vs 6-month re-check (Q56), build order, ritual naming. Not applied: 50 (refuted). | 49, 51, 52, 53, 54 |
| `claude/MCSA_Brotherhood_Growth_Spec_v1.md` | revise | Crew 'fireside' leftovers, crew challenges now shared goals, counts update itself superseded, design notes resolved. Not applied: 57 (refuted). | 55, 56 |
| `claude/MCSA_Better_Me_Journal_SMART_v1.md` | revise | Man Power rule superseded; 'Nobody else ever reads it' false since 24 Oct journal requests; AI template help now off; Plan/five parts/co-signer defaults/backup decided. | 58, 59, 60, 61 |
| `claude/MCSA_Coping_Toolkit_Spec_v1.md` | revise | Current and carefully sourced. Durations and 'always asked'; stale T11 row; redundant §6; add 'Talk it through with a pro' and drinking-and-drugs card (29 Oct); steroid HR wording. Not applied: 63, 65 (refuted). | 62, 64 |
| `claude/MCSA_Feature_Walkthrough_v1.md` | revise | Valuable premortem but only 4 of 18 units walked; several 5-6 Oct decisions superseded; U13 re-auth vs 25 Oct one-tap delete needs the operator; emergency numbers typed; staff alerting narrowed 17 Oct. Not applied: 68 (refuted). | 66, 67, 69 |
| `claude/MCSA_Independent_Practice_Network_Scope_v1.md` | revise | Post-competition scope, consistent overall; align differential privacy with I10 and mark P15 AI off. Not applied: 70 (refuted). Note: the refutation found differential privacy is an adopted operator rule (Master Prompt DECISIONS Q24–Q27), so the 'align with I10' part of this reason does not stand. | none |
| `claude/MCSA_Hilda_Feedback_Requirements_v1.md` | revise | Keep as the history of Hilda's input (R4b.1 still drives role work); add a banner listing requirements the operator later changed. | 71 |
| `claude/MCSA_Community_Partners_v1.md` | revise | Add the 29 Oct widening (traditional healers, other spiritual and religious leaders; research first) and Help placement. | 72 |
| `MCSA screen_map.png` | retire | 1 Sept planning graphic of 18 screens in 3 tiers; superseded names ('Find a Brotherhood → a room', 'Contact Us') and 'Post + triage moment' wording. History only. Merge into / replaced by: Claude Doc 'MCSA Screen & Journey Inventory v2' plus canonical names. | none |
| `repo_st5/operator/SPEC_GROOTMAN_v1.md` | revise | Body identical to project doc; keep verbatim as a filed operator message but add a SUPERSEDED-IN-PART pointer in the header comment (change 73), because CLAUDE.md §1 ranks operator messages first. Not applied: 73 (refuted). | none |
| `repo_st5/operator/SPEC_MODERATOR_v1.md` | revise | Body identical to project doc; same header pointer (change 73). Not applied: 73 (refuted). | none |
| `repo_st5/operator/SPEC_PROFESSIONAL_v1.md` | revise | Body matches project doc on spot checks; same header pointer (change 73). Not applied: 73 (refuted). | none |
| `repo_st5/src/routes/` | keep | Route list: 12 page routes and 39 API routes; no grootman, crew, Plan, Tools, Net or coordinator routes, so all role features in these specs are unbuilt. | none |

Totals: 21 resources; verdicts: keep 1, retire 2, revise 18.

#### 2. Verified changes, in full

Each change is a full replacement of the named text (or an insertion where it says "Insert"). "Touches" says whether the change touches a decided item (`decided`) or not (`none`); no change in this group touches a LOCKED item. The verifier's note is kept in full because several notes carry a needed adjustment or a caveat.

##### 03 — claude/MCSA_Pro_Experience_Spec_v1.md

- **Location:** Unit table, row P11
- **Kind / severity:** stale / high
- **Touches:** none

**Current text:**

~~~~text
| P11 | Messaging men | Badged pro threads; boundaries; who may start a conversation **[OPERATOR, open in the Decision Record]** |
~~~~

**New text:**

~~~~text
| P11 | Contact with men | **No open DMs from men to pros.** A man reaches a pro by one "Ask an expert" question to a pro he picks (answered in Help, kept as a record; cap OPEN) or by a booking. A pro reaches a man only through the care thread: after a claimed case, a worried flag or a rally request he gets "Someone from MCSA would like to check in. Open to it?" and only his yes opens it; his own "I'm not safe" opens it at once. Tasks and journal requests only for men in a care relationship. No stickers |
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "**No open DMs from men to pros.** Men use one \"Ask an expert\" question or a booking."; "**\"Ask an expert\": he picks the pro**"; "**Reaching a man (closes the \"staff never initiate\" hole)**"; "Tasks and journal requests are only for men he's **in a care relationship with**"

**Verifier's note:** Quote is P11 at line 64. Canonical lines 46, 88–91, 111, 179 and 421 support it. Interaction Audit Q14 supports 'kept as a record', and N7 lists the 'Ask an expert' cap as OPEN. 'No stickers' matches Q20 ('Experts never send or receive stickers'). Label 'none' is right.

##### 04 — claude/MCSA_Pro_Experience_Spec_v1.md

- **Location:** Unit table, row P17 (item 9 routing)
- **Kind / severity:** safety / high
- **Touches:** none

**Current text:**

~~~~text
A positive answer on **PHQ-9 item 9 (self-harm) goes through the rules-based pre-sort to the human crisis path**.
~~~~

**New text:**

~~~~text
A non-zero answer on **PHQ-9 item 9 (self-harm) is routed by one fixed, clinician-signed rule straight to the human crisis path** (the verified numbers shown to him at once, plus a human review or care request under the existing consent rules). It does **not** go through the word-list pre-sort, and no AI or score threshold is involved. Tier-1 test: item 9 > 0 always produces the human route, offline included.
~~~~

**Evidence:** The pre-sort is text matching: Feature Walkthrough U4 "`lexicon.js` plain substring matching"; repo src/lib/server/posts.ts:116 "pre-sort only with consent; 3. a hit → one human-review item" and :118 `if (await hasConsent(input.accountId, 'crisis_features'))`. Routing item 9 through it would make a self-harm answer depend on a word match and on a consent switch. Experience Excellence P6 and Screen Inventory E5: item 9 routes to a human only.

**Verifier's note:** Quote is P17 at line 55. I checked posts.ts at b467b27: line 116 has the comment '2. pre-sort only with consent', and line 118 has `if (await hasConsent(input.accountId, 'crisis_features'))`. The Feature Walkthrough U4 says the pre-sort is plain substring matching. Experience Excellence P6 and Screen Inventory E5 say item 9 goes to a human only. The change makes the safeguard stronger and touches nothing LOCKED. Caveat: 'offline included' depends on the offline crisis ticket (F-009), which is not built, so the Tier-1 test can't pass until it is.

##### 06 — claude/MCSA_Pro_Experience_Spec_v1.md

- **Location:** Unit table, row P3
- **Kind / severity:** contradiction / medium
- **Touches:** none

**Current text:**

~~~~text
Languages, focus areas, modes; the flexible/fixed hybrid; free or paid slots; load cap
~~~~

**New text:**

~~~~text
Languages, focus areas, modes; the flexible/fixed hybrid; sessions are free to the man and paid to the pro per session from the sponsor pool (never per referral); caseload cap set by the clinical lead
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "**Sessions: free to the man, sponsor-funded.** Pros are paid per session from the sponsor pool, **never per referral**." and "**Pro caseload:** the rota caps open cases per pro ... The clinical lead sets the cap (OPEN)."

**Verifier's note:** Quote is P3 at line 46. Canonical lines 48 (free to the man, paid per session, never per referral) and 595 (the clinical lead sets the caseload cap) support it. Small point: men without a sponsor code use the general pool (CSR/grants, line 96), so 'sponsor pool' is a slight simplification.

##### 08 — claude/MCSA_Pro_Experience_Spec_v1.md

- **Location:** Global qualities list
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
consistent names (Majita, Inner circles, Grootman, Better Man, Indaba);
~~~~

**New text:**

~~~~text
consistent names (Majita, Firesides, crew huddle, Grootman, Better Man, Help; Indaba talks live inside Better Man → Courses);
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "rooms are **Firesides**;" "crews of 5–8 meet weekly in a **crew huddle**;" "Indaba and Events go under Courses"

**Verifier's note:** Quote is at line 81. Canonical supports it: Firesides and crew huddle (lines 19–20), Indaba inside Better Man (line 17), and Indaba under Courses (line 454).

##### 10 — claude/MCSA_Pro_Experience_Spec_v1.md

- **Location:** Unit table, row P17 (add regulatory flag)
- **Kind / severity:** gap / medium
- **Touches:** none

**Current text:**

~~~~text
PHQ-9 and GAD-7 completed by the man before the session, scored **by rules, not AI**, trended in his one-place view.
~~~~

**New text:**

~~~~text
PHQ-9 and GAD-7 completed by the man before the session, scored **by rules, not AI**, trended in his record for his treating pro only, with his consent. **[REGULATORY flag]** a pro monitoring symptom-score trends is the kind of 'monitoring' UK MHRA treats as a clinical task; the regulatory adviser must look at this with SAHPRA before real use (canonical 24 Oct).
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "**Flag:** a pro monitoring trends is the kind of \"monitoring\" MHRA counts as a clinical task. The regulatory adviser must look at this together with the condition programmes."; Experience Excellence I6 "PHQ-9 change only under clinical governance"

**Verifier's note:** Quote is at line 55. Canonical lines 342–344 support it: with his consent, his pro sees his trends, and the MHRA 'monitoring' flag needs the regulatory adviser. Line 551 (pro dashboards show consented data only) and Experience Excellence I6 also fit.

##### 11 — claude/MCSA_Pro_Experience_Spec_v1.md

- **Location:** Unit table, rows P10 and P13
- **Kind / severity:** gap / medium
- **Touches:** none

**Current text:**

~~~~text
| P10 | Crisis on-call | Broadcast → claim → lease → justify → view → progress → close or fallback; load limits; handover |
~~~~

**New text:**

~~~~text
| P10 | Crisis on-call | A rota shift puts him on call automatically; "End shift" takes him off call and opens the summary; a shift can't end with unhanded cases. Broadcast → claim → lease → justify (one typed reason per case) → view → progress → close or fallback; worried flags claimed like care requests; caseload cap (clinical lead); handover |  (and in P13 add: monthly opt-in reflective round, an outside confidential support line, Flexes opt-in team boards only; no single-session debriefs)
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 25 Oct Pros: "A rota shift puts him on call automatically; \"End shift\" takes him off call and opens the summary." "**The typed reason is asked once per case**" "**Worried flags are claimed like care requests.**" "**A shift can't end with unhanded cases.**"; 26 Oct staff wellbeing bullets

**Verifier's note:** Quote is P10 at line 63. The canonical 25 Oct Pros lines (417–421) support every added rule, and so does line 595 (caseload cap). For P13: lines 593–599 (opt-in Flexes, reflective round, confidential line, no single-session debriefs) and 540 (team boards only).

##### 13 — claude/MCSA_Moderator_Experience_Spec_v1.md

> **Status (31 Oct): apply with corrections.** Hold "Moderators never open it" and "admins only by logged break-glass" for the operator (Master Plan §11.1 item 2). Write "F-008's fix is decided (PR-10), not built" in place of "F-008 is fixed on the pro side". See W1.0.

- **Location:** Phase 1 unit table, row M5, and the F-008 finding
- **Kind / severity:** safety / high
- **Touches:** none

**Current text:**

~~~~text
| M5 | **Distress queue** (`/review`), **fixes F-008** | Built: mark reviewed, a typed reason to open, GBV legal-open banner.
~~~~

**New text:**

~~~~text
| M5 | **Distress queue** (`/review`) — **owned by the on-call professional rota, not moderators** (19 Oct, Q-C3). [Held for the operator (§11.1 item 2): whether moderators and admins may open it.] F-008's fix is decided (PR-10), not built: five outcomes, no default (PR-10, 25 Oct), typed reason once per item. **Build gap:** the code still admits moderator, expert and admin (`src/routes/review/+page.server.ts:15` `REVIEWERS = ['moderator', 'expert', 'admin']`); restrict to the on-call rota, test-first and alone. Moderators keep: held anger/harm-at-home posts at the front of their enforcement queue, escalating risk to the on-call pro. Built today: mark reviewed, a typed reason to open, GBV legal-open banner.
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "**Distress queue: the on-call rota only.** Supersedes 3 Oct \"all verified pros\"."; "**PR-10 (Q45):** five outcomes, no default"; "**Distress queue (Q44, /review):** the typed reason is asked once per item."; "**Held anger or harm-at-home posts jump to the front of the moderator queue**"; Feature Walkthrough U4 "**Admins removed from the distress queue**, break-glass only"; repo src/routes/review/+page.server.ts:15

**Verifier's note:** Quote is M5 at line 57. I checked src/routes/review/+page.server.ts:15 at b467b27: `REVIEWERS: readonly StaffRole[] = ['moderator', 'expert', 'admin']`. The only action there is `reviewed`. Canonical supports the rest (lines 68, 426, 476, 477), Fix Register Q-C3 says 'on-call rota only', and the Feature Walkthrough U4 says admins get break-glass access only. Wording note: 'F-008 is fixed on the pro side' should read 'F-008's fix is decided (PR-10), not built', so it isn't read as built.

##### 14 — claude/MCSA_Moderator_Experience_Spec_v1.md

- **Location:** Phase 1 unit table, row M10, and open decision 6
- **Kind / severity:** contradiction / high
- **Touches:** decided

**Current text:**

~~~~text
| M10 | **AI helper for moderators** (admin-only, human signs off) | Sorts spam and scams; drafts replies; summarises long report threads.
~~~~

**New text:**

~~~~text
| M10 | **Moderator helper: rules only for now** (19 Oct: "Moderator AI: none for now") | Near-duplicate detection and room auto-filters (hold, never remove). **Code note:** an AI suggestion assistant was built in L75 (`src/lib/server/ai/moderation-assist.ts`, `0023_ai_suggestions.sql`) behind `AI_MODE` (off by default, synthetic posts only); it stays OFF. Any reopening goes through `MCSA_AI_Helper_Proposals_v1.md` and an operator decision.
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "**Moderator AI: none for now** (no cash, no resources). Rules only: near-duplicate detection, room auto-filters."; 29 Oct "It reopens the 19 Oct \"Moderator AI: none for now\""; repo src/lib/server/ai/moderation-assist.ts header "AI_MODE off → nothing happens; ... synthetic mode → only seeded synthetic posts"

**Verifier's note:** Quote is M10 at line 62. Canonical line 80 says 'Moderator AI: none for now', and line 891 says the 29 Oct second-opinion idea is only a proposal. The repo matches: moderation-assist.ts has the L75 header, 0023_ai_suggestions.sql exists, and env.ts:58 defaults AI_MODE to 'off' and allows synthetic posts only. Label 'decided' is acceptable.

##### 15 — claude/MCSA_Moderator_Experience_Spec_v1.md

- **Location:** Scope bullets 'Who' and 'Paid or volunteer'; unit M1
- **Kind / severity:** stale / medium
- **Touches:** decided

**Current text:**

~~~~text
- **Paid or volunteer:** not decided, so the design covers both. The lawyer decides the lawful basis for each.
~~~~

**New text:**

~~~~text
- **Paid, two tiers, hired from outside (19 Oct):** staff moderators (safety work) and room moderators (Fireside rules, pins, first-line removals). They join by an invite link from an admin after screening in hiring (26 Oct). The lawyer still confirms the lawful basis for screening. (In M1, delete 'volunteer / peer' as types.)
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "Two tiers, **both paid and hired from outside** (19 Oct) ... Supersedes \"volunteer room mods\"." and "**Moderator:** joins by an invite link from an admin (screened during hiring)"

**Verifier's note:** Quote is at line 6. Canonical supports it: two paid tiers hired from outside (line 52), joining by an invite link after screening in hiring (line 611), and the lawyer confirming the legal basis for screening (line 610). Notes: leave the operator's 29 Sept 'Who' bullet as written (it lists volunteers and peers) and mark it superseded. Also add the open funding question for 'all paid' (line 75, Q-D3). The label could be 'none', because this aligns with a decision rather than changing one.

##### 16 — claude/MCSA_Moderator_Experience_Spec_v1.md

- **Location:** Phase 1 unit table, row M6
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
| M6 | **Inner-circle management** | Approve or decline circle requests (Hilda: every request needs approval);
~~~~

**New text:**

~~~~text
| M6 | **Fireside management** | Reddit-style powers per Fireside on one screen with three tabs (rules, pins, auto-rules); remove/approve; one-room timeouts with a reason he sees (bans go to staff); auto-rules only shape or hold, never remove; staff assign a room moderator to new Firesides; moderators approve Fireside names (life-and-interest words, never diagnosis);
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "Room rules, pins and auto-rules are **one screen with three tabs**."; "**Room auto-rules** can only shape or hold a post, never remove it or sanction anyone."; "staff assign a room moderator."; "Moderators approve names."

**Verifier's note:** Quote is M6 at line 58. Interaction Audit M1 (line 128) supports the one-room timeouts with a visible reason. Canonical lines 358, 428, 444 and 548 support the rest. Note: Hilda R4.3 (every new circle request needs moderator approval) is only partly kept, through 'staff assign a room moderator' and 'moderators approve Fireside names'. Consider stating it outright.

##### 17 — claude/MCSA_Moderator_Experience_Spec_v1.md

- **Location:** F-008 finding and skeleton verification block (line citations)
- **Kind / severity:** fix_error / low
- **Touches:** none

**Current text:**

~~~~text
`raiseTicket(` is called only from the check-in (`checkin.ts:28`), the ticket API (`api/crisis/tickets`) and the man's own "I'm not safe right now" button (`wire.js:453`) (grep).
~~~~

**New text:**

~~~~text
`raiseTicket(` is called only from the check-in (`checkin.ts:36`), the ticket API (`api/crisis/tickets/+server.ts:38`) and the man's own "I'm not safe right now" button (`wire.js:458`); defined at `triage.ts:29` (grep at b467b27). Same correction in the verification block.
~~~~

**Evidence:** grep at repo_st5 (b467b27): src/lib/server/checkin.ts:36 `await raiseTicket(`; src/lib/mockup-runtime/wire.js:458 `host.raiseTicket('not_safe')`; src/lib/server/triage.ts:29 `export async function raiseTicket(`; src/routes/api/crisis/tickets/+server.ts:38

**Verifier's note:** I re-ran the grep at b467b27. checkin.ts:36 has `await raiseTicket(`, wire.js:458 has `host.raiseTicket('not_safe')`, triage.ts:29 has `export async function raiseTicket(`, and api/crisis/tickets/+server.ts:38 has `const res = await raiseTicket({`. There are no other call sites. The new references are labelled 'grep at b467b27', which is honest.

##### 19 — claude/MCSA_Moderator_Experience_Spec_v1.md

- **Location:** Phase 1 unit table, row M9
- **Kind / severity:** contradiction / low
- **Touches:** decided

**Current text:**

~~~~text
| M9 | **Verification work** | Built: `/verify` and `/api/verify/credentials/[id]` for moderator or admin.
~~~~

**New text:**

~~~~text
| M9 | **Verification work: admins (the founders for now), not moderators** (19 Oct). Code today allows moderator or admin (`requireStaff(locals, ['moderator','admin'])`); propose narrowing to admin when the admin role is staffed, after operator confirmation. Built: `/verify` and `/api/verify/credentials/[id]`.
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "**Admins for now: the founders**, with no clinical access (verify pros and partners, issue sponsor ... codes)."

**Verifier's note:** Quote is M9 at line 61. Canonical line 131 says the founders, as admins, verify pros and partners, and Q50 covers admin /verify. The repo matches: api/verify/credentials/[id]/+server.ts:12 has `requireStaff(locals, ['moderator', 'admin'], ...)`. 'Not moderators' is an inference, but the proposal makes any narrowing wait for the operator, which is fine.

##### 21 — claude/MCSA_Grootman_Experience_Spec_v1.md

- **Location:** Phase 1 unit table, row G10
- **Kind / severity:** contradiction / high
- **Touches:** none

**Current text:**

~~~~text
| G10 | **Supervision** | Regular supervision check-ins; logged, justified reads of threads, with the mentee told;
~~~~

**New text:**

~~~~text
| G10 | **Supervision** | Regular supervision check-ins with the grootman (about his load and wellbeing, not his mentees' words). **A supervisor reads a mentor thread only after a report or a safety concern** — never routinely — with the read logged and the mentee told;
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 24 Oct: "**Mentor conversations:** a supervisor may read them **only after a report or a safety concern**, with the read logged and the mentee told. No routine reading."

**Verifier's note:** Quote is G10 at line 74. Canonical line 280: a supervisor reads mentor threads only after a report or a safety concern, the read is logged, the mentee is told, and there is no routine reading. The note '(not his mentees' words)' fits that.

##### 22 — claude/MCSA_Grootman_Experience_Spec_v1.md

- **Location:** Phase 1 unit table, row G7; Probe F; open decision 5
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
**in-app voice calls** (shared WebRTC infrastructure with the pros, P7; no phone numbers exchanged; **not recorded or transcribed**, per Decision Record line 507)
~~~~

**New text:**

~~~~text
messages open as soon as both agree to the match, and **either** may start (Q15; closes Probe F and open decision 5). **Voice calls later**, behind a §12.2/§12.3 decision: the toolkit's free option is the browser's own peer-to-peer audio, which still needs a paid relay for some connections; no phone numbers exchanged; **never recorded or transcribed** (Decision Record line 507)
~~~~

**Evidence:** Interaction Rules Audit Q15: "**Grootman and mentee can message as soon as both agree to the match.** Either can start. ... Voice calls come later (a provider is a new-dependency stop)."; claude/MCSA_Build_Toolkit_v1.md: "small huddles: the browser's own peer-to-peer audio (some connections need a relay server, which costs money)"

**Verifier's note:** Quote is G7 at line 71. Interaction Audit Q15 (line 138) supports it word for word, and the CORRECTION_NOTICE agrees on Q67. The peer-to-peer audio and relay line quotes Build Toolkit line 28 correctly.

##### 24 — claude/MCSA_Grootman_Experience_Spec_v1.md

- **Location:** Phase 1 unit table, row G15
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
A man reports his grootman from the thread → reports queue → **immediate pause** while a person reviews;
~~~~

**New text:**

~~~~text
A man reports his grootman from the thread → reports queue → **his whole grootman role is paused** while a person reviews, and the coordinator re-pairs his mentees (safeguarding practice to confirm); reports about grootmen come first in the coordinator queue;
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 25 Oct: "**Report about a grootman (Q41):** pauses his whole role while it's reviewed, and the coordinator re-pairs his mentees." and "**Coordinator queues (Q42):** reports about grootmen come first"

**Verifier's note:** Quote is G15 at line 79. Canonical line 473 (Q41: the whole role is paused while it's reviewed, mentees are re-paired, safeguarding still to confirm) and line 474 (Q42: reports about grootmen come first) support it.

##### 26 — claude/MCSA_Grootman_Experience_Spec_v1.md

- **Location:** Phase 1 unit table, row G5; open decisions 3 and 4
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
cap of 3 (proposal);
~~~~

**New text:**

~~~~text
a small cap per grootman set by the coordinator (number OPEN; Q66's '3' is superseded by the 19 Oct decision); coordinator = the founders for now; the match note is pre-filled with the rules matched (language, area, theme) and the coordinator decides; a waitlist when all are full;
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 19 Oct: "**Grootman coordination: the founders, for now**"; "**Grootman caseload:** a small cap per grootman, set by the coordinator (number OPEN); a waitlist when all are full."; 25 Oct "**Match note (Q43, GM-40):** pre-filled with the rules matched"

**Verifier's note:** Quote 'cap of 3 (proposal);' is in G5 at line 69. Canonical line 132 (a small cap set by the coordinator, number OPEN, a waitlist when full), line 127 (founders coordinate) and line 475 (Q43 match note) support it. Q66's '3' is superseded, because the canonical file wins.

##### 28 — claude/MCSA_Grootman_Experience_Spec_v1.md

- **Location:** Phase 1 unit table, rows G9 and G11
- **Kind / severity:** contradiction / medium
- **Touches:** none

**Current text:**

~~~~text
The grootman is told what happened; a debrief is offered. **Never carries it alone** |
~~~~

**New text:**

~~~~text
The hand-off starts with a pre-filled, clinician-signed message he sends with one tap. The grootman is told what happened and is offered his monthly reflective round and the outside confidential support line (no single-session debrief). **Never carries it alone** |  (G11: replace "counselling access (Samaritans)" with "an outside, confidential support line whose use is never reported to managers")
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 26 Oct: "a monthly opt-in reflective round in the staff huddles; an outside, confidential support line ...; no forced or single-session debriefs (Cochrane; NICE NG116 says not to offer them)."; 25 Oct "The **hand-off starts with a pre-filled, clinician-signed message**, sent with one tap." (NICE page itself not re-fetched: URL blocked)

**Verifier's note:** Quotes are at G9 (line 73) and G11 (line 75). Canonical line 413 supports the pre-filled, clinician-signed hand-off message. Lines 526 and 596–599 support staff huddles for grootmen, an opt-in monthly reflective round, a confidential line, and no single-session debriefs. Small point: say the reflective round is 'opt-in'. I did not re-check the NICE source.

##### 29 — claude/MCSA_Grootman_Experience_Spec_v1.md

- **Location:** Whole doc (gap): decided grootman items missing
- **Kind / severity:** gap / high
- **Touches:** none

**Current text:**

~~~~text
## Open decisions
~~~~

**New text:**

~~~~text
Insert before '## Open decisions' a section '## Decided since 29 Sept (for the §12.6 approval)': grootmen paid (19 Oct); five UI languages (24 Oct); non-clinical real-life tasks he may decline (approved 24 Oct); co-signing goals, pre-picked as co-signer (25 Oct); opt-in weekly check-in seeing only 'started' and ticks (25 Oct); may pause or end a pairing after the coordinator hands the man over (25 Oct); no journal requests (24 Oct); pay-it-forward path shown once (27 Oct); 'Rise by lifting others' goal (27 Oct); 'most likely to' awards (29 Oct); Flexes team boards only (25 Oct). Present the whole set to the operator as ONE §12.6 approval request, so Claude Code has a single grootman source instead of eleven scattered lines.
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "**Pay (operator, 19 Oct): \"All paid\"**, covering ... grootmen"; "**Grootman screens come in all five languages**"; "**Grootman rules (§12.6 stop): the operator approved this new grootman duty, 24 Oct.**"; "**Grootmen cannot request entries.**"; "**A grootman may pause or end a pairing**"; "he may ask his grootman to check in weekly"; "**The pay-it-forward loop is confirmed**"

**Verifier's note:** '## Open decisions' is at line 113. Each listed item checks out in canonical: pay (line 53), five languages (327), tasks approved under §12.6 (222–225), co-signing pre-pick (459), weekly check-in opt-in (545), pause or end a pairing (414), no journal requests (236), pay-it-forward (655), 'Rise by lifting others' (655), awards (831), Flexes team-only (540). Note: some items are already approved, so the single §12.6 request is packaging, not a new decision.

##### 30 — claude/MCSA_Screen_Inventory_v1.md

- **Location:** Top of file
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
# MCSA — Complete Screen and Feature Inventory v1 (for the UI redesign) — 17 Oct 2026
~~~~

**New text:**

~~~~text
Insert directly under the title: "> **SUPERSEDED (20 Oct 2026).** The screen list of record is the Claude Doc 'MCSA Screen & Journey Inventory v2' (20 Oct). This v1 is history only. Do not build from it. Known stale lines include: the tab bar (now Majita · Better Man · Help · Settings · Profile), reaction counts (now hidden by default, 25 Oct), volunteer room mods (now paid), the A3 builder, E2/verify OCR pre-fill (AI, off until legally cleared), N36 'Confirm by typing' (now one tap + 7-day undo, 25 Oct), and '24 px+ targets' (CLAUDE.md §9 says ≥48 dp)."
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 20 Oct: "**Screen list of record:** the Claude Doc \"MCSA Screen & Journey Inventory v2\" ... Screen Inventory v1 stays for history; where they differ, v2 and this file win."; 25 Oct "**Reaction counts:** hidden by default."; "**Deleting his account:** one tap with a 7-day undo"

**Verifier's note:** The title quote is there. Canonical line 175 supports it ('Screen Inventory v1 stays for history; where they differ, v2 and this file win'). Each stale item is in v1: the tab bar at line 49, public counts at line 20, volunteer mods at line 29, OCR pre-fill for E2 and /verify, N36 'Confirm by typing' at line 824, and '24 px+ targets' at line 63. CLAUDE.md §9 (line 153) says '≥48 dp'. The 7-day undo is 'value OPEN' (line 408). I read the Screen Inventory in part, using greps on these lines.

##### 31 — claude/MCSA_Interaction_Rules_Audit_v1.md

- **Location:** §0 Limits, first bullet
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
- **Code findings come from the cloud copy of the repo at commit 01677ab (2 Oct).**
~~~~

**New text:**

~~~~text
- **Code findings were first traced at commit 01677ab (2 Oct) and re-checked on 30 Oct at `build/st5` b467b27: A1, A2, A4, D1, E1, F1 and F4 still hold** (no parent check in `createPost`, reply notice still sent; `dm_blocks` only in `dm.ts`; `metIn` returns the room name; no `deleted_at = now()` anywhere; expert DM path at `dm.ts:66`; `minors: true` at `posts.ts:33`). None of the §7 code fixes is built yet.
~~~~

**Evidence:** repo_st5 greps (b467b27): posts.ts:83–108 createPost inserts parent_id with no rally/visibility check and notifies the parent author; dm_blocks only in src/lib/server/dm.ts; dm.ts:78 `metIn: room?.name ?? 'a room'`; no `deleted_at = now()` hits; posts.ts:33 `minors: true`

**Verifier's note:** Quote is at line 6. I re-checked at b467b27. createPost has no parent, rally or visibility check and notifies the parent's author. `dm_blocks` appears only in dm.ts. dm.ts:78 returns `metIn: room?.name ?? 'a room'`. There is no `deleted_at = now()` anywhere in src. dm.ts:66 is the expert path, and posts.ts:33 has `minors: true`. Rally still has no author check, and talkedInARoom still exists, so the claim that no §7 code fix is built holds.

##### 32 — claude/MCSA_Interaction_Rules_Audit_v1.md

- **Location:** Batch 8, N3/N4
- **Kind / severity:** contradiction / high
- **Touches:** none

**Current text:**

~~~~text
"Worried" flags and edit history are for trained staff moderators
~~~~

**New text:**

~~~~text
"Worried" flags go to the **on-call professional rota** (a clinician does the check-in; staff moderators see only that a flag exists; 19 Oct), and edit history is for trained staff moderators
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 19 Oct: "**\"I'm worried about him\" flags go to the on-call professional rota** (same rota as the distress queue). A clinician does the check-in. Staff moderators see only that a flag exists."

**Verifier's note:** Quote is batch 8 N3/N4 at line 208. Canonical line 115 (worried flags go to the on-call rota, a clinician checks in, staff moderators see only that a flag exists) supports it.

##### 34 — claude/MCSA_Interaction_Rules_Audit_v1.md

- **Location:** Batch 5, M2
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
Volunteer room mods, chosen from trusted members, handle room rules, pins and first-line removals.
~~~~

**New text:**

~~~~text
Room moderators — **paid and hired from outside** (19 Oct, supersedes 'volunteer room mods') — handle room rules, pins and first-line removals.
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "Two tiers, **both paid and hired from outside** (19 Oct) ... Supersedes \"volunteer room mods\"."

**Verifier's note:** Quote is batch 5 M2 at line 132. Canonical line 52 supports it, and the supersession is marked inline. Note: the rest of M2 ('volunteer agreement…') also becomes stale and should be marked.

##### 35 — claude/MCSA_Interaction_Rules_Audit_v1.md

- **Location:** Batch 3, Q7; §5 Rally row wording
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
The DM header says "Met in a room".
~~~~

**New text:**

~~~~text
The DM header says "Met in a Fireside" (no Fireside named; 25 Oct). Throughout this doc, rally "words" read as "replies" (one word everywhere, 25 Oct).
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 25 Oct: "**DM header:** \"Met in a Fireside\" (no Fireside named)." and "**One word:** \"replies\" everywhere"

**Verifier's note:** Quote is Q7 at line 105. Canonical line 449 ('Met in a Fireside', no Fireside named) and line 448 ('replies' everywhere) support it.

##### 38 — claude/MCSA_Welcome_Milestones_Onboarding_v1.md

- **Location:** §2 Striving, 'Privacy' bullet
- **Kind / severity:** gap / medium
- **Touches:** none

**Current text:**

~~~~text
Sensitive picks (e.g. if a man types "quit drinking") stay private by default.
~~~~

**New text:**

~~~~text
Sensitive picks (e.g. if a man types "quit drinking") stay private by default. **'Healthier body' and 'closer to my faith/values' can reveal health or religious information (POPIA special personal information): ask a separate, explicit consent before saving or showing them** (lawyer to confirm).
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 20 Oct: "These picks can reveal health or religious information (POPIA special personal information), so they need explicit, separate consent like other special information (lawyer to confirm)."

**Verifier's note:** Quote is at line 54. Canonical line 178 (20 Oct: these picks can reveal special personal information, so they need separate, explicit consent, lawyer to confirm) supports it.

##### 39 — claude/MCSA_Welcome_Milestones_Onboarding_v1.md

- **Location:** §6 Goodbyes, 'Moderator stepping back'
- **Kind / severity:** contradiction / low
- **Touches:** none

**Current text:**

~~~~text
**Moderator stepping back:** a thank-you, a private debrief offer, and supervision access for 30 days.
~~~~

**New text:**

~~~~text
**Moderator stepping back:** one tap with an undo window; claims hand over at once; a custom big-ups, a thank-you and a breakdown of his stats; the outside confidential support line and reflective round stay open to him (no single-session debrief); supervision access for 30 days.
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 25 Oct: "**Stepping back (Q49, N106):** one tap with an undo window, and claims hand over at once. **Men and moderators who step away get a custom big-ups, a thank-you and a breakdown of their stats.**"; 26 Oct "no forced or single-session debriefs"

**Verifier's note:** Quote is at line 118. Canonical line 481 (Q49: one tap with an undo window, claims hand over, big-ups, thank-you and stats) and line 599 (no single-session debriefs) support it. 'Support line and reflective round stay open to him' after he steps back is a design extension with no source. It should be flagged for the operator.

##### 40 — claude/MCSA_Welcome_Milestones_Onboarding_v1.md

- **Location:** §8 Professionals, rows P3 and P6
- **Kind / severity:** safety / medium
- **Touches:** none

**Current text:**

~~~~text
| P3 | Prove it's you | Documents; ID + live selfie; one reference; OCR pre-fill (human decides) |
~~~~

**New text:**

~~~~text
| P3 | Prove it's you | Documents; ID + live selfie; one reference; a person reads everything (OCR/AI pre-fill is roadmap, off until legally cleared) |  and in P6 add: "**[LAWYER]** any member-facing 'new verified expert joined' announcement sits near HPCSA Rule 3(2) canvassing/touting; default to no announcement until checked."
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 24 Oct: "**AI features already designed** (pro verification pre-fill E2, ...) stay on the roadmap, **off until legally cleared**."; 29 Oct "HPCSA consolidated rules, Rule 3(2): a practitioner shall not canvass or tout \"or allow canvassing or touting to be done … on his or her behalf\"."

**Verifier's note:** Quote is P3 at line 149. Canonical line 326 (E2 pre-fill off until legally cleared) and line 767 (HPCSA Rule 3(2) on canvassing and touting) support it. The 'no announcement until checked' default follows the same caution as the staff-only pro awards. It is marked [LAWYER].

##### 41 — claude/MCSA_Show_Me_Around_Spec_v1.md

- **Location:** Routes: Men stop 2, Grootmen stop 3, Pros stop 2
- **Kind / severity:** harmonise / low
- **Touches:** none

**Current text:**

~~~~text
"Pick one small step. You choose it; nobody grades it."
~~~~

**New text:**

~~~~text
Apply H17 to the tour lines (the tour is in H17's scope): "Would you like to pick one small step? You choose it; nobody grades it."; grootman stop 3 "You can set a real-life task here, non-clinical only. He chooses whether to accept it."; pro stop 2 "You can claim a request here." All still `COPY-UNREVIEWED`.
~~~~

**Evidence:** claude/MCSA_Hospitality_Standard_v1.md H17: "Every line the app says to a person asks rather than orders (\"Would you like to…?\") ... Applies to men, grootmen, pros, moderators and admins, and to the USSD layer and the tour"

**Verifier's note:** The quote is in Show Me Around, Men stop 2. Hospitality H17 applies to 'the USSD layer and the tour' (canonical line 743). Note: this and change 42 both rewrite Pros stop 2, so merge them into one line.

##### 42 — claude/MCSA_Show_Me_Around_Spec_v1.md

- **Location:** Routes: Pros stop 2
- **Kind / severity:** fix_error / low
- **Touches:** none

**Current text:**

~~~~text
"Claim a request; a person answers, every time."
~~~~

**New text:**

~~~~text
"You can claim a request here. When no one is free, he is shown the numbers straight away." (The old line promised 'a person answers, every time', which is not true when nobody claims: the decided fallback is 'No counsellor free → numbers'.)
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "\"No counsellor free → numbers\";" and 26 Oct "the honest \"no counsellor free → numbers\" path stays"; canonical 24 Oct honesty rules (locked)

**Verifier's note:** Quote is Pros stop 2. Canonical lines 145 and 595 support 'No counsellor free → numbers', so 'a person answers, every time' is an overpromise. Wording note: the numbers are always shown first (canonical line 279), not only when no one is free. The new line doesn't say 'only', but it could make that clearer.

##### 43 — claude/MCSA_Show_Me_Around_Spec_v1.md

- **Location:** Rules, item 9
- **Kind / severity:** optimise / low
- **Touches:** none

**Current text:**

~~~~text
9. **R17 still stands:** every top task must work for a first-time man who skips the tour.
~~~~

**New text:**

~~~~text
9. **R17 still stands:** every top task must work for a first-time man who skips the tour. **Check:** a Playwright journey per role runs every top task with the tour declined ("I'll look around myself") and with read-aloud on; plus one run proving Help is reachable from every tour stop in ≤3 taps offline.
~~~~

**Evidence:** claude/MCSA_Build_Toolkit_v1.md: "**Playwright CLI and MCP** (Apache-2.0) | Click through every top task for every role, keyboard-only and with screen-reader checks"; repo tests/e2e/scan-steps.spec.ts and crisis-path.spec.ts exist to extend

**Verifier's note:** Quote is rule 9. Playwright is already a dependency (package.json: @playwright/test 1.63.0), and tests/e2e/scan-steps.spec.ts and crisis-path.spec.ts exist, so nothing new is added. Note: canonical line 686 says R17 is checked by watching first-time users in the hallway test. Keep that check; the automated run only adds to it.

##### 44 — claude/MCSA_Hospitality_Standard_v1.md

- **Location:** §2 table, row H12
- **Kind / severity:** contradiction / medium
- **Touches:** none

**Current text:**

~~~~text
WCAG 2.2 AA, a screen-reader run, read-aloud, SASL clips, 24 px targets
~~~~

**New text:**

~~~~text
WCAG 2.2 AA, a screen-reader run, read-aloud, SASL clips, **touch targets ≥ 48 dp (CLAUDE.md §9); WCAG 2.5.8's 24 px is only the floor axe checks**. Add an audit that measures the help link, primary buttons and list rows at ≥ 48 CSS px on every target page
~~~~

**Evidence:** repo CLAUDE.md §9: "320 px up; touch targets ≥48 dp"; tests/e2e/a11y.spec.ts:21–24 enables only axe `target-size` ("24×24 CSS px"); no script in scripts/audit/ checks 48; docs/proposals/distress-review-outcomes.md already says "targets ≥ 48 px". Same wording fix applies to Experience Excellence M8 and Screen Inventory §0.

**Verifier's note:** Quote is H12 at line 31. CLAUDE.md §9 (line 153) says 'touch targets ≥48 dp'. tests/e2e/a11y.spec.ts lines 21–24 turn on only axe's 24 px target-size rule. No script in scripts/audit checks 48. distress-review-outcomes.md says 'targets ≥ 48 px'. Experience Excellence M8 also says '24 px targets (2.5.8)'.

##### 45 — claude/MCSA_Hospitality_Standard_v1.md

- **Location:** §3 Boundaries register (add rows)
- **Kind / severity:** gap / medium
- **Touches:** none

**Current text:**

~~~~text
| Data release approvals | admins | every institutional output |
~~~~

**New text:**

~~~~text
| Data release approvals | admins | every institutional output |
| Mood ring visibility (Net / crew / nobody; hidden by default) | men | inbox, crew, Net, profile |
| Read receipts (two-way) | men | DMs, grootman thread |
| Reaction counts private/shown | men | posts, wins, rallies |
| Man Power on/off (keep paused or clear) | men | challenges, Fireside score |
| Encouragement and supportive messages off | men | in-app lines, push |
| Journal/goals backup (off by default) | men | sync service |
| Striving chips audience (everyone / crews / nobody) | men | profile, welcome card |
| Flexes opt-in | staff | staff boards |
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "mood ring hidden unless he shares"; "read receipts on by default, two-way"; 25 Oct "**Reaction counts:** hidden by default"; "**Turning Man Power off:** he's asked once whether to keep his points (paused) or clear them."; "**Encouragement lines can be switched off in Settings.**"; "**Journal/goals backup:** off by default."; "**Flexes are opt-in for each staff member.**"

**Verifier's note:** The register row quote is there. Each new boundary has a source: mood ring visibility (canonical line 34; Interaction Audit Q12), read receipts two-way (Q13 and Q13b), counts (line 541), turning Man Power off (558), encouragement switched off (563), supportive messages stop anytime (549), backup off by default (100), striving chip audience (Welcome §2), Flexes opt-in (593).

##### 46 — claude/MCSA_Hospitality_Standard_v1.md

- **Location:** §4, second bullet
- **Kind / severity:** fix_error / low
- **Touches:** none

**Current text:**

~~~~text
**Return after a helpful moment** within 7 days, reported against the 3.3% day-30 median for mental-health apps
~~~~

**New text:**

~~~~text
**Return after a helpful moment** within 7 days, reported on its own; and, separately, day-30 retention reported against the 3.3% day-30 median for mental-health apps (Baumel 2019 also gives day 15: 3.9%). Never compare a 7-day figure with a day-30 benchmark
~~~~

**Evidence:** Experience Excellence §1 (same source): "median 3.3% of users at day 30 (day 1: 69.4%; day 15: 3.9%)". A 7-day return and day-30 retention measure different windows, so the comparison overstates any result. Same fix for Brotherhood §7 and Experience Excellence §7.

**Verifier's note:** Quote is at §4 line 54. Experience Excellence line 15 gives day 30 at 3.3% and day 15 at 3.9% (Baumel 2019). Comparing a 7-day return with a day-30 benchmark is a mismatch of windows. The same comparison appears in Brotherhood §7 (line 110) and Experience Excellence line 155.

##### 48 — claude/MCSA_Hospitality_Standard_v1.md

- **Location:** §2 table, rows H9 and H15; H11 target
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
A gentle first-post moment, Respect/Solidarity reactions, firesides with a ritual
~~~~

**New text:**

~~~~text
A gentle first-post moment, Respect/Solidarity reactions, crew huddles with a ritual (same time, three opening questions). In H15 read "the avatar he made" as "the avatar he described". In H11, "First useful moment in under 2 min" becomes "time to first useful moment, measured; target set after the pilot baseline"
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "crews of 5–8 meet weekly in a **crew huddle**"; "**Avatar:** \"Describe your avatar\""; 28 Oct "**No target is guessed.**"; Fix Register F11 lists "Hospitality H9"

**Verifier's note:** Quote is H9 at line 28. Canonical line 20 (crew huddle), line 22 ('Describe your avatar') and line 719 (no target is guessed) support it. Fix Register F11 lists 'Hospitality H9'.

##### 49 — claude/MCSA_Experience_Excellence_v1.md

- **Location:** §2 'What best means' targets (and §7 men's slide)
- **Kind / severity:** contradiction / medium
- **Touches:** none

**Current text:**

~~~~text
- time from first open to first useful action: **under 2 minutes**;
- day-30 return **above 8.9%** (the best published peer-support figure);
~~~~

**New text:**

~~~~text
- time from first open to first useful action: **measured; target set after the pilot baseline**;
- day-30 return: **measured; target after the pilot baseline**; reference figures 3.3% (median) and 8.9% (best peer-support, from only 2 apps);
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 28 Oct: "**No target is guessed.** Each OPEN target is set from what the founding-cohort pilot actually measures. Until then it reads \"set after the pilot baseline\"."

**Verifier's note:** The quote is at lines 32–33 of Experience Excellence. Canonical line 719 ('No target is guessed … set after the pilot baseline') supports it. The reference figures match line 15 (3.3% median; 8.9% from 2 apps).

##### 51 — claude/MCSA_Experience_Excellence_v1.md

- **Location:** §3 table row D3 and §4 P4
- **Kind / severity:** contradiction / medium
- **Touches:** none

**Current text:**

~~~~text
**3-tap end-of-shift check-in, optional debrief, private moderators' room**
~~~~

**New text:**

~~~~text
**3-tap end-of-shift check-in, a monthly opt-in reflective round, an outside confidential support line, private moderators' room — no single-session debriefs** (same change in P4: "Shift caps, supervision, reflective rounds; no single-session debriefs")
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 26 Oct: "no forced or single-session debriefs (Cochrane; NICE NG116 says not to offer them)."; this doc's own P4 evidence: "Single-session debriefing did not prevent PTSD"

**Verifier's note:** Quote is D3 at line 82. Canonical lines 596–599 support it, and so does this doc's own P4 evidence (Cochrane: single-session debriefing did not prevent PTSD).

##### 52 — claude/MCSA_Experience_Excellence_v1.md

- **Location:** §4 table, row P1
- **Kind / severity:** contradiction / medium
- **Touches:** none

**Current text:**

~~~~text
register entry (HPCSA iRegister or SACSSP) + ID + live selfie + one reference, re-checked monthly
~~~~

**New text:**

~~~~text
register entry (HPCSA iRegister or SACSSP; SANC for nurses) + ID + live selfie + one reference, re-checked every 6 months (Q56) and at once on any report
~~~~

**Evidence:** claude/CLAUDE_CODE_MASTER_PROMPT_v2.md DECISIONS: "**Q56 Pro registration re-check:** every 6 months."; Independent Practice row 7 "Registration re-check every 6 months (Q56)"; Feature Walkthrough U4: nurses "are registered with the **SA Nursing Council (SANC)**, not the HPCSA"

**Verifier's note:** Quote is P1 at line 110. Q56 in the Master Prompt DECISIONS ('every 6 months') is an operator decision, and 'monthly' in Experience Excellence is a proposal row. Independent Practice row 7 supports the 6 months. The Feature Walkthrough U4 supports SANC for nurses. 'At once on any report' has no source; it is a design addition to mark for the operator.

##### 53 — claude/MCSA_Experience_Excellence_v1.md

- **Location:** §8 Build placement
- **Kind / severity:** contradiction / medium
- **Touches:** none

**Current text:**

~~~~text
Showcase Readiness §7 stays first (visual fixes → offline → crisis ticket).
~~~~

**New text:**

~~~~text
**Crisis path first (operator, 29 Oct):** the six Step-up fixes, each test-first and alone (DG1, queue order, F-009, shared rate limits with flood protection, run-once background jobs, booking times); then the backend for crews, the Net, grootmen, Plans and Man Power; then the items below.
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 29 Oct: "**Build order (operator, 29 Oct): crisis path first.**"

**Verifier's note:** Quote is §8 at line 165. Canonical line 810 supports it: the crisis path first, the six items, then the backend for crews, the Net, grootmen, Plans and Man Power.

##### 54 — claude/MCSA_Experience_Excellence_v1.md

- **Location:** §2 table, row M11; §3 row D11
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
**A weekly fireside ritual**: same time, same three opening questions
~~~~

**New text:**

~~~~text
**A weekly crew huddle ritual**: same time, same three opening questions (rooms are Firesides; the weekly ritual is the crew huddle). In D11 replace "a path from volunteer → senior → trainer" with "a path from moderator → senior → trainer" (all moderators paid, 19 Oct)
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "crews of 5–8 meet weekly in a **crew huddle**"; "Two tiers, **both paid and hired from outside**"; Fix Register F11 lists "Experience Excellence M11"

**Verifier's note:** The M11 (line 49) and D11 (line 90) quotes are there. Canonical lines 20 and 52 support them, and Fix Register F11 lists 'Experience Excellence M11'.

##### 55 — claude/MCSA_Brotherhood_Growth_Spec_v1.md

- **Location:** §2 'What a crew is' and the Crew guide row
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
It meets weekly in a short fireside and does challenges side by side.
~~~~

**New text:**

~~~~text
It meets weekly in a short crew huddle and works on a shared crew goal side by side. (Crew guide row: "Opens the huddle, keeps it to the charter...")
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md "crews of 5–8 meet weekly in a **crew huddle**"; this doc's 19 Oct section "the weekly crew meeting is the **crew huddle**"

**Verifier's note:** Quote is in Brotherhood §2 at line 34. Canonical line 20 and line 539 (crew challenges become shared crew goals), plus the doc's own 19 Oct line 152, support it.

##### 56 — claude/MCSA_Brotherhood_Growth_Spec_v1.md

- **Location:** §4 Side-by-side challenges (whole section)
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
## 4. Side-by-side challenges (2–4 weeks, opt-in)
~~~~

**New text:**

~~~~text
## 4. Shared crew goals and solo Plan templates (25 Oct). Crew challenges are now **shared crew goals: no winner, no Man Power**; solo challenges become Plan templates focused on personal development. **Fireside challenges are the only competition** (see the Engagement spec). Keep the safety rules row (fitness, money, alcohol) unchanged.
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 25 Oct: "**Crew challenges:** they become shared crew goals, with no winner and no Man Power. Solo challenges stay as Plan templates. Fireside challenges are the only competition."

**Verifier's note:** The §4 heading quote is at line 68. Canonical line 539 (shared crew goals, no winner, no Man Power; solo challenges stay as Plan templates; Fireside challenges are the only competition) and line 460 support it.

##### 58 — claude/MCSA_Better_Me_Journal_SMART_v1.md

- **Location:** §3.2 Co-signing, Man Power bullet; §2 tracker
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
- **Man Power:** earned when a **co-signed** SMART goal is completed **with its reflection**. Self-approved goals earn none (anti-gaming; fits "earn only from verified actions").
~~~~

**New text:**

~~~~text
- **Man Power (opt-in; superseded 25/29 Oct):** a confirmed real-life action earns 10 points (confirmed by the setter, a co-signer or an event code), at most once a day; self-approved goals earn none. Man Power only counts toward his Fireside's challenges; only he sees his total; it is never spent. The tracker shows it only if he has Man Power on.
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 25 Oct: "real-life actions, confirmed (by the setter, a co-signer or an event code)"; "10 for a confirmed real-life action"; 29 Oct "**Its only use is his share of his Fireside's challenge score**" and "**Only he sees it**"

**Verifier's note:** Quote is at line 46. Canonical lines 500–502 and 556 (10 points for a confirmed real-life action, each kind at most once a day) and lines 847–849 (Man Power counts only toward Fireside challenges, only he sees it, never spent) support it.

##### 59 — claude/MCSA_Better_Me_Journal_SMART_v1.md

- **Location:** §4 Journal, 'Nobody else ever reads it' bullet
- **Kind / severity:** contradiction / high
- **Touches:** none

**Current text:**

~~~~text
- **Nobody else ever reads it.** No AI, no research, no Man Power for entries (no reward for volume), not even under the research switch.
~~~~

**New text:**

~~~~text
- **Nobody else reads it unless he sends it.** A pro in a care relationship may ask to see entries; he chooses which entries or parts to send, or declines at no cost; he is told first that the pro may need to act on serious risk (wording lawyer-checked); sessions never depend on sharing; grootmen can't ask. No AI, no research, no Man Power for entries (no reward for volume), not even under the research switch.
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 24 Oct: "**Journal requests (changes \"the journal never leaves his phone\").** A pro may ask to see journal entries. He chooses which entries ... **Grootmen cannot request entries.**"

**Verifier's note:** Quote is at line 62. Canonical lines 233–241 (24 Oct journal requests, safeguards, grootmen can't ask) and line 421 (a care relationship is required) support it.

##### 60 — claude/MCSA_Better_Me_Journal_SMART_v1.md

- **Location:** §3.3 'Now: the pro's template + rules'; N120
- **Kind / severity:** contradiction / medium
- **Touches:** none

**Current text:**

~~~~text
The pro who writes the lesson writes 2–3 SMART templates. AI may help draft them, and the pro signs them.
~~~~

**New text:**

~~~~text
The pro who writes the lesson writes 2–3 SMART templates and signs them. (AI drafting help, N120, is roadmap and off until legally cleared.)
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 24 Oct: "**AI features already designed** (pro verification pre-fill E2, PR-27, N120, PR-38) stay on the roadmap, **off until legally cleared**. Not built now."

**Verifier's note:** Quote is at line 50. Canonical line 326 says N120 stays on the roadmap and off until legally cleared.

##### 61 — claude/MCSA_Better_Me_Journal_SMART_v1.md

- **Location:** §1, §3.1 step 5, §6 open values
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
Everything sits in the **Better Man** tab (main menu: Majita · Better Man · Help · Settings · Profile). The file keeps its old name.
~~~~

**New text:**

~~~~text
Everything sits in the **Better Man** tab (main menu: Majita · Better Man · Help · Settings · Profile), whose five parts are My plans · Tools · Journal · Courses · Pros (29 Oct). A SMART goal is one kind of **Plan** (24 Oct). The file keeps its old name. (Also: §3.1 step 5 — his grootman is pre-picked as co-signer, his crew guide if he has none, others under 'Someone else', sharing pre-set to 'ticks only' (25 Oct); §6 — journal backup decided: off by default, asked once (19 Oct); Man Power amounts decided (25 Oct).)
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 29 Oct "Better Man = My plans · Tools · Journal · Courses · Pros"; 24 Oct "become one **Plan**"; 25 Oct "**Co-signing:** stays. His grootman is pre-picked"; 19 Oct "**Journal/goals backup:** off by default."

**Verifier's note:** Quote is at line 11. Canonical lines 789 (five parts), 303 (Plan), 459 (co-signing pre-pick and 'ticks only'), 100 (backup off, asked once) and 556 (point values) support it.

##### 62 — claude/MCSA_Coping_Toolkit_Spec_v1.md

- **Location:** §1 table row T1; §2 'Short' and 'Afterwards'
- **Kind / severity:** contradiction / low
- **Touches:** none

**Current text:**

~~~~text
Choice of 1, 3 or 5 minutes
~~~~

**New text:**

~~~~text
Choice of 1, 2 or 5 minutes (default 2). In §2: "**Short:** 1, 2 or 5 minutes; default 2." and "**Afterwards:** 'How do you feel now?' (1–5) is always asked; Skip is one tap."
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 25 Oct: "coping tools default to 2 minutes (choice of 1, 2 or 5)" and "**\"How do you feel now?\" is always asked** after a tool."

**Verifier's note:** Quote is T1 at line 21. Canonical lines 403 (default 2 minutes, choice of 1, 2 or 5) and 404 ('How do you feel now?' always asked) support it. Skip stays one tap, as §2b already says.

##### 64 — claude/MCSA_Coping_Toolkit_Spec_v1.md

- **Location:** §3 Where tools appear
- **Kind / severity:** gap / medium
- **Touches:** none

**Current text:**

~~~~text
- **Better Man → Tools:** all tools, grouped by need.
~~~~

**New text:**

~~~~text
- **Better Man → Tools:** all tools, grouped by need, plus **"Talk it through with a pro"** listed beside the 2-minute pause (29 Oct), and the **drinking and drugs card** (B11; verified substance-use services in the directory, numbers shown only after a human dials them).
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 29 Oct: "**Tools also lists \"Talk it through with a pro\"** beside the 2-minute pause" and "**Drinking and drugs path** (B11): a card in Tools and Help"

**Verifier's note:** Quote is at line 65. Canonical lines 790 ('Talk it through with a pro' listed beside the 2-minute pause) and 868 (B11 card in Tools and Help; numbers only after a human dials them) support it.

##### 66 — claude/MCSA_Feature_Walkthrough_v1.md

- **Location:** Top of file (status banner)
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
# MCSA feature walkthrough: premortem and blind spots (v1, started 5 Oct 2026)
~~~~

**New text:**

~~~~text
Insert under the title: "> **Status (30 Oct):** 4 of 18 units walked (U3, U4, U17, U13); U2, U9, U8, U14, U7, U12, U16, U1, U6, U10, U5, U11, U18, U15 were never walked. Some 5–6 Oct decisions here are superseded by `MCSA_CANONICAL_DECISIONS.md`: Track 3 → track pending (Q-C1); 'one small machine' on Fly → no host chosen, demo from the laptop; U4 'replies to flagged posts held' → no replies on heavy-words posts (Q1); U4 'He may harm someone → clinical lead' → risk to others goes to the on-call pro (19 Oct). Where they differ, the canonical file wins."
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "Risk to others goes to the on-call professional."; "**Track: OPEN.**"; "No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop."; Interaction Audit Q1; CORRECTION_NOTICE_remaining_docs.md Feature Walkthrough row → "Track pending; zero-cash demo from the laptop"

**Verifier's note:** I read the Feature Walkthrough in full with project_read. Its title matches, and it contains only U3, U4, U17 and U13 of the 18 units listed. Each superseded item checks out: Track OPEN (canonical line 76), no host and a laptop demo (line 59), Q1 and the CORRECTION_NOTICE on replies, and risk to others going to the on-call pro (line 159). Wording: 'not walked in this doc' is safer than 'never walked'.

##### 67 — claude/MCSA_Feature_Walkthrough_v1.md

- **Location:** U13, operator decisions (6 Oct), 'Export and delete'
- **Kind / severity:** safety / high
- **Touches:** decided

**Current text:**

~~~~text
**re-confirm identity first** (passphrase or passkey);
~~~~

**New text:**

~~~~text
**re-confirm identity first** (passphrase or passkey) — **OPERATOR TO CONFIRM against 25 Oct 'one tap with a 7-day undo'**. Recommendation: keep the identity re-confirm, then one tap, then the 7-day undo. Trade-off: one extra step for him, but it blocks this unit's worst shared-phone story (someone with his unlocked phone exports or deletes everything).
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 25 Oct: "**Deleting his account:** one tap with a 7-day undo (value OPEN); one combined data download." vs this doc's U13 worst story "`GET /api/me/export` needs **only a session**"; repo src/routes/api/me/export and api/me/delete exist

**Verifier's note:** Quote is in the U13 operator decisions (6 Oct). Canonical line 408 says 'one tap with a 7-day undo (value OPEN)'. The two can be combined, and marking it OPERATOR TO CONFIRM fits a safety-relevant decided item. Keep '(value OPEN)' on the 7 days. Label 'decided' is right.

##### 69 — claude/MCSA_Feature_Walkthrough_v1.md

- **Location:** U3, operator decisions, 'Staff alerting, all four layers'
- **Kind / severity:** contradiction / medium
- **Touches:** decided

**Current text:**

~~~~text
- **Staff alerting, all four layers:** content-free web push to staff phones; an SMS backup; an automated voice call for the backup roster; and escalation to the clinical lead and the operator if fallback goes unclaimed.
~~~~

**New text:**

~~~~text
Add after this bullet: "*Narrowed 17 Oct (Experience Excellence §9 P3): crisis-alert backup is push + SMS (push first, SMS if still unclaimed); push is a §12.3 stop. Whether the automated voice call and the operator escalation still stand is OPERATOR TO CONFIRM.*"
~~~~

**Evidence:** claude/MCSA_Experience_Excellence_v1.md §9: "**P3:** crisis alert backup is **push + SMS** (push first, SMS if still unclaimed). The push dependency is a §12.3 stop."

**Verifier's note:** The quote is in the U3 operator decisions. Experience Excellence §9 P3 (line 180) reads 'crisis alert backup is push + SMS … The push dependency is a §12.3 stop'. Canonical line 141 keeps §9 in force. It is marked OPERATOR TO CONFIRM, and the label 'decided' is right.

##### 71 — claude/MCSA_Hilda_Feedback_Requirements_v1.md

- **Location:** Top of file (status banner)
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
# MCSA — Hilda's feedback, turned into requirements (v1.4, 29 Sept 2026: adds §4b cohesion between screens and roles)
~~~~

**New text:**

~~~~text
Insert under the title: "> **History record (30 Oct).** Several requirements here were later changed by the operator; `MCSA_CANONICAL_DECISIONS.md` wins: R4.1/R4.2 'Inner circles' → Firesides; §4a footer → Majita · Better Man · Help · Settings · Profile (Indaba inside Better Man); R1.1 volunteers → paid moderators hired from outside; R2.3 'paid' slots → sessions free to the man, sponsor-funded; R2.4 list demotion and money penalty → not now (ratings staff-only); R5 consultations → hybrid with in-person referral, lawyer to confirm Booklet 10. §4b's cohesion requirement (R4b.1) still stands."
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md: "rooms are **Firesides**"; "**Main menu:** Majita · Better Man · Help · Settings · Profile"; "**Sessions: free to the man, sponsor-funded.**"; "both paid and hired from outside"; CORRECTION_NOTICE_remaining_docs.md Hilda row "New menu; Firesides; ratings staff-only; no money penalties now"

**Verifier's note:** The title quote is there. Each change in the banner checks out against the Hilda doc: R1.1, R2.3, R2.4, R4.1 and R4.2, §4a, R5, R4b.1. Canonical (lines 17, 19, 48, 52) and the CORRECTION_NOTICE Hilda row support them. Experience Excellence §9 'P (consultations): hybrid, with an in-person referral option; the lawyer confirms … Booklet 10' supports the R5 line. I read the Hilda doc's lines 1–80 in full and grepped the rest.

##### 72 — claude/MCSA_Community_Partners_v1.md

- **Location:** §2 'Listed in the directory' bullet
- **Kind / severity:** gap / low
- **Touches:** none

**Current text:**

~~~~text
- **Listed in the directory** under "Community partners", with what they offer, cost, languages and area. Verified, and labelled **"Not a health professional"**.
~~~~

**New text:**

~~~~text
- **Listed in Help → directory** under "Community partners", with what they offer, cost, languages and area. Verified, and labelled **"Not a health professional"**. **Scope widened 29 Oct:** traditional healers and other spiritual and religious leaders are researched as potential partners (B13), under the same label and guardrails, never on the crisis path; how each group is verified is researched before onboarding (not invented).
~~~~

**Evidence:** claude/MCSA_CANONICAL_DECISIONS.md 29 Oct: "**Traditional healers: research them as community partners (B13), and widen it (operator): \"include other kinds of spiritual and religious leaders as potential community partners.\"** All labelled \"Not a health professional\", never on the crisis path."; 25 Oct "community partners in Help"

**Verifier's note:** Quote is in §2. Canonical line 870 (B13, widened to spiritual and religious leaders, 'Not a health professional', never on the crisis path) and line 454 (community partners in Help) support it. The doc's own §0 says the verification route is researched before onboarding.

#### 3. Unconfirmed list

The input's "uncertain" list is empty. These are not claimed as fact anywhere in the plan.

**A. The reviewer's unverified notes (from the input, as given)**
1. Contents of the Claude Docs "MCSA Screen & Journey Inventory v2" and "Ecosystem Map" (its section 7 list of seven docs to rewrite) were not available and not read.
2. NICE NG116 "do not offer psychologically-focused debriefing" wording: the nice.org.uk fetch was blocked. The debrief changes (11, 28, 39, 51) rest on the canonical 26 Oct decision and `MCSA_Evidence_Staff_Wellbeing_v1.md`, which itself quotes a secondary source.
3. `CLAUDE_CODE_MASTER_PROMPT_v2.md` DECISIONS Q55–Q67 were read only through search snippets, not the full document (affects 52's Q56 citation).
4. Not re-verified: SAMHSA "40–60 training hours" (Grootman spec); the panel-partner list (Pro spec, from the superseded Strategic Entry Brief); "Hospify closed in 2022" (Independent Practice); Chameleon tour figures (Show Me Around); "SADAG 72 h course, R300" (Experience Excellence); the MPS claim that Booklet 10 bars telehealth-only practice.
5. Whether the 25 Oct "one tap with a 7-day undo" deletion was meant to replace the 6 Oct identity re-confirm (change 67 asks the operator).
6. Whether the 17 Oct "push + SMS" alert backup replaced the 5 Oct four-layer staff alerting or only named its first two layers (change 69 asks the operator).
7. Canonical internal tension: 19 Oct "Distress queue: the on-call rota only" against 26 Oct moderator exposure "after a set number of distress items in a shift". The operator should say whether moderators see distress items at all.
8. Feature Walkthrough 5 Oct U4 (word check on his phone, nothing to the server without his yes) against the 25/29 Oct heavy-words card ("someone from our care team may read it"). The operator should confirm the server-side pre-sort stays consent-gated.
9. Master Prompt v2 Q64 (4 Oct) says the bigbro/grootman proposal is "approved"; canonical 19 Oct says grootman rules are still a §12.6 design stop. The later canonical line was treated as current.
10. Feature Walkthrough quotes were checked by eye against project_read output (file not saved because it types emergency numbers). The Pro spec corpus copy equals the repo body on 7 spot-checked strings, not byte-compared.

**B. Parts of verified changes that the verifier found unsourced or soft (apply only with the named check)**
1. **39** — "the outside confidential support line and reflective round stay open to him" after a moderator steps back is a design extension with no source. Flag for the operator before applying.
2. **52** — "and at once on any report" (registration re-check) has no source. Mark it for the operator; the 6-month re-check (Q56) and SANC for nurses are sourced.
3. **19** — "not moderators" for verification work is an inference from "Admins for now: the founders". The change already makes any code narrowing wait for the operator.
4. **06** — "paid to the pro per session from the sponsor pool" simplifies: men without a sponsor code use the general pool (CSR/grants, canonical line 96).
5. **04** — "offline included" depends on the offline crisis ticket (F-009), which is not built, so that Tier-1 test cannot pass until F-009 lands.
6. **13** — "F-008 is fixed on the pro side" should read "F-008's fix is decided (PR-10), not built", so it is not read as built.
7. **30** — the Screen Inventory was read in part (greps on the stale lines); the 7-day undo value is OPEN.
8. **16** — Hilda R4.3 (every new circle request needs moderator approval) is only partly kept; the verifier suggests stating it outright. Not decided.
9. **42** — the numbers are always shown first (canonical line 279), not only when no one is free; the new line should make that clear.

#### 4. Refuted changes (not used)

- **01** (Pro spec): rewrites past verification counts as if a fresh check happened; add a dated note that the count is now 28 instead.
- **02** (Pro spec): "Accessibility AI is limited to read-aloud and voice input" has no source and conflicts with Q58 (live captions via an in-country provider).
- **05** (Pro spec): calls the safety plan "clinician-reviewed"; the source says clinician review is pending (UNSIGNED).
- **07** (Pro spec): "Closed: no" for pro contact is wrong (Q33 and the 19 Oct ask-first notice allow contact through the care thread); item 8 on payments is unclear.
- **09** (Pro spec): relabels file:line facts from 0b0dd837 to b467b27 before re-checking them; keep the old commit and re-check first.
- **12** (Pro spec): moving P16 to its own doc rests on two unsupported claims (P16 wholly valid; "Claude Code is likely to skip it").
- **18** (Moderator spec): "a pro's sign-off" for a moderator override is weaker than Master Prompt §L (clinical lead plus a psychologist or psychiatrist they pick).
- **20** (Moderator spec): says advisory locks are "already adopted for the crisis sweeper" (not in code at b467b27) and adds Toxiproxy without flagging it as a new dependency.
- **23** (Grootman spec): states "no counts shown" for awards as decided; canonical lists it as Claude's undecided proposal.
- **25** (Grootman spec): claims a rules-only organiser for grootmen is on the table in AI Helper Proposals G12, which does not cover grootmen; quietly sets aside Q63.
- **27** (Grootman spec): "grootmen as crew guides" overreaches; the default is a trained member rotating, grootman as backup (N88), still a §12.6 stop.
- **33** (Interaction Audit): deletes the batch 8 N6 line that records an operator "Yes"; mark it superseded in place instead.
- **36** (Welcome doc): the "decided flow" leaves out the decided skippable welcome story and the walk-out after account creation.
- **37** (Welcome doc): puts "a spoken label for read-aloud" among operator decisions; canonical marks it Claude's note, not decided.
- **47** (Hospitality): puts hospitality audits straight after the crisis fixes, skipping the decided backend step (crews, Net, grootmen, Plans, Man Power).
- **50** (Experience Excellence): the interim "on-phone-only check-ins" rule would quietly drop the decided escalation on the heaviest face; leave it to the operator.
- **57** (Brotherhood): marks the whole design-notes section resolved; only the name clash, DM unlock (Q16) and ticks board (G2) are resolved.
- **63** (Coping Toolkit): labels a course without the sleep window "Strong" using evidence for a different package; removing §6 loses its "urges" item.
- **65** (Coping Toolkit): "registry study" is not in the source; use the source's wording.
- **68** (Feature Walkthrough): refers to crisis-line entries by an ID field that does not exist; refer to them by their `name` values instead.
- **70** (Independent Practice): would change the adopted differential-privacy rule (Q24–Q27) while labelled "none"; "secondary suppression" has no source.
- **73** (repo SPEC_* headers): "Never build: … AI scribe/assistant/moderator AI" contradicts canonical ("off until legally cleared"; L75 already built behind AI_MODE=off).

#### 5. Files not fully read

- `/home/claude/corpus/repo_st5/operator/SPEC_PROFESSIONAL_v1.md` — header and headings read; body compared to project text by 7 distinctive strings
- `/home/claude/corpus/project/claude__MCSA_Fix_Register_v1.md` — lines 1-90 only (consulted)
- `/home/claude/corpus/project/claude__MCSA_Build_Toolkit_v1.md` — grep for tools relevant to roles only (consulted)
- `/home/claude/corpus/repo_st5/docs/proposals/distress-review-outcomes.md` — first 40 lines (consulted)
- `claude/CLAUDE_CODE_MASTER_PROMPT_v2.md` — only project_search snippets (DECISIONS Q44-Q70)
- `repo code spot checks` — grep/sed of 0003, authz.ts, review/+page.server.ts, expert/+page.server.ts, 0017, posts.ts, dm.ts, bookings.ts, rally.ts, moderation-assist.ts, 0023, tests/e2e/a11y.spec.ts, scripts/audit list

### W1.5 D design, language and access: register and verified changes (wave 1)

Source: /home/claude/rev/w1in/D_design_language_access.json and the group report /home/claude/rev/clusters/D_design_language_access.md. Change ids are shortened: '-02' means D_design_language_access-02. The report uses the same numbers (D-02 = -02). No phone numbers appear here; lines are named only.

Limits first: the reviewer worked from a repo snapshot (build/st5 at b467b27). Nothing was changed and nothing was run on a phone. Contrast ratios were recomputed by script with the WCAG 2.1 formula. WebP sizes were measured, but image quality was not judged on a device. The Semi-final screens PDF has no text layer; it was read as images, and small print on pages 2-4 and 6-12 was not legible. The canonical decisions file and several repo folders were read by section, not end to end (section 5). One web page was fetched (OpenSLR 32); the web.dev Baseline page was blocked. Confidence: high on the code, file and maths facts (re-derived by the verifier at source); lower on design judgements (marked in the verifier notes) and on anything in the unconfirmed list.

Counts: 21 resources; 23 verified changes; 0 uncertain changes, plus 11 unverified review notes and 7 findings that appear only inside refutation notes (18 unconfirmed items in all); 17 refuted changes; 7 files not fully read.

#### 1. Register

| Resource | Verdict | Reason | Adopted into the plan (not yet applied to the doc) |
|---|---|---|---|
| MCSA_Visual_System_v1.md | merge into new claude/MCSA_Design_System_v2.md (with the Screen Design System and the Spacing System) | Its contrast maths is correct, but MUTED, LINE and ACCENT were superseded by the 23 Sep override; its screen IDs point to the wrong screens (A6, A3, A15); 'Landing: no imagery, under 50KB' is contradicted by the design; its decisions are mostly settled. Refuted (not used): -06, -07, -09, -10. | -02, -05, -08, -11 |
| claude/MCSA_Screen_Design_System_v2.md | merge into new claude/MCSA_Design_System_v2.md | 'Inter throughout', the hero-veil gradient and the centre-action shadow break LOCKED rules and the code; the 'crisis numbers re-checked monthly' claim has no evidence; #FBF7F2, #FBF6EF and #BDB5AD exist nowhere in code; the avatar flow and A13 are superseded. Refuted (not used): -12, -14, -16. | -02, -13, -15 |
| claude/MCSA_Spacing_System_v1.md | revise (then merge later into claude/MCSA_Design_System_v2.md) | Current (27 Oct) and the golden-ratio maths reproduces; the starting map has gaps against real repo values (36, 90, 120, negatives); the rem rationale is only half true while type is set in px. Refuted (not used): -18. | -02, -17 |
| claude/MCSA_UX_Advice_Audit_TimGabe_v1.md | revise | Counts reconcile (104 rows; 34/34/29/5/2). The superseded banner names only Man Power, but streaks, crew-vs-crew, brother's-fund donation, lesson autoplay, Flexes, grootman awards and the 8-video summary are also stale. | -40 |
| claude/MCSA_Avatar_Builder_Spec_v1.md | retire | Superseded by 'Describe your avatar' (4 Oct; canonical). Kept as history; its notice already exists. Its internal maths is correct. | none |
| claude/SUPERSEDED_NOTICE_MCSA_Avatar_Builder_Spec_v1.md | revise | It must also warn that the demo app still ships collage-crop avatars, including a8 (green mask + lightning, the K5 IP risk), used for seed member Mzwakhe. Refuted (not used): -32. Verdict is revise, but its only change was refuted, so no verified text exists yet. | none |
| claude/MCSA_Sticker_Research_v1.md | revise | The under-18 and languages open questions are answered; 'Majita' and 'Bra' carry review flags in the research yet are core app vocabulary. Refuted (not used): -33, -34. Verdict is revise, but both its changes were refuted, so no verified text exists yet. (-35 uses this doc as evidence only.) | none |
| claude/MCSA_TTS_Provider_Research_v1.md | revise | 'Build on Azure now' is superseded by the 29 Oct native-speaker decision; open data now exists for isiXhosa and Setswana (OpenSLR 32, CC BY-SA 4.0). Refuted (not used): -36. Verdict is revise, but its banner change was refuted, so no verified text exists yet. (-21 carries the OpenSLR 32 fact into an operator proposal.) | none |
| MCSA Semi-fiinal screens.pdf | keep | History only. Needs a notice: its A8 shows the old mislabelled Cipla line and 'Talk. 24 hours. Free.', only three language chips, mood colours outside white + brown, the avatar builder and 'rooms'. | -37 |
| MCSA Avatar Schem.png | keep | Source collage and IP-risk reference; identical to docs/design-canvas/uploads copy. | none |
| operator/OPERATOR_ACCESSIBILITY_v1.md | keep | Operator words. The file named v1 actually holds v3.5 (latest, 23 Sep); a pointer is needed (change 19). | -19, -20, -21, -35 |
| operator/OPERATOR_ACCESSIBILITY_v3.4.md | retire into operator/OPERATOR_ACCESSIBILITY_v1.md (holds v3.5) | Superseded by v3.5, which adds Block I; SESSION_STATE and CLAUDE.md Appendix #17 still cite v3.4. | -19, -20 |
| operator/OPERATOR_ACCESSIBILITY_AI_PRESUB_v1.md | keep | Operator words; its timebox passed and nothing was built, so it needs a status line in SESSION_STATE. | -22, -24, -35 |
| operator/OPERATOR_LANGUAGES_v1.md | keep | Operator words; its card path and byte size are stale (flag only). | -24 |
| operator/OPERATOR_VOICE_OPTION_A_v1.md | keep | History; its cut-off of 25 Sep 14:00 passed and nothing was built. | -22, -24 |
| docs/accessibility/time-limits.md | keep | Current and evidenced; its two open verdicts are still open. | none |
| docs/i18n/G1-inventory.md | keep | Current and reproducible. | none |
| config/i18n/a11y.v0.json | keep | Consistent with gen-i18n. | none |
| config/i18n/supplied/README.md | revise | It says ids are only the five switchable strings; gen-i18n also accepts the a11y keys. | -31 |
| docs/extracted/ (generated) | keep | Generated, never hand-edited; fixes go through overrides, wire.js and the generators (changes 25-29, 39). Refuted (not used): -25, -26. Applied changes reach it only through overrides and generators: -04 edits overrides/tokens.override.json; -27, -28, -29 edit config/copy-overrides.v0.json; -39 edits tools/extract-directory.mjs. | -04, -27, -28, -29, -39 |
| docs/design-canvas/ | keep | Design history; its captions are stale (E2 'then deleted', A14 'streak', A9 'recolours your avatar app-wide'); avatars and parts weigh 6.5 MB. | none |

Verified changes whose target is not a register row: -19 (repo CLAUDE.md READ FIRST and Appendix #17), -22 (repo SESSION_STATE.md), -30 (tools/gen-i18n.mjs), -38 (CLAUDE.md §2 Visual, LOCKED, flag only). They are listed against the operator docs or resources they come from where that applies.

#### 2. Verified changes in full

Each change keeps the reviewer's proposed text word for word. Where the verifier found a nit, it is given after the change as 'Correction to carry', so the text and the correction travel together. Changes marked operator_words are proposals only: the operator's files are never rewritten.

##### -02
- **Doc:** new project doc claude/MCSA_Design_System_v2.md
- **Location:** new; replaces MCSA_Visual_System_v1.md, claude/MCSA_Screen_Design_System_v2.md and claude/MCSA_Spacing_System_v1.md
- **Kind / severity:** simplify / medium
- **Touches:** decided (listed in the plan, section 9, as 'Claude changed this decision')
- **Current text:** (three separate docs with three screen-numbering schemes and two font rules)
- **New text:** One doc with these sections: (1) tokens: 7 palette tokens + white at the override values, with recomputed ratios; (2) text-on-surface rules; (3) type scale in rem; (4) spacing scale and R16; (5) shape and word for state (verified, pending, error, success); (6) the help floor and the crisis card as built; (7) 'where the design refuses the obvious'; (8) mood colours as an OPEN item; (9) screen IDs only from docs/extracted/screen-index.json; (10) certificate strength per layer.
- **Evidence:** Canonical 24 Oct: 'one font family and type scale, one radius set and spacing scale, and a motion style, all inside the locked white + brown'. Number collisions: the Visual System 'Help screen / A6' vs screen-index '"A6", "sticker"'.
- **Verifier's check:** The canonical 24 Oct quote exists (line 214: 'one font family and type scale, one radius set and spacing scale, and a motion style, all inside the locked white + brown'). The collision is real: the Visual System has 'Help screen / A6', while screen-index panelIndex has ['A6','sticker','Sticker picker'] and ['A8','help','Help']. tokens.json has exactly 7 palette tokens. The section list matches canonical and the decided items. Caveats: the 'current_quote' is a paraphrase. 'Three docs with three numbering schemes' is loose, because the Spacing System numbers no screens; the three schemes are the Visual System, the SDS and screen-index. Canonical 27 Oct cites claude/MCSA_Spacing_System_v1.md as the spec, so the merge needs a superseded notice that points there.
- **Correction to carry:** The merge needs a superseded notice on the Spacing System pointing to the new doc, because canonical 27 Oct cites it as the spec. 'Three numbering schemes' is loose: they are the Visual System, the Screen Design System and screen-index.json (the Spacing System numbers no screens).

##### -04
- **Doc:** repo_st5/docs/extracted/overrides/tokens.override.json
- **Location:** "method" field
- **Kind / severity:** fix_error / low
- **Touches:** none
- **Current text:** TINT and the mood colours are untouched
- **New text:** TINT is untouched. Mood colours are not overridden, except `low`, which the design defines as LINE by value and so follows LINE to #80634A (tools/palette.mjs).
- **Evidence:** src/lib/generated/tokens.css: '--mood-low: #80634A;'. tools/palette.mjs: 'A mood whose colour is an overridden token follows the override'.
- **Verifier's check:** The quote 'TINT and the mood colours are untouched' is in the method field of tokens.override.json. tokens.json defines mood low = #8A6A50 (= LINE). palette.mjs says 'A mood whose colour is an overridden token follows the override', and generated tokens.css has '--mood-low: #80634A;'. The record is inaccurate today and the proposed wording matches what the code does. Mood 'okay' = TINT (#C4A484) is not overridden. touches=none is fine: this is the build's own record text, and the operator's decidedBy quote is untouched.

##### -05
- **Doc:** MCSA_Visual_System_v1.md
- **Location:** Core tokens table, rows muted / line / accent
- **Kind / severity:** stale / medium
- **Touches:** decided (listed in the plan, section 9, as 'Claude changed this decision')
- **Current text:** | `muted` | `#6F5340` | **7.03** |
- **New text:** | `muted` | `#6C513E` | 7.28 (6.00 on paper, 4.52 on wash) | … | `line` | `#80634A` | 5.52 (4.55 on paper; 3.43 on wash: fails) | … | `accent` | `#846241` | 5.52 (4.55 on paper; white text on it 5.52) | — footnote: darkened by operator decision 23 Sep 2026 (docs/extracted/overrides/tokens.override.json).
- **Evidence:** tokens.override.json ratiosAfter: MUTED {WASH 4.52, PAPER 6.0, white 7.28}; LINE {PAPER 4.55, white 5.52}; ACCENT {PAPER 4.55, whiteTextOnIt 5.52}. Recomputed by WCAG 2.1 script: identical; line/wash and accent/wash both 3.43.
- **Verifier's check:** The quote exists in MCSA_Visual_System_v1.md. I recomputed every ratio with my own WCAG 2.1 script: muted #6C513E 7.28 white / 6.00 paper / 4.52 wash; line #80634A 5.52 / 4.55 / 3.43; accent #846241 5.52 / 4.55 / 3.43. They match tokens.override.json ratiosAfter. The footnote cites the 23 Sep operator decision. The Visual System is Claude-authored, so this is not operator words, and 'decided' is right (the darkening is decided).

##### -08
- **Doc:** MCSA_Visual_System_v1.md
- **Location:** Type section
- **Kind / severity:** optimise / medium
- **Touches:** decided (listed in the plan, section 9, as 'Claude changed this decision')
- **Current text:** Four sizes: 28 / 20 / 16 / 13. Two weights: 400, 600.
- **New text:** Four sizes in rem: 1.75 / 1.25 / 1 / 0.8125 (28/20/16/13 px at the default 16 px). Two weights: 400, 600. The 0.8125 rem (13 px) step is the text floor (answers accessibility v3.5 I4). Applied through the converter seams, never by hand-editing generated files.
- **Evidence:** Phone.svelte has 19 distinct px sizes and 309 font-size uses, 20 below 12 px (9px ×3, 10px ×7, 11px ×10). v3.5 I4: 'Propose a floor — the design system chooses the value, not you'. Spacing System: units are rem 'so spacing grows with his text-size setting'. Trade-off: 15 px (75 uses) and 12 px (71 uses) collapse onto the scale; the operator signs off on screenshots.
- **Verifier's check:** The quote exists. Rem conversions are correct (28/16=1.75, 20/16=1.25, 13/16=0.8125). Recount of Phone.svelte: 19 distinct px sizes; below 12 px, 9px×3, 10px×7, 11px×10 (=20); 15px×75; 12px×71. I4 text verified (OPERATOR_ACCESSIBILITY_v1.md:194). The Spacing System rem quote is verified. Caveats: '309 font-size uses' is the count of lines containing font-size. There are 397 px declarations by my count, and the operator's I1 measured 396. I4 says 'bring it to me before changing the design', so this is the design system's proposed floor and still needs the operator's sign-off before converter seams change. The trade-off line says so.
- **Correction to carry:** This is a proposed floor. Accessibility I4 says 'bring it to me before changing the design', so the operator signs off on screenshots before any converter seam changes. Count fix: 309 is the number of lines containing font-size; the verifier counts 397 px declarations (the operator's I1 measured 396).

##### -11
- **Doc:** MCSA_Visual_System_v1.md
- **Location:** The crisis exception
- **Kind / severity:** contradiction / low
- **Touches:** none
- **Current text:** `ink` on pure `white` at 16.30, largest type in the system, biggest targets. No tint, no card, no decoration.
- **New text:** As built: the page is `paper`; each line is a `white` row with a 1 px `wash` border, radius 14 and at least 48 px tall; text is `ink` on white (16.30). Any change to the card is its own reviewed unit.
- **Evidence:** static/help-card.html: 'html{background:#F0E8DE}' and '.line{…background:#fff;border:1px solid #DCC9B2;border-radius:14px;…min-height:48px}'. Spacing System: 'The crisis card (`/help`) is excluded from S2–S4 and gets its own reviewed unit'.
- **Verifier's check:** The quote exists in the Visual System. static/help-card.html confirms html background #F0E8DE (paper); .line has background #fff, a 1px solid #DCC9B2 border, border-radius 14px and min-height 48px; text #2B1D14 on white = 16.30 (recomputed). The Spacing System quote 'The crisis card (`/help`) is excluded from S2–S4 and gets its own reviewed unit' is verified. The new text describes the card as built and keeps changes as their own reviewed unit.

##### -13
- **Doc:** claude/MCSA_Screen_Design_System_v2.md
- **Location:** The colour rule table, Card surface row
- **Kind / severity:** contradiction / medium
- **Touches:** decided (listed in the plan, section 9, as 'Claude changed this decision')
- **Current text:** | Card surface | `#FBF7F2` | every card, borderless, ink text |
- **New text:** | Card surface | `paper` `#F0E8DE` (as built) | cards on white; never #FBF7F2, which measures 1.07:1 against white and vanishes on budget LCDs |. Also strike the cream #FBF6EF and muted-on-brown #BDB5AD rows, or add them to tokens.json by operator decision.
- **Evidence:** Recomputed: #FBF7F2 vs white 1.07; paper vs white 1.21. Visual System cheap-panel rule: 'Skip a step whenever two surfaces must be distinguishable.' #FBF7F2, #FBF6EF and #BDB5AD have zero occurrences in src/, static/ and docs/extracted; Phone.svelte uses #F0E8DE 68×.
- **Verifier's check:** The quote exists. Recomputed: #FBF7F2 vs white 1.07, paper vs white 1.21. #FBF7F2, #FBF6EF and #BDB5AD have zero occurrences in src/, static/, docs/extracted and docs/. #F0E8DE appears 68× in Phone.svelte. The cheap-panel quote is verified in the Visual System. Caveat: 'vanishes on budget LCDs' is design judgment from the Visual System, which says it was 'Not tested on target hardware'. It should be worded as a risk, not a measured fact.
- **Correction to carry:** Word 'vanishes on budget LCDs' as a risk, not a measured fact (the Visual System says it was 'Not tested on target hardware'). The cream and muted-on-brown rows: strike them, or add them to tokens.json only by operator decision.

##### -15
- **Doc:** claude/MCSA_Screen_Design_System_v2.md
- **Location:** The colour rule, last paragraph
- **Kind / severity:** stale / low
- **Touches:** none
- **Current text:** A shade-400 `#A67C52` fill carries no text in either direction (3.47 on cream, 4.37 on ink — both fail AA), which is why the mid-brown "faded" fills were removed entirely rather than re-toned.
- **New text:** ACCENT was darkened to #846241 on 23 Sep (operator). It now carries white text at 5.52:1 and is used on 2 buttons and 3 text uses (tokens.override.json).
- **Evidence:** tokens.override.json ACCENT: 'to': '#846241', 'whiteTextOnIt': 5.52, 'usedAs': '… 2 button backgrounds with white text'. 3.47 and 4.37 recomputed (correct for the old value).
- **Verifier's check:** The quote exists. Recomputed: #A67C52 on #FBF6EF 3.47 and on ink 4.37 (correct for the old value); #846241 with white text 5.52. tokens.override.json ACCENT to '#846241', whiteTextOnIt 5.52, usedAs '... 3 text uses, 2 button backgrounds with white text' all verified.

##### -17
- **Doc:** claude/MCSA_Spacing_System_v1.md
- **Location:** Starting map
- **Kind / severity:** gap / low
- **Touches:** none
- **Current text:** 4px → 3xs · 5–7px → 2xs · 8–12px → xs · 13–20px → sm · 22–30px → md · 40–48px → lg · 56–72px → xl · 100px → 2xl.
- **New text:** 4px → 3xs · 5–7px → 2xs · 8–12px → xs · 13–20px → sm · 21–33px → md · 34–54px → lg · 55–88px → xl · 89px and up → 2xl. Negative margins (−1 to −12 px, avatar overlaps) and 1–3 px hairlines are layout, not spacing; list each one. The relationship rule still overrides this map.
- **Evidence:** Recount on repo_st5 (17 .svelte/.css files): 858 padding/margin/gap rules, 40 distinct px values including 36, 90, 120, 2.5 and −12…−1. The current map leaves 21, 31–39, 49–55, 73–99 and >100 unmapped. Golden-ratio steps recomputed (0.236…6.854 rem) and correct.
- **Verifier's check:** The quote exists. My recount over 17 .svelte/.css files gives 858 padding/margin/gap rules and 40 distinct px values (−12…−1, 1, 2, 2.5, 3 … 36, 66, 90, 100, 120), so the current map leaves 21, 31–39, 49–55, 73–99 and >100 unmapped. The new bands match arithmetic nearest-step midpoints of the golden-ratio steps (20.95, 33.9, 54.85, 88.75). The relationship rule still overrides.

##### -19
- **Doc:** repo_st5/CLAUDE.md
- **Location:** READ FIRST block (new line); Appendix #17
- **Kind / severity:** stale / high
- **Touches:** none
- **Current text:** 17. Accessibility (operator addendum v3.4, 23 Sep):
- **New text:** Add under READ FIRST: "Accessibility: the latest operator text is v3.5, in `operator/OPERATOR_ACCESSIBILITY_v1.md` (the file name is historical). `operator/OPERATOR_ACCESSIBILITY_v3.4.md` is superseded by it. Block I (I2–I9) exists only in v3.5." Appendix #17: '(operator addendum v3.5, 23 Sep):'
- **Evidence:** operator/OPERATOR_ACCESSIBILITY_v1.md line 1: 'Accessibility addendum — UI, UX and backend · v3.5 · 23 Sept 2026'; _v3.4.md line 1: '· v3.4 · 22 Sept 2026'; SESSION_STATE line 100: 'Accessibility addendum v3.4 — after submission'; AI_PRESUB line 3 cites '`OPERATOR_ACCESSIBILITY_v1.md` v3.5'.
- **Verifier's check:** Appendix #17 quote verified (CLAUDE.md:195). OPERATOR_ACCESSIBILITY_v1.md line 1 reads 'v3.5 · 23 Sept 2026'; _v3.4.md line 1 reads 'v3.4 · 22 Sept 2026'. SESSION_STATE.md:100 still says 'Accessibility addendum v3.4 — after submission'. AI_PRESUB line 3 cites v3.5. v3.4 has no Block I items (grep I1–I9 = 0). Nit: Block I in v3.5 runs I1–I9 (I1 is the measurement block), so 'Block I (I1–I9)' is more exact than 'I2–I9'.
- **Correction to carry:** Say 'Block I (I1-I9)'; I1 is the measurement block, so 'I2-I9' is not exact.

##### -20
- **Doc:** repo_st5/operator/OPERATOR_ACCESSIBILITY_v1.md and _v3.4.md
- **Location:** Block B3 (flag only; operator words)
- **Kind / severity:** contradiction / medium
- **Touches:** operator_words
- **Current text:** No sign-language content. No braille work beyond what a screen reader provides. No sign-language content. No braille work beyond what a screen reader provides.
- **New text:** PROPOSAL for the operator: 'Sign language: SASL video for key flows, made with a Deaf-led partner, never auto-generated (Experience Excellence M8, 17 Oct). No braille work beyond what a screen reader provides.' Also remove the duplicated sentence.
- **Evidence:** Canonical 'Also in force': 'the Deaf-led SASL partner'. claude/MCSA_Experience_Excellence_v1.md §9: '**M8:** **SASL video** for key flows, made with a **Deaf-led partner**; never auto-generated signing.' The 17 Oct decision post-dates the 22-23 Sep addendum.
- **Verifier's check:** The duplicated sentence is verified in both files (OPERATOR_ACCESSIBILITY_v1.md:93 and _v3.4.md:84). Canonical 'Also in force' lists 'the Deaf-led SASL partner'. Experience Excellence §9 'Operator decisions, 17 Oct' has 'M8: SASL video for key flows, made with a Deaf-led partner; never auto-generated signing.' Correctly flagged as a proposal on operator words.

##### -21
- **Doc:** repo_st5/operator/OPERATOR_ACCESSIBILITY_v1.md (v3.5)
- **Location:** Block F2 (flag only; operator words)
- **Kind / severity:** stale / medium
- **Touches:** operator_words
- **Current text:** **No provider — commercial or open-source — has isiXhosa or Setswana text-to-speech.**
- **New text:** PROPOSAL for the operator: 'Fixed messages are recorded by native speakers (29 Oct). Open data exists: Google/NWU TTS data for Afrikaans, Sesotho, Setswana and isiXhosa (OpenSLR 32, CC BY-SA 4.0), and Simba-TTS models (CC BY 4.0, training-data licence unchecked). No commercially clear isiZulu voice was found.'
- **Evidence:** https://openslr.org/32 (fetched): 'Afrikaans, Sesotho, Setswana and isiXhosa'; 'Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)'. Canonical 29 Oct: 'fixed messages are recorded by native speakers'. Build Toolkit addendum: 'UBC-NLP Simba-TTS | Afrikaans, Sesotho, isiXhosa, Setswana | CC BY 4.0'.
- **Verifier's check:** The F2 quote is verified (OPERATOR_ACCESSIBILITY_v1.md:124). I fetched https://openslr.org/32/ myself: 'Multi-speaker TTS data for four South African languages, Afrikaans, Sesotho, Setswana and isiXhosa' and 'Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)'. Canonical 29 Oct records native-speaker recordings and 'No free isiZulu voice can be used commercially with a clear source'. Build Toolkit row: 'UBC-NLP Simba-TTS | Afrikaans, Sesotho, isiXhosa, Setswana | CC BY 4.0 (its training set is gated, so not checked)'. Correctly a proposal on operator words.

##### -22
- **Doc:** repo_st5/SESSION_STATE.md
- **Location:** Waiting on the operator (new item)
- **Kind / severity:** stale / medium
- **Touches:** none
- **Current text:** (no status line for OPERATOR_ACCESSIBILITY_AI_PRESUB_v1 / OPERATOR_VOICE_OPTION_A_v1)
- **New text:** Voice layer (AI_PRESUB V0–V8; VOICE_OPTION_A): the cut-off of 25 Sep 14:00 passed. Nothing was built (src/ has no SpeechRecognition or speechSynthesis), so all units are 'specified, not built'. The governing decision now is canonical 19 Oct: voice input is allowed everywhere, transcribes and decides nothing, and the lawyer checks offshore audio after the competition. Production still refuses cloud recognition (AI_PRESUB recogniser rule).
- **Evidence:** A grep of src/ for 'SpeechRecognition|speechSynthesis' returns no match. VOICE_OPTION_A: 'Not green on CI by then means: the voice code is not merged … "specified, not built"'. Canonical 19 Oct: 'Voice input: allowed everywhere (operator, written, 19 Oct).'
- **Verifier's check:** No SpeechRecognition, speechSynthesis or processLocally anywhere in src/, tools/, scripts/ or tests/. VOICE_OPTION_A: 'Cut-off: 14:00 SAST today, 25 Sept. Not green on CI by then means ... "specified, not built"'. Canonical line 70 'Voice input: allowed everywhere (operator, written, 19 Oct)' and line 71 'The lawyer checks after the competition' are verified. AI_PRESUB: 'Production refuses to start with cloud recognition enabled'. Wording nit: since nothing is built, say 'the rule still requires production to refuse cloud recognition' rather than implying built behaviour.
- **Correction to carry:** Nothing is built, so say 'the rule still requires production to refuse cloud recognition', not wording that implies built behaviour.

##### -24
- **Doc:** repo_st5/operator/OPERATOR_LANGUAGES_v1.md; AI_PRESUB rule 4; VOICE_OPTION_A hard limits
- **Location:** G3 path and size (flag only; operator words)
- **Kind / severity:** stale / low
- **Touches:** operator_words
- **Current text:** Regenerate `static/help/index.html` from extracted copy only. Card stays under the 50 KB budget (currently 4,911 B)
- **New text:** PROPOSAL for the operator: the card is served by a route plus static/help-card.html and is 5,732 B today. Tests assert the 50 KB budget and zero scripts, never an exact byte count (AI_PRESUB and VOICE_OPTION_A say '5,617 B').
- **Evidence:** wc -c static/help-card.html = 5732. tools/gen-crisis-card.mjs:7: 'server will not serve static directory indexes, hence a route rather than static/help/'.
- **Verifier's check:** The G3 quote is verified (OPERATOR_LANGUAGES_v1.md:23). static/help-card.html and src/lib/generated/crisis-card.html are identical, 5,732 B each. src/routes/help/+server.ts serves the generated card. The gen-crisis-card.mjs:7 quote is verified. '5,617 B' appears in AI_PRESUB:19 and VOICE_OPTION_A:25 (also in accessibility v3.4/v3.5). BUILD_LEDGER L20 already records the stale 4,911 B. Correctly a proposal on operator words.

##### -27
- **Doc:** repo_st5/config/copy-overrides.v0.json (+ converter seam)
- **Location:** A5 composer photo button (Phone.svelte:294)
- **Kind / severity:** contradiction / high
- **Touches:** none
- **Current text:** Add a photo (optional)
- **New text:** Add an override with value "" (removes the element); if the button has no seam, add one in tools/convert-mockup.mjs. This enforces the LOCKED media rule.
- **Evidence:** CLAUDE.md §2 LOCKED: 'Media = first-party stickers + curated emoji + named reactions (Respect, Solidarity) only; no photos/video/GIF libraries.' Phone.svelte:294 renders the button with 'height:46px' (also under the §9 48 dp floor).
- **Verifier's check:** 'Add a photo (optional)' is verified at Phone.svelte:294 (and extracted A5); the button has height:46px. CLAUDE.md §2 LOCKED: 'Media = first-party stickers + curated emoji + named reactions (Respect, Solidarity) only; no photos/video/GIF libraries'. Canonical line 150 repeats 'no photos/video/GIFs', and no later decision allowing photos was found. copy-overrides.v0.json note: 'An empty string removes the element.' The photo text has no seam today (not in copy-defaults.json or convert-mockup.mjs), so the converter seam step is needed, as proposed.

##### -28
- **Doc:** repo_st5/config/copy-overrides.v0.json + new scripts/audit/glossary.mjs
- **Location:** live copy A4, A11, A12, A14, A19, A22; overrides joinRoomLabel, dmLockedNotice, dmNotMetNotice
- **Kind / severity:** contradiction / medium
- **Touches:** decided (listed in the plan, section 9, as 'Claude changed this decision')
- **Current text:** Words open here ›
- **New text:** Copy-override batch: 'replies' for 'words' (A4 'Replies open here ›', A12 'Replies'); 'Fireside(s)' for 'room(s)' (e.g. 'Find your Fireside', 'Join this Fireside', 'post in a Fireside first'); drop A19 'The colour ring is how he's doing today.'; 'Free to you' for 'funded by MCSA'. Then a new audit, scripts/audit/glossary.mjs, that fails on banned forms in generated copy and overrides (canonical names: Firesides, replies, crew huddle, grootman), alongside the existing banned clinical words. Build the audit first (structural), then string-only units.
- **Evidence:** Canonical: 'rooms are **Firesides**'; '**One word:** "replies" everywhere (not "words" or "comments")'; 'mood ring hidden unless he shares'; 'free sessions say "Free to you"'. Phone.svelte: 'Words open' ×2, 'Find your room' ×1, 'colour ring is how he' ×1, 'funded by MCSA' ×2. No glossary audit in scripts/audit/.
- **Verifier's check:** Canonical verified: 'rooms are Firesides' (line 19), 'One word: "replies" everywhere' (448), 'mood ring hidden unless he shares' (34), 'free sessions say "Free to you"' (394), crew huddle (20). Phone.svelte counts: 'Words open' ×2 (lines 204, 295), 'Find your room' ×1, 'colour ring is how he' ×1 (line 536), 'funded by MCSA' ×2 (497, 953). No glossary audit exists. Notes: (a) building the audit first will turn CI red until the string units land (48 room/rooms hits in Phone.svelte), so ship it with a ratchet or allowlist; (b) dropping the A19 ring line is a judgment, since the ring may still show when he chooses to share.
- **Correction to carry:** Building the audit first turns CI red until the string units land (48 room/rooms hits in Phone.svelte), so ship it with a ratchet or allowlist. Dropping the A19 ring line is a judgement call: the ring may still show when he chooses to share.

##### -29
- **Doc:** repo_st5/config/copy-overrides.v0.json
- **Location:** A2 consent note (Phone.svelte:77) and S1 Language row (Phone.svelte:828)
- **Kind / severity:** fix_error / medium
- **Touches:** none
- **Current text:** Help page always shows all three
- **New text:** A2: 'Full notice in all five languages, as each one is reviewed, at mcsa.org.za/privacy.' S1: 'The help page shows every language we have.'
- **Evidence:** Canonical: 'Languages: five UI languages'; 25 Oct Q53: 'The copy is corrected to "five".' Extracted A2: 'Full notice, all three languages'; S1: 'Help page always shows all three'.
- **Verifier's check:** Phone.svelte:77 reads '... Full notice, all three languages, at mcsa.org.za/privacy.' and :828 reads 'Help page always shows all three'. Canonical line 24 'five UI languages, and incomplete translations are marked honestly' and line 485 'The copy is corrected to "five"' are verified. The replacement keeps the existing URL and hedges with 'as each one is reviewed'. Note: A2 is the POPIA notice, so the lawyer should see the change.
- **Correction to carry:** A2 is the POPIA notice, so the lawyer should see this change.

##### -30
- **Doc:** repo_st5/tools/gen-i18n.mjs
- **Location:** incomplete computation
- **Kind / severity:** contradiction / medium
- **Touches:** none
- **Current text:** const incomplete = cfg.locales.map((l) => l.id).filter((id) => KEYS.some((k) => !strings[id][k]));
- **New text:** Mark a locale incomplete if any switchable key, any a11y key or any literal string lacks a supplied translation, and show its coverage in the switcher (e.g. 'isiZulu · 5 of 286').
- **Evidence:** docs/i18n/G1-inventory.md: '**222** distinct strings across the mock-up's 40 screens, plus **59** distinct strings in the 8 native pages' are English-only. src/lib/generated/i18n.ts: 'INCOMPLETE: string[] = ["Setswana","Afrikaans"]', so isiZulu and isiXhosa show as complete. Canonical: 'incomplete translations are marked honestly'.
- **Verifier's check:** gen-i18n.mjs:47 quote verified: completeness checks only the 5 KEYS. i18n.ts:184 'INCOMPLETE: string[] = ["Setswana","Afrikaans"]', though isiZulu and isiXhosa have 5/5 switchable and 0/5 a11y keys (i18n.data.json). G1-inventory '**222** distinct strings ... plus **59**' verified. Canonical 'incomplete translations are marked honestly' verified. Nit: the example '5 of 286' is unverified arithmetic (222+59 = 281 literals; with 5 switchable and 5 a11y keys the denominator depends on overlap).
- **Correction to carry:** The example '5 of 286' is unverified arithmetic (222 + 59 = 281 literals; the total depends on overlap with the 5 switchable and 5 a11y keys). Compute the number from the data; do not copy the example.

##### -31
- **Doc:** repo_st5/config/i18n/supplied/README.md
- **Location:** id rule bullet
- **Kind / severity:** fix_error / low
- **Touches:** none
- **Current text:** `id` is one of the design's five switchable strings: `headline`, `tag`, `enter`, `need`, `help`.
- **New text:** `id` is one of the five switchable strings (`headline`, `tag`, `enter`, `need`, `help`) or one of the accessible-name keys in `config/i18n/a11y.v0.json` (`a11y_back`, `a11y_search`, `a11y_notifications`, `a11y_send`, `a11y_help_first`).
- **Evidence:** tools/gen-i18n.mjs: 'if (!KEYS.includes(s.id) && !A11Y_KEYS.includes(s.id)) fail(…)'; a11y.v0.json note: 'Other languages come ONLY from config/i18n/supplied/<language>.json'.
- **Verifier's check:** The README bullet quote is verified. gen-i18n.mjs:32 accepts both KEYS and A11Y_KEYS. a11y.v0.json lists exactly a11y_back, a11y_search, a11y_notifications, a11y_send and a11y_help_first, and its note says 'Other languages come ONLY from config/i18n/supplied/<language>.json'.

##### -35
- **Doc:** repo_st5/operator/OPERATOR_ACCESSIBILITY_AI_PRESUB_v1.md V1 and v3.5 F3
- **Location:** sticker alt text method (proposal; operator words)
- **Kind / severity:** optimise / medium
- **Touches:** operator_words
- **Current text:** Claude Code drafts alt text for each sticker, describing what is shown and any text in it.
- **New text:** PROPOSAL for the operator: the 226 stickers are text-only images of 190 sourced rows, so generate alt text deterministically: the exact phrase (with its lang attribute), then ' — ', then the research's sourced English gloss. No model drafting and no translation; a human spot-checks it. Keep the model-drafting precision experiment for non-text art later.
- **Evidence:** Sticker research: '226 original 512×512 PNG text stickers made from these 190 rows, one per slash-form'; every row carries a sourced gloss. Canonical 25 Oct: 'text-only stickers (the phrase alone)'. Trade-off: it defers the 'second corpus' precision experiment.
- **Verifier's check:** The AI_PRESUB V1 quote is verified (line 34), including 'English only: other-language alt text would be machine translation'. Sticker research line 7: '226 original 512×512 PNG text stickers made from these 190 rows'. All 190 rows have the form phrase — language — gloss (grep 190/190). v3.5 line 209 confirms 'the 226 stickers are images of text'. Correctly a proposal on operator words. Caveat for the operator: several glosses are flagged as contested (e.g. 'Ke lapile' tired vs hungry), so the spot-check should cover the flagged rows.
- **Correction to carry:** Several glosses are contested in the research (for example 'Ke lapile', tired vs hungry), so the human spot-check must cover the flagged rows.

##### -37
- **Doc:** new project doc claude/SUPERSEDED_NOTICE_MCSA_Semi_final_screens.md
- **Location:** new
- **Kind / severity:** safety / medium
- **Touches:** none
- **Current text:** (PDF page 5, A8 Help: 'SADAG Mental Health Line … Talk. 24 hours. Free.'; language chips EN XH ZU)
- **New text:** History only (9 Sep 2026). Never a source for help copy or numbers. Its A8 shows the old 'SADAG Mental Health Line' label and 'Talk. 24 hours. Free.' for the line now labelled 'Cipla Mental Health Helpline (via SADAG)', only EN/XH/ZU chips (five languages are decided), mood colours outside white + brown (open item), the avatar builder (superseded) and 'rooms' (now Firesides). Current sources: docs/extracted with its overrides, and canonical decisions.
- **Evidence:** PDF page 5 viewed at 200 dpi. crisis-lines.override.json reason: 'The mock-up labels this number 'SADAG Mental Health Line'. SADAG's own page lists [number] as the Cipla Mental Health Helpline.' Canonical: 'five UI languages'.
- **Verifier's check:** I viewed all 12 PDF pages [inspection-only]. Page 5 A8 shows 'SADAG Mental Health Line' with 'Talk. 24 hours. Free.' and EN/XH/ZU chips. Page 1 shows mood colours including slate blue and greens. Page 2 shows the A3 avatar builder. Page 4 shows 'Room discovery'/'Find your room'. PDF metadata CreationDate is 2026-09-09. The crisis-lines.override 'Cipla Mental Health Helpline' relabel and canonical 'five UI languages' are verified. Suggested addition: page 3 also shows the false 'Your crisis numbers were re-checked. All current.' notification, and page 5 has 'Numbers checked 4 September 2026'.
- **Correction to carry:** Verifier's addition [inspection-only]: page 3 also shows the false 'Your crisis numbers were re-checked. All current.' notification, and page 5 shows 'Numbers checked 4 September 2026'. Name both in the notice.

##### -38
- **Doc:** repo_st5/CLAUDE.md §2 Visual / Appendix #3 (flag only)
- **Location:** mood colours
- **Kind / severity:** contradiction / medium
- **Touches:** LOCKED (flag only; never changed)
- **Current text:** White + brown only (avatar system excepted)
- **New text:** FLAG for the operator: are the five mood colours (#5A6478 slate blue, #7E8B5A and #4E7A63 greens) inside the avatar-system exception? Record the answer. Either way, mood is never carried by colour alone, and 'okay' #C4A484 (2.34:1 on white) fails WCAG 1.4.11's 3:1 for meaningful graphics, so a ring must carry a label or face.
- **Evidence:** src/lib/generated/tokens.css: '--mood-heavy: #5A6478; … --mood-good: #7E8B5A; --mood-strong: #4E7A63;'. CLAUDE.md Appendix #3: 'Mood ring: visibility-to-others + colour-only meaning unresolved [OPEN-OPERATOR]'. Recomputed: okay 2.34, good 3.67, strong 4.90 vs white. logic.js:98 also uses mood colours as landing rings (RING array).
- **Verifier's check:** tokens.css mood values are verified. Appendix #3 'Mood ring: visibility-to-others + colour-only meaning unresolved [OPEN-OPERATOR]' is verified. Recomputed vs white: okay #C4A484 2.34, good #7E8B5A 3.67, strong #4E7A63 4.90 (heavy 5.95). logic.js RING array uses M.good/okay/strong/low/heavy for the landing. Correctly labelled LOCKED, flag only.

##### -39
- **Doc:** repo_st5/tools/extract-directory.mjs
- **Location:** line 28, PROVINCES
- **Kind / severity:** fix_error / low
- **Touches:** none
- **Current text:** const PROVINCES = ['Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape'];
- **New text:** Match KwaZulu-Natal with /KwaZulu[- ]?Natal/i (the hyphen optional) and normalise the output to 'KwaZulu-Natal'; add a unit test with 'KwaZulu Natal'.
- **Evidence:** docs/extracted/directory/verify.csv, ndoh province row: raw text '…Gauteng KwaZulu Natal Limpopo Mpumalanga…' but extracted value 'Eastern Cape; Free State; Gauteng; Limpopo; Mpumalanga; North West; Northern Cape; Western Cape' (KZN missing). Human verification gates publishing, so the impact is low.
- **Verifier's check:** Line 28 PROVINCES quote verified. docs/extracted/directory/verify.csv row 13 (ndoh): the raw text contains 'Gauteng KwaZulu Natal Limpopo' (no hyphen), but the extracted list is 'Eastern Cape; Free State; Gauteng; Limpopo; Mpumalanga; North West; Northern Cape; Western Cape', so KZN is missing. The fix and test are well scoped, and publishing is gated by human verification, so the impact is low.

##### -40
- **Doc:** claude/MCSA_UX_Advice_Audit_TimGabe_v1.md
- **Location:** superseded-in-part banner (top)
- **Kind / severity:** stale / medium
- **Touches:** none
- **Current text:** > **Superseded in part, 29 Oct (operator):** Man Power is never spent; it only counts toward Fireside challenges.
- **New text:** Append to the banner: 'Also superseded: "Streaks are back" (24 Oct; since 25 Oct only "days you showed up" remains); T15 crew-vs-crew (25 Oct: shared crew goals; Fireside challenges are the only competition); the brother's fund by Man Power donation (29 Oct: sponsor-funded); the proposed lesson-autoplay guard rail (25 Oct: Wi-Fi only, not in battery saver); staff points are named Flexes (25 Oct); grootman awards (29 Oct: "most likely to", no winners). The summary and the 22-item table cover V1–V8 only; T23–T31 are in the V9/V10 sections.'
- **Evidence:** Canonical 24 Oct later: '*[Superseded 25 Oct: only "days you showed up" remains.]*'; 24 Oct: '*[Superseded 29 Oct: the brother's fund is kept but sponsor-funded; nobody donates Man Power.]*'; 25 Oct: 'Autoplay: next-lesson autoplay only on Wi-Fi and not in battery saver'; 'Staff points are called "Flexes"'; competition line '*[Superseded 25 Oct: crew challenges became shared crew goals…]*'. Recount: 104 rows; 34 Adopt / 34 Adapt / 29 Let's talk / 5 Not used / 2 Already decided (matches).
- **Verifier's check:** The banner quote is verified (audit line 3). The un-flagged items are still in the doc: 'Streaks are back' (line 510), 'T15 · Competition: crew vs crew' (362), the Man Power brother's fund (368), the lesson-autoplay guard rail (396), staff points and leaderboard (530). Each supersession is verified in canonical: 25 Oct streaks (538), crew challenges → shared goals (539), 29 Oct sponsor-funded fund (852), 25 Oct autoplay Wi-Fi only (429), Flexes (415, 540), 29 Oct 'most likely to' awards (831). T23–T31 sit only in the V9 (from line 555) and V10 (from 627) sections, after the 22-item table (319). Nit: Flexes also became team boards only and opt-in (25 Oct), which the banner could add.
- **Correction to carry:** Optional addition: Flexes also became team boards only and opt-in (25 Oct).

#### 3. Unconfirmed

Uncertain changes: none.

##### 3a. Unverified review notes (stated, not guessed)

- Spacing doc claim 'Chrome 133+, Safari 18.2+ and Firefox 154+, Baseline since Aug 2026': the web.dev URL was blocked by the fetch tool (provenance). Firefox 154 and the Baseline date are unverified.
- Visual System: 'Roboto is already resident on every Android'. The code uses system-ui, which may resolve to a vendor font (e.g. Samsung); not checked.
- TTS doc pricing (Azure $15/1M, ElevenLabs ranges) and Polly af-south-1 status: not re-checked.
- Simba-TTS licence (CC BY 4.0) and its gated training data: taken from the Build Toolkit, not checked by me.
- WebP q80 visual quality on a budget LCD: inspection-only, not tested on a device. The size savings are measured.
- Whether avatars a8 (green mask + lightning), a5 (green/gold jersey) or a7 (hat emblem) resemble protected marks: visual judgement only; legal clearance is a lawyer question.
- Semi-final screens PDF pages 2-4 and 6-12: small print illegible at the resolution read; only titles and captions checked.
- docs/design-canvas files not opened: MCSA App.dc.html, support.js, deck-stage.js, ios-frame.jsx, map.html, uploads/ChatGPT Image…png, uploads/pasted-*.png, .thumbnail; the 190 part PNGs were measured, not all viewed.
- 29 of the 40 extracted screens were read as stripped text cut at 900 characters; seed-data.json and records.json read partly.
- Canonical decisions read by relevant sections plus a keyword grep, not every line.
- Spacing System baseline '28 distinct values across 686 rules' (cloud copy): my repo_st5 recount differs (40 values, 858 rules) because the source differs; I did not reproduce the cloud-copy figure.

##### 3b. Findings that appear only inside refutation notes

The verifier re-read these at source while refuting a change, but each lacks its own verified change, so the plan does not use them. Several are safety or LOCKED matters, so they are kept visible here and need a fresh, verified change.

- CLAUDE.md §2 'Visual [LOCKED]' (line 72) still says the token authority is interim 'until MCSA_Visual_System_v1.md arrives', and Appendix #14 still lists the design docs as missing. Any fix is a LOCKED-text change for the operator (from -01).
- The built A6 sticker placeholders use 'repeating-linear-gradient' hatching, against the LOCKED 'no gradients' rule; Phone.svelte has 2 gradient uses (from -12).
- src/lib/mockup/logic.js:330 still shows the false notification 'Your crisis numbers were re-checked. All current.'; nothing overrides it, so an override is needed with neutral wording (from -26). Safety.
- Crisis card and A8 label 'Numbers checked 4 September 2026': the record shows only the operator's 18 Sep web check of the GBV row at a Department of Justice page; Police and Ambulance have no primary-source check on file. Neutral wording such as 'Not yet confirmed by phone' is the verifier's suggestion (from -14 and -25). Safety.
- The kasi copy voice (majita, mfethu, grootman) is named in CLAUDE.md §2 Visual [LOCKED]. A native and cultural review flag is worthwhile, but changing the words is a §12.5 stop (from -34).
- token-diff.mjs does not scan src/lib/mockup; a fix needs an 'avatar-system exception' set for the skin-tone hexes and must add .js to the scan (from -03).
- static/avatars/parts holds 189 PNG parts plus meta.json, not 190; the demo still ships the a8 avatar (green mask and lightning, the K5 IP-risk face) for seed member Mzwakhe (from -32).

#### 4. Refuted (not used)

- -01 (repo_st5/CLAUDE.md): Token-authority rewrite of CLAUDE.md §1 left the LOCKED §2 line-72 text and Appendix #14 contradicting it, dropped the re-dial safety caveat, and stated a proposed merge as fact.
- -03 (repo_st5/scripts/audit/token-diff.mjs): Seeding the hex allow-list with #F6F1EA alone would fail the build at once (avatar skin-tone hexes in logic.js), and the scan skips .js files.
- -06 (MCSA_Visual_System_v1.md): New text-token rule would contradict the same table, which still defines ink-2 and body as text tokens; no Use-cell wording was supplied.
- -07 (MCSA_Visual_System_v1.md): Added '(and /help)' to a white-only description, but /help as built has a paper background.
- -09 (MCSA_Visual_System_v1.md): Avatar WebP budget misattributed its source, misdescribed bundle-budget, invented a 70 KB budget, needed an unapproved tool, and optimises avatars due for replacement.
- -10 (MCSA_Visual_System_v1.md): Cited a 26 Oct line about the check-in picture as the source for 'no red' on the crisis button; only the LOCKED visual rule supports it.
- -12 (claude/MCSA_Screen_Design_System_v2.md): Evidence claim of no gradients in extracted screens is false (A6 hatching), which hides a real LOCKED-compliance finding.
- -14 (claude/MCSA_Screen_Design_System_v2.md): Wrote emergency numbers in digits and said no later check is recorded, though the operator checked the GBV row on 18 Sep.
- -16 (claude/MCSA_Screen_Design_System_v2.md): Declared A13 'settled' without an operator ruling, and reused an A13 id that screen-index gives to the Majita map.
- -18 (claude/MCSA_Spacing_System_v1.md): Stated the Android font-size-as-zoom behaviour as settled, dropping I1's 'not verified' limit, and used a wrong count.
- -23 (repo_st5/scripts/audit (new) + crisis card): Viewport, gesture and colour-scheme audits dropped I9's third condition (a guard against timers that hide messages).
- -25 (repo_st5 crisis card (tools/gen-crisis-card.mjs copy) and A8 note): New crisis-card label named a SADAG check on 4 Sep that the record does not support.
- -26 (repo_st5/src/lib/mockup-runtime/wire.js (override of generated logic.js:330)): Override wording repeated -25's unsupported SADAG claim.
- -32 (claude/SUPERSEDED_NOTICE_MCSA_Avatar_Builder_Spec_v1.md): Notice text said 190 avatar parts; there are 189.
- -33 (claude/MCSA_Sticker_Research_v1.md): Said the under-18 point 'applies only to youth help' without a source, and left the gloss question unmarked.
- -34 (native-review list (canonical H17 copy audit) / claude/MCSA_Sticker_Research_v1.md): The core words are LOCKED, so 'stands until a reviewer objects' is wrong; the 32-hits count was also misread.
- -36 (claude/MCSA_TTS_Provider_Research_v1.md): Banner said 'still holds' for commercial TTS lists that it admits were not re-checked.

#### 5. Files not fully read

- project:MCSA Semi-fiinal screens.pdf: No text layer. All 12 pages viewed as images at 60 dpi; pages 1 and 5 also at 150-200 dpi. Small print on the other pages was not legible.
- repo_st5/docs/extracted/seed-data.json: first 1,200 characters of each key
- repo_st5/docs/extracted/directory/*: all files read except records.json (first 1,500 characters); numbers masked
- repo_st5/docs/extracted/screens/*.html (40): stripped text: 11 read in full, 29 cut at 900 characters each; hex, gradient and shadow grep run across all 40
- repo_st5/docs/design-canvas/ (212 files): Listed and sampled: index.html read, meta.json partly, avatar contact sheet viewed. MCSA App.dc.html, support.js, deck-stage.js, ios-frame.jsx and map.html not opened.
- corpus/project/claude__MCSA_CANONICAL_DECISIONS.md: Read by relevant section (lines 1-45, 66-110, 134-152, 181-346, 398-500, 566-592, 669-700) plus a keyword grep of all 890 lines.
- repo_st5 code consulted: tools/palette.mjs, tools/gen-tokens.mjs, scripts/audit/token-diff.mjs (lines 1-62), tools/gen-i18n.mjs (lines 16-50), static/help-card.html (digits masked), src/lib/generated/tokens.css, config/copy-overrides.v0.json, src/service-worker.ts (grep), SESSION_STATE.md (grep): consulted for evidence only

### W1.6 E tools and repos: register and verified changes (wave 1)

Source: /home/claude/rev/w1in/E_tools_and_repos.json and the group report /home/claude/rev/clusters/E_tools_and_repos.md. Change ids are shortened: 'E-03' means E_tools_and_repos-03 (the report uses the same numbers). No phone numbers appear here.

Limits first: the reviewer read files only. No tool was installed, built or run, so run times, CI minutes and false-positive rates are not measured. Repo facts come from a snapshot (`build/st5` at b467b27). Only one web page was re-fetched (PostgreSQL 16 docs on advisory locks); the PostgreSQL versioning page and the OpenTelemetry Collector page could not be fetched. Three sources were read by section, not end to end (section 5). Confidence: high on repo facts and tool-source facts (each quoted with a path and re-checked by the verifier); medium on the optimisation calls, which are judgement with trade-offs stated.

Counts: 9 resources; 17 verified changes; 1 uncertain change plus 9 unverified review notes and 3 unverified clauses inside verified changes (13 unconfirmed items in all); 19 refuted changes; 3 sources not fully read. Separately, 4 claims in /home/claude/rev/MCSA_Toolchain_Harmonised_v1.md that sources contradict (E-DOC-01 to 04) were checked in that file: 3 corrected in place, 1 (E-DOC-04) already correct (section 6).

#### 1. Register

| Resource | Verdict | Reason | Adopted into the plan (not yet applied to the doc) |
|---|---|---|---|
| claude/MCSA_Build_Toolkit_v1.md | revise | Rows ignore what the repo already has (Playwright, fault specs, gameday, monitor, size budget); safety settings missing (gitleaks --redact, Semgrep metrics, osv offline); order contradicts 'crisis path first'. Merge MCSA_Toolchain_Harmonised_v1.md in as v2. Refuted (not used): E-01, 02, 05, 06, 07, 12, 14. Unconfirmed: E-10. The proposed merge with the harmonised toolchain doc waits until that doc is accepted (E-14 was refuted because the doc is not in the project and held contradicted claims). | E-03, E-04, E-08, E-09, E-11, E-13 |
| claude/MCSA_Harness_v2_Proposal.md | revise | V6 conflicts with CLAUDE.md §6 tiers; add operator 29 Oct basis for V3. Stays a proposal; harness text untouched. Refuted (not used): E-15, E-16. Verdict is revise, but both its changes were refuted, so no verified text exists yet. | none |
| claude/MCSA_Repo_Scan_Batch2_v1.md | revise | Cost row says 'Nothing found' though ToB second-opinion uses outside AI; stale background-jobs note; hosting wording. Refuted (not used): E-17, E-18. | E-19 |
| claude/MCSA_Repo_Security_Scan_v1.md | revise | Rule-of-three label wrong for its numbers; Laya 'Yes…roadmap' vs Moderator AI none for now. Refuted (not used): E-20, E-21. Verdict is revise, but both its changes were refuted, so no verified text exists yet. | none |
| claude/MCSA_SOTA_Benchmark_Register_v1.md | revise | ASVS date now known; 'No passkeys' stale since L74; SBOM/Scorecard/SLSA built; Postgres row wording. | E-22, E-23, E-24, E-25 |
| claude/MCSA_Competing_Technologies_v1.md | keep | Dated vendor-claims record with limits stated; no contradiction with canonical found. | none |
| claude/MCSA_Intelligence_Platform_Strategy_v1.md | revise | State canonical cell-size 10; stale 21-of-29 table count; add status line (vision, §9 open). Refuted (not used): E-28 (the status line). | E-26, E-27 |
| claude/MCSA_Platform_Playbook_Brainstorm_v1.md | revise | 'USSD for discovery only' superseded by 28 Oct USSD layer; point Care Circle to Permission Layer Spec. Refuted (not used): E-30, E-31. Verdict is revise, but both its changes were refuted, so no verified text exists yet. | none |
| claude/MCSA_Resource_Catalogue_v1.md (30 Oct) | revise | No group in wave 1 or wave 2 gave it a verdict; added 31 Oct after the final check. Read here only for its chaos-maker and Toxiproxy rows (local copy `/home/claude/rev/MCSA_Resource_Catalogue_v1.md`, not re-read from the project): both say "Adopted", which clashes with E-08 ("install neither now"; Master Plan §9, Toolchain §8b and §12). If the operator accepts E-08, both rows become "Not now (E-08)"; if he undoes E-08, they stay. Not compared with the Toolchain: its other "Adopted" rows (for example playwright-mcp, which the Toolchain treats as a fallback only, and osv-scanner, whose decide item is not offered yet). The rest of the catalogue was not reviewed. | none (no verified change; the two-row edit above is conditional on E-08) |
| repo package.json / scripts / tools | revise | ci-cancel-stuck targets stale branch; unused Stryker vitest-runner; no type-check script; mutation-check unrun; CI image tags unpinned; no DB-stall gameday scenario. Refuted (not used): E-32 (ci-cancel-stuck), E-35 (check script), E-37 (CLAUDE.md §11 ECC line). The type-check gap is real but has no verified fix yet. | E-29, E-33, E-34, E-36 |

Not a register row but edited in this step: /home/claude/rev/MCSA_Toolchain_Harmonised_v1.md (a Claude proposal, not in the project). See section 6.

#### 2. Verified changes in full

Each change keeps the reviewer's proposed text word for word. Where the verifier added a caveat, it follows as 'Correction to carry', so the text and the caveat travel together.

##### E-03 (E_tools_and_repos-03)

- **Doc:** claude/MCSA_Build_Toolkit_v1.md
- **Location:** Stage table, Code guardrails row (gitleaks)
- **Kind / severity:** safety / high
- **Touches:** none
- **Current text:**

  > **gitleaks** (MIT)

- **New text:**

  > **gitleaks** (MIT), as a SHA-256-checked release binary in CI, run as `gitleaks git --redact` (history) plus a scan of `.github/`, `docs/`, `operator/` and `tests/`, which `secret-scan.mjs` does not cover; a `.gitleaks.toml` allowlists the synthetic CI values in `ci.yml`/`mutation.yml`, each with a reason. `--redact` is required because CI publishes every log to the `ci-results` branch.

- **Evidence:** repo ci.yml 'publish results to ci-results branch … git add -A … git push'; gitleaks README:155 '--redact … redact secrets from logs and stdout'; scripts/audit/secret-scan.mjs:16 CODE_DIRS = ['src/', 'scripts/', 'tools/', 'db/', 'config/']; ci.yml env comment 'synthetic values only' incl. CLINICAL_FIELD_KEY, SEED_MFA_SECRET
- **Verifier note:** The quote exists. gitleaks README:155 documents `--redact`, and `gitleaks git` is the documented command (README:38, 197). secret-scan.mjs:16 has CODE_DIRS = ['src/','scripts/','tools/','db/','config/'], so .github/, docs/, operator/ and tests/ are not covered. The ci.yml report job runs `git add -A` then `git push -q -f ... ci-results` on logs, so `--redact` is justified. CLINICAL_FIELD_KEY and SEED_MFA_SECRET appear in ci.yml:27,36 and mutation.yml:24,33. Allowlist syntax is in README:357-388. Licence is MIT. Not verified: whether gitleaks' default rules actually flag those synthetic values.
- **Correction to carry:** Not verified: whether gitleaks' default rules actually flag the synthetic CI values (so whether the allowlist is needed on day one). Check on the first run.

##### E-04 (E_tools_and_repos-04)

- **Doc:** claude/MCSA_Build_Toolkit_v1.md
- **Location:** Stage table, Code guardrails row (Semgrep)
- **Kind / severity:** safety / medium
- **Touches:** decided (a decided item; see the plan file, section 9)
- **Current text:**

  > **Semgrep Community Edition** (LGPL-2.1)

- **New text:**

  > **Semgrep Community Edition** (LGPL-2.1), pinned, with **vendored local rule files and `--metrics=off`** (no registry call); it adds generic per-file rules beside the in-house audits, which stay the MCSA-specific wall; an audit is ported to a Semgrep rule only when the ratchet shows its regex missed something.

- **Evidence:** semgrep README:202-206 'Using remote configuration from the Registry … reports pseudonymous rule metrics to semgrep.dev … use `--metrics=off`'; README:49 'will miss many true positives as it can only analyze code within the boundaries of a single function or file'; scripts/audit/run-all.mjs (20 audits)
- **Verifier note:** The quote exists. semgrep README:49 says CE "will miss many true positives as it can only analyze code within the boundaries of a single function or file". README:202-206 says Registry configs report metrics and "use `--metrics=off`"; it also says local-file configs send metrics "only when the user is logged in". run-all.mjs AUDITS lists 20 audits. Licence is LGPL-2.1. Narrowing an adopted tool is correctly touches=decided. Unverified: the licence of any vendored registry rules (the semgrep-rules repo is not in scratchpad/r2/src).
- **Correction to carry:** Semgrep's README also says local-file configs send metrics "only when the user is logged in", so `--metrics=off` still matters. Not verified: the licence of any registry rules that get vendored (the semgrep-rules repo was not scanned); check each rule file's licence before copying it.

##### E-08 (E_tools_and_repos-08)

- **Doc:** claude/MCSA_Build_Toolkit_v1.md
- **Location:** Stage table, Breaking things on purpose row
- **Kind / severity:** optimise / medium
- **Touches:** decided (a decided item; see the plan file, section 9)
- **Current text:**

  > **chaos-maker** (MIT; has a Playwright package) in the browser; **Toxiproxy** (MIT) between server and database

- **New text:**

  > **Playwright's own fault tools** (`route`, `setOffline`, CDP throttling — already used by the `slow-network`, `slow-response`, `offline-cold-open`, `offline-queue` and `crisis-path` specs) in the browser; **a 'database stalls' scenario added to `tools/gameday.mjs`** with a ~30-line Node `net` proxy (accept, hold, reset) between server and database. chaos-maker and Toxiproxy are not installed now; revisit for a named gap.

- **Evidence:** tests/e2e/{slow-network,slow-response,offline-cold-open,offline-queue,crisis-path}.spec.ts use Playwright network tools; tools/gameday.mjs:24 DEAD = 'postgres://nobody:nobody@127.0.0.1:1/nothing' (refused only); chaos-maker README 'Service Worker chaos … importScripts(\'/chaos-maker-sw.js\')'; @chaos-maker/core 0.9.0 deps zod ^3.24.0 vs app zod 4.6.5; toxiproxy README:90 Node client is third-party; tools/load.mjs:3-5 'zero-dependency … nothing new may be installed without a stop'. Trade-off: fewer fault types.
- **Verifier note:** The quote exists. The fault specs use Playwright's own tools (setOffline at crisis-path.spec.ts:118; setOffline plus route abort at offline-cold-open.spec.ts:45-46; matches found in slow-network, slow-response and offline-queue). gameday.mjs:24 has DEAD = refused-connection URL. The chaos-maker README "Service Worker chaos" section requires `importScripts('/chaos-maker-sw.js')`. @chaos-maker/core 0.9.0 has "zod": "^3.24.0" while the app pins zod 4.6.5. The toxiproxy README lists the Node client as ihsw/toxiproxy-node-client (third-party). load.mjs:3-5 matches. Canonical line 880 records chaos-maker plus Toxiproxy, so touches=decided is correct, with evidence and trade-off given. Caveat for the main session: the chaos-maker README says SW-served fetches "bypass page-side chaos", which applies to Playwright routing too. The existing specs work around this (offline-cold-open comment).
- **Correction to carry:** The chaos-maker README says fetches served by the service worker "bypass page-side chaos". This applies to Playwright routing too; the existing specs already work around it (comment in offline-cold-open).

##### E-09 (E_tools_and_repos-09)

- **Doc:** claude/MCSA_Build_Toolkit_v1.md
- **Location:** Stage table, Run-once background jobs row
- **Kind / severity:** optimise / low
- **Touches:** none
- **Current text:**

  > **Postgres advisory locks** (built in; docs §13.3)

- **New text:**

  > **Postgres transaction-level advisory locks** (`pg_try_advisory_xact_lock`, built in; docs §13.3): each sweep runs inside one transaction and skips if another server holds the lock; never session-level locks through the pool, because 'a lock acquired during a transaction that is later rolled back will still be held'. Same pattern as the audit chain (`0002_audit_chain.sql`).

- **Evidence:** https://www.postgresql.org/docs/16/explicit-locking.html (fetched 30 Oct): transaction-level locks 'are automatically released at the end of the transaction'; session-level 'will still be held following the rollback'; db/migrations/0002_audit_chain.sql:18 pg_advisory_xact_lock; src/hooks.server.ts:34-49 setInterval sweepers
- **Verifier note:** The quote exists. postgresql.org/docs/16/explicit-locking.html (fetched now) says session-level locks behave so that "a lock acquired during a transaction that is later rolled back will still be held following the rollback", while transaction-level locks "are automatically released at the end of the transaction". 0002_audit_chain.sql uses `PERFORM pg_advisory_xact_lock(hashtext('audit.log.chain'))`. hooks.server.ts:34-49 runs setInterval sweepers (sweepTimeouts, drainAuditQueue, purgeDueDeletions) in every process. This refines the decided tool without changing it, so touches=none is acceptable. For the build: purgeDueDeletions spans the operational and clinical connections, so "one transaction" means the lock lives on one connection's transaction.
- **Correction to carry:** For the build: `purgeDueDeletions` spans the operational and the clinical connections, so "one transaction" means the lock lives on one connection's transaction.

##### E-11 (E_tools_and_repos-11)

- **Doc:** claude/MCSA_Build_Toolkit_v1.md
- **Location:** Why not the rest, native testing bullet, size budget sub-bullet
- **Kind / severity:** fix_error / low
- **Touches:** none
- **Current text:**

  > the offline help card is recorded as under 6 KB; a CI size check is worth adding

- **New text:**

  > the offline help card is 5,732 bytes at b467b27 and is **already size-checked**: `gen-crisis-card.mjs` fails over 50 KB or on any `<script>`, `scripts/audit/bundle-budget.mjs` checks the card and the 300 KB gz client-JS budget in CI, and `tools/smoke.mjs` checks `/help` after deploy

- **Evidence:** tools/gen-crisis-card.mjs:159-166; scripts/audit/bundle-budget.mjs:3-5 'crisis card ≤50 KB raw with zero <script>'; tools/smoke.mjs:15-16; wc -c src/lib/generated/crisis-card.html = 5732
- **Verifier note:** The quote exists. `wc -c src/lib/generated/crisis-card.html` gives 5732, and the file is not git-ignored. gen-crisis-card.mjs:159-166 fails over 50*1024 bytes or on `<script`. bundle-budget.mjs:3-5 checks the card at ≤50 KB raw with zero <script>, plus the 150 KB gz initial route and 300 KB gz shell. CI builds before the audits, so it does not skip. smoke.mjs:15-16 checks /help, but it is a check "a person runs against the live URL", which matches "after deploy". The text omits the 150 KB initial-route budget; that is incomplete, not wrong.
- **Correction to carry:** The new text leaves out the 150 KB gz initial-route budget that bundle-budget.mjs also checks. Incomplete, not wrong. `tools/smoke.mjs` is run by a person against the live URL, which is what "after deploy" means here.

##### E-13 (E_tools_and_repos-13)

- **Doc:** claude/MCSA_Build_Toolkit_v1.md
- **Location:** Stage table, Context for Claude row
- **Kind / severity:** safety / low
- **Touches:** none
- **Current text:**

  > **repomix** (MIT), **with `.env` and secrets excluded**

- **New text:**

  > **repomix** (MIT), pinned `npx` on the laptop, keeping `.gitignore` filtering and Secretlint on (never `--no-gitignore` or `--no-security-check`), plus `--ignore ".env*,.certs/**,data/**,docs/consolidation/**,test-results/**,reports/**"`; output to a scratch folder, never committed; never `--remote` for MCSA

- **Evidence:** repomix README:91-92 (respects .gitignore; Secretlint), :655 --no-gitignore, :676 --no-security-check; tools/dev-cert.mjs:8 .certs/ holds a private key (git-ignored)
- **Verifier note:** The quote exists. repomix README:91-92 covers .gitignore and Secretlint. README:654 shows `--ignore` takes comma-separated patterns, :655 documents `--no-gitignore`, :676 documents `--no-security-check`, and :663 documents `--remote`. dev-cert.mjs:8 writes .certs/localhost.key (git-ignored). .certs, data, test-results and reports are already in .gitignore, so the extra ignores are belt and braces. docs/consolidation is not git-ignored, so excluding it adds real value. Licence is MIT.
- **Correction to carry:** `.certs`, `data`, `test-results` and `reports` are already git-ignored, so those extra ignores are belt and braces; `docs/consolidation` is not git-ignored, so excluding it adds real protection.

##### E-19 (E_tools_and_repos-19)

- **Doc:** claude/MCSA_Repo_Scan_Batch2_v1.md
- **Location:** Limits, MCSA's stack bullet
- **Kind / severity:** harmonise / low
- **Touches:** none
- **Current text:**

  > a SvelteKit web app (PWA), Node 22, Postgres, Fly.io config.

- **New text:**

  > a SvelteKit web app (PWA), Node 22, Postgres; a Fly.io config exists but no hosting is chosen (19 Oct: the demo runs from the laptop).

- **Evidence:** repo fly.toml exists; canonical 'No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop' (quoted in B_safety_ai_security-41 and A2-44)
- **Verifier note:** The quote exists (Batch2:13, Limits). repo_st5/fly.toml exists. Canonical line 59, in the 19 Oct base document's Business section, says "No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop". The new text is accurate and adds no new fact.

##### E-22 (E_tools_and_repos-22)

- **Doc:** claude/MCSA_SOTA_Benchmark_Register_v1.md
- **Location:** §7 Cybersecurity, ASVS row
- **Kind / severity:** stale / low
- **Touches:** none
- **Current text:**

  > | **OWASP ASVS 5.0.0** | "Latest stable" (date NOT CONFIRMED) | **Target: Level 2**, as the verification checklist |

- **New text:**

  > | **OWASP ASVS 5.0.0** | Latest stable, dated May 2025 (OWASP/ASVS README) | **Target: Level 2, plus Level 3 on auth and the crisis path** (operator); self-assessed in `docs/standards/asvs-5.0-map.md` (L84) |

- **Evidence:** scratchpad/r2/src/OWASP_ASVS/README.md:40 'The latest stable version is version 5.0.0 (dated May 2025)'; BUILD_LEDGER L84 'the operator's "L3 on auth and the crisis path"'
- **Verifier note:** The quote exists (SOTA:75). OWASP_ASVS/README.md reads "The latest stable version is version 5.0.0 (dated May 2025)". BUILD_LEDGER L84 (line 1385) records "the operator's 'L3 on auth and the crisis path'" and that docs/standards/asvs-5.0-map.md covers 272 rows; the file exists.

##### E-23 (E_tools_and_repos-23)

- **Doc:** claude/MCSA_SOTA_Benchmark_Register_v1.md
- **Location:** §11 'What the build has today', Security sub-list
- **Kind / severity:** stale / medium
- **Touches:** none
- **Current text:**

  > **No passkeys.**

- **New text:**

  > **Passkeys for staff since L74 (1 Oct, `@simplewebauthn` 14.x), beside the 6-digit code.** *(This list was true on 29 Sept; re-check against the ledger before citing.)*

- **Evidence:** BUILD_LEDGER '## L74 · Passkeys for staff, beside the 6-digit code — 1 Oct 2026'; package.json @simplewebauthn/browser 14.0.0, @simplewebauthn/server 14.0.3; src/routes/api/passkeys/{register,signin}
- **Verifier note:** The quote exists (SOTA:159, §11 "What the build has today", Security). BUILD_LEDGER:992 has "## L74 · Passkeys for staff, beside the 6-digit code — 1 Oct 2026". package.json pins @simplewebauthn/browser 14.0.0 and @simplewebauthn/server 14.0.3. src/routes/api/passkeys/ contains register and signin. The SOTA sources were fetched 29 Sept, so the line is stale.

##### E-24 (E_tools_and_repos-24)

- **Doc:** claude/MCSA_SOTA_Benchmark_Register_v1.md
- **Location:** §6 DevOps, SBOM row
- **Kind / severity:** stale / low
- **Touches:** none
- **Current text:**

  > | **SBOM** | CycloneDX 1.7 (Oct 2025) or SPDX 3.0.1 | Generate one on every build |

- **New text:**

  > | **SBOM** | CycloneDX 1.7 (Oct 2025) or SPDX 3.0.1 | Built (L73): `npm sbom` emits CycloneDX 1.5 on every CI run; Scorecard and an unsigned SLSA L1 provenance record are built too (L86) |

- **Evidence:** ci.yml sbom step comment 'CycloneDX 1.5 is what npm emits'; tools/provenance.mjs header 'SLSA Build Level 1'; BUILD_LEDGER L73 and L86 headings
- **Verifier note:** The quote exists (SOTA:68). The ci.yml sbom step runs `npm sbom --sbom-format cyclonedx --omit dev`, with the comment "CycloneDX 1.5 is what npm emits". The provenance.mjs header says "SLSA Build Level 1" and "UNSIGNED". The ledger L73 and L86 headings match, and a Scorecard job exists. Minor: the SBOM covers runtime dependencies only (--omit dev).
- **Correction to carry:** The SBOM covers runtime dependencies only (`--omit dev`).

##### E-25 (E_tools_and_repos-25)

- **Doc:** claude/MCSA_SOTA_Benchmark_Register_v1.md
- **Location:** §9 Data storage, PostgreSQL row
- **Kind / severity:** fix_error / low
- **Touches:** none
- **Current text:**

  > **18 is current** (18.6; released 25 Sept 2025)

- **New text:**

  > **18 is current** (18.0 released 25 Sept 2025; 18.6 was the latest minor on 29 Sept 2026). CI runs the `postgres:16` image by a movable tag; pin it by digest (see E_tools_and_repos-29).

- **Evidence:** The row's own two dates (18.6 cannot have been released on the major's release day); repo ci.yml:48 'image: postgres:16'
- **Verifier note:** The quote exists (SOTA:91), and the row does conflate 18.6 with the 25 Sept 2025 release date. The proposed text separates them. postgres:16 is at ci.yml:48 and :197 (also mutation.yml:49). Caveat: "18.6 was the latest minor on 29 Sept 2026" is carried from the register, not re-verified; https://www.postgresql.org/support/versioning/ could not be fetched (permission not granted).
- **Correction to carry:** "18.6 was the latest minor on 29 Sept 2026" is carried from the register and was not re-verified (the PostgreSQL versioning page could not be fetched). It is in the unconfirmed list; drop or re-check that clause before applying.

##### E-26 (E_tools_and_repos-26)

- **Doc:** claude/MCSA_Intelligence_Platform_Strategy_v1.md
- **Location:** §3 table Layer 3; and §6 item 4
- **Kind / severity:** harmonise / low
- **Touches:** none
- **Current text:**

  > With **minimum cell sizes** and noise added for small groups

- **New text:**

  > With **cells under 10 suppressed** (canonical) and noise added for small groups. (In §6.4 replace 'minimum cell size' with 'cells under 10 suppressed'.)

- **Evidence:** canonical line 57 'Institutions get aggregates only (cells under 10 suppressed)'
- **Verifier note:** Both quotes exist: Intelligence_Platform_Strategy:58 (Layer 3, "With **minimum cell sizes** and noise added for small groups") and :107 (§6.4, "minimum cell size"). Canonical line 57 says "Institutions get aggregates only (cells under 10 suppressed)". Minor: line 150 (Employers row) also says "minimum cell sizes" and is not covered.
- **Correction to carry:** Line 150 of the same doc (Employers row) also says "minimum cell sizes" and is not covered by this change.

##### E-27 (E_tools_and_repos-27)

- **Doc:** claude/MCSA_Intelligence_Platform_Strategy_v1.md
- **Location:** §6 item 5
- **Kind / severity:** stale / low
- **Touches:** none
- **Current text:**

  > (already on 21 of 29 tables; finish it)

- **New text:**

  > (at `build/st5` b467b27, 23 of 37 tables carry a `source`/`source_system` column, counted by script; the 14 without include `audit.log`, `clinical.ticket_events`, `operational.sessions`; add an audit that prints this count rather than citing a number)

- **Evidence:** Script over repo_st5/db/migrations/*.sql: 37 CREATE TABLE, 23 with 'source text'/'source_system text'. The doc's definition of provenance may differ (medium confidence).
- **Verifier note:** The quote exists (:108). I recounted by script over repo_st5/db/migrations/0001-0023: 37 distinct tables, 23 with `source text`/`source_system text`. The 14 without are audit.log, channel.optins, clinical.ticket_events, monitor.alerts, monitor.baselines, monitor.evidence_packs, monitor.incidents, operational.consent_wordings, dm_blocks, on_call, recovery_codes, room_members, sessions and webauthn_challenges. The definition caveat (CLAUDE.md §2 lists source, captured-at, derived-from and pipeline-version) is correctly flagged.
- **Correction to carry:** CLAUDE.md §2 defines provenance as source, captured-at, derived-from and pipeline-version; this count uses only a `source`/`source_system` column. The 14 tables without one, per the verifier's script: audit.log, channel.optins, clinical.ticket_events, monitor.alerts, monitor.baselines, monitor.evidence_packs, monitor.incidents, operational.consent_wordings, dm_blocks, on_call, recovery_codes, room_members, sessions, webauthn_challenges.

##### E-29 (E_tools_and_repos-29)

- **Doc:** repo scripts/audit/ci-pins.mjs
- **Location:** after the action-pin check (line 28)
- **Kind / severity:** optimise / low
- **Touches:** none
- **Current text:**

  > if (!/@[0-9a-f]{40}$/.test(m[1])) fails.push(

- **New text:**

  > Add two checks: every `image:` line in a workflow must end in `@sha256:<64 hex>`; every `curl … -o <file>` download must be followed by `sha256sum -c` in the same step (as the Alloy step already does).

- **Evidence:** ci.yml:48 and :197 'image: postgres:16' (movable tag); ci.yml formal step 'sha256sum -c'; SOTA register §6 Scorecard 'pinned dependencies'
- **Verifier note:** The quote exists (ci-pins.mjs:28). ci.yml:48 and :197 and mutation.yml:49 use `image: postgres:16` (a movable tag). The ci.yml formal step does `curl ... -o alloy.jar` followed by `sha256sum -c`. ci-pins.mjs:3 cites Scorecard "pinned dependencies". The new check must land in the same loop as the digest pins, or the audit fails CI.
- **Correction to carry:** The digest check must land in the same loop as the digest pins themselves (ci.yml:48 and :197, mutation.yml:49), or the audit turns CI red.

##### E-33 (E_tools_and_repos-33)

- **Doc:** repo package.json
- **Location:** devDependencies
- **Kind / severity:** simplify / low
- **Touches:** none
- **Current text:**

  > "@stryker-mutator/vitest-runner": "10.0.0",

- **New text:**

  > Remove this line (via `npm uninstall @stryker-mutator/vitest-runner`, updating the lockfile) and record it in the ledger.

- **Evidence:** tools/mutation-run.mjs:5-7 'Stryker 10's Vitest integration reported 0 tests per mutant … Stryker's runner-independent `command` runner works'; its config testRunner: 'command'; no other reference in the repo (grep: only package.json and BUILD_LEDGER L85)
- **Verifier note:** The quote exists (package.json:36). mutation-run.mjs:5-7 says "Stryker 10's Vitest integration reported 0 tests per mutant", and line 69 has `testRunner: 'command'`. Outside package.json and package-lock.json, the only reference is BUILD_LEDGER:1420 (L85). This is a removal, so no §12.3 install stop; a ledger entry is proposed.
- **Correction to carry:** This is a removal, so it is not a §12.3 install stop; record it in the ledger.

##### E-34 (E_tools_and_repos-34)

- **Doc:** repo tools/mutation-check.mjs
- **Location:** header comment line 9; plus .github/workflows/mutation.yml
- **Kind / severity:** stale / low
- **Touches:** none
- **Current text:**

  > Hand-rolled on purpose (no mutation-testing dependency — CLAUDE.md §12.3).

- **New text:**

  > Hand-written on purpose: 20 named faults a real bug would make, beside StrykerJS (L85), which finds unknown gaps. — and add a weekly job step `node tools/mutation-check.mjs` to mutation.yml (it runs in no workflow today).

- **Evidence:** package.json @stryker-mutator/core 10.0.0; BUILD_LEDGER L85 'StrykerJS approved (dev-only)'; ci.yml and mutation.yml never call mutation-check.mjs
- **Verifier note:** The quote exists (mutation-check.mjs:9). L85 records StrykerJS as approved, and @stryker-mutator/core is pinned at 10.0.0. Neither ci.yml nor mutation.yml calls mutation-check.mjs. The new header matches L68 and L85 ("20 of 20"; Stryker "finds" unknown gaps). Implementation note: add it as its own weekly job, not as a step in the 12-module `mutate` matrix, which would run it 12 times. It needs the seeded DB env and an artifact upload of docs/demo/mutation-report.md.
- **Correction to carry:** Add mutation-check as its own weekly job, not as a step inside the 12-module `mutate` matrix (that would run it 12 times). It needs the seeded database environment and an artifact upload of docs/demo/mutation-report.md.

##### E-36 (E_tools_and_repos-36)

- **Doc:** repo tools/gameday.mjs
- **Location:** scenario list (after scenario 5)
- **Kind / severity:** optimise / medium
- **Touches:** none
- **Current text:**

  > const DEAD = 'postgres://nobody:nobody@127.0.0.1:1/nothing';

- **New text:**

  > Keep, and add scenario 6 'database stalls': a Node `net` server on a local port that accepts connections and never answers (plus a variant that resets after N ms); point PG_URL_* at it; pass = /help 200 with numbers and the ticket API answers with the help pointer within its timeout. Built test-first and alone (crisis path).

- **Evidence:** gameday.mjs scenario 2 only uses a refused connection (DEAD); CLAUDE.md §4 'every network call has an explicit timeout'; replaces the Toxiproxy proposal with no dependency (load.mjs zero-dependency precedent)
- **Verifier note:** The quote exists (gameday.mjs:24). The header lists 5 scenarios, and scenario 2 is "database unreachable → /help 200 with the numbers; the ticket API answers with the help pointer, never a hang", tested only through a refused connection. CLAUDE.md §4 says "every network call has an explicit timeout". A Node `net` stall proxy adds no dependency, in line with the load.mjs zero-dependency precedent. Test-first and alone fits the crisis-path rule.

#### 3. Unconfirmed (not used as fact)

1. **E-10 (E_tools_and_repos-10), Build Toolkit Monitoring row** (touches a decided item). Proposal: keep the built Block M monitor now and use OpenTelemetry (approved 29 Sept) only after hosting exists. Most of the evidence checks out, but the claim that OpenTelemetry "needs a collector and a backend server" has no source, and the verifier notes (from general knowledge, not checked) that the Collector is optional. Safer wording if it is re-proposed: "it needs a backend to send data to (a server)". Not applied; not listed as a Claude-changed decision.
2. Node 22.20.0 enabling X25519MLKEM768 by default (Batch 2, Build Toolkit; also A1-40); not re-fetched
3. Repo counts 131/82/49 (Toolkit) and 102/73/29 (Batch 2): scratchpad/r2 lists hold 128 entries (124 EXISTS, 4 NOT FOUND) and 75 deep-scan names; neither total reproduced
4. gitleaks GitHub Action licence-key requirement for organisations (avoided by using the binary)
5. CodeQL usage terms on private repos (inferred only from the ci.yml comment about GitHub Advanced Security)
6. Running Costs' Laya server figure $8.71–$16.51/month (Repo Security Scan §5.4)
7. Whether SvelteKit's built service worker could load chaos-maker's importScripts at all (moot if not installed)
8. CI run-time cost of the proposed type-check and scanner steps (not measured)
9. Provenance table count (E-27) uses a source/source_system column definition; the 3 Oct doc's definition may differ
10. svelte-check/@types/node/@types/pg '29 Sept approval' taken from wave-1 A1-45 evidence, not re-read in the 29 Sept decision text
11. Inside E-03: whether gitleaks' default rules flag the synthetic CI values.
12. Inside E-04: the licence of any vendored Semgrep registry rules.
13. Inside E-25: "18.6 was the latest minor on 29 Sept 2026".

#### 4. Refuted (not used)

| Id | Doc | Why refuted (one line) |
|---|---|---|
| E-01 | claude/MCSA_Build_Toolkit_v1.md | "SKILL.md only" leaves a broken link: the TDD skill tells the reader to open writing-good-tests.md in the same folder. |
| E-02 | claude/MCSA_Build_Toolkit_v1.md | Calls @types/pg approved 29 Sept (it is not); a gated type-check step would turn CI red on the recorded 489-error backlog. |
| E-05 | claude/MCSA_Build_Toolkit_v1.md | osv-scanner's README says its licence gate and image scan use deps.dev, so they are not offline as claimed. |
| E-06 | claude/MCSA_Build_Toolkit_v1.md | The selected supply-chain-risk-auditor runs scripts that send the dependency list to osv.dev and npm, the egress refused elsewhere. |
| E-07 | claude/MCSA_Build_Toolkit_v1.md | Applies the MCP's `--isolated` flag to the Playwright CLI, which has no such flag; misses the CLI's `--persistent` and `attach` risks. |
| E-12 | claude/MCSA_Build_Toolkit_v1.md | Replacing step 1 only would describe the crisis fixes twice and keep chaos-maker and Toxiproxy in step 2. |
| E-14 | claude/MCSA_Build_Toolkit_v1.md | Points to the harmonised doc, which is not in the project, not accepted, and held contradicted claims. |
| E-15 | claude/MCSA_Harness_v2_Proposal.md | Its Tier-1 list leaves out the s23/s24 endpoints that the LOCKED CLAUDE.md §7 tiers include. |
| E-16 | claude/MCSA_Harness_v2_Proposal.md | The quote drops "Claude's reading, to confirm", so Claude's reading reads as the operator's decision. |
| E-17 | claude/MCSA_Repo_Scan_Batch2_v1.md | Misreads costs.tsv counts (per provider, not per file) and leaves out ui-skills. |
| E-18 | claude/MCSA_Repo_Scan_Batch2_v1.md | Says the toolkit settled "transaction-level" locks on 29 Oct; that is E-09's 30 Oct proposal, not yet applied. |
| E-20 | claude/MCSA_Repo_Security_Scan_v1.md | Off by one (3/60 is exactly 5%, so 61/301/3,001 for "under"), and replacing only the quoted tail would garble the bullet. |
| E-21 | claude/MCSA_Repo_Security_Scan_v1.md | Ties directory sorting to the Moderator AI revisit; sorting falls under the general AI rule (off until legally cleared). |
| E-28 | claude/MCSA_Intelligence_Platform_Strategy_v1.md | "No data product" ignores canonical aggregate outputs; the evidence grep was inaccurate; it breaks the numbered list. |
| E-30 | claude/MCSA_Platform_Playbook_Brainstorm_v1.md | Presents the DRAFT USSD layer and a proposed rule as settled, and silently drops SMS. |
| E-31 | claude/MCSA_Platform_Playbook_Brainstorm_v1.md | "Where they differ, the spec wins" is a new precedence rule with no source. |
| E-32 | repo tools/ci-cancel-stuck.mjs | The fix only changes which branch is kept; runs on all other branches would still be force-cancelled (needs a branch filter in the query). |
| E-35 | repo package.json | A gated `npm run check` would fail every run on the recorded backlog; @types/pg is not approved; the cited line is off. |
| E-37 | repo CLAUDE.md | Makes method tools unconditional before their §12.3 approval and cites the unaccepted harmonised doc. |

#### 5. Sources not fully read

- `repo_st5/CLAUDE.md`: consulted sections 0-1,4,6-13 only.
- `claude/MCSA_CANONICAL_DECISIONS.md`: consulted lines 57,80,329-346,704-712,855-895 plus greps.
- `scratchpad/r2 tool sources (superpowers, agent-skills, ponytail, trailofbits_skills, semgrep, gitleaks, osv-scanner, chaos-maker, toxiproxy, repomix, playwright-mcp/cli, OWASP_ASVS, everything-claude-code)`: targeted reads of READMEs, hooks, licences, manifests, key SKILL.md lines.

#### 6. Corrections made to /home/claude/rev/MCSA_Toolchain_Harmonised_v1.md

Edited in place on 31 Oct. Each correction follows the verifier's note on the listed claim.

- **E-DOC-01 (osv-scanner offline):** §3 osv-scanner row, §7 item 4 and decision item 3 now say that `--offline` covers the vulnerability database only; the licence gate (`--licenses`) and the image scan use deps.dev, which receives package names, versions and ecosystems (README, "Data Sources and Privacy"). The operator chooses: accept that egress for those two jobs, or drop them.
- **E-DOC-02 (Playwright CLI flags):** §3 Playwright CLI row and a new §7 item 6 now say: CLI never `--persistent`, never `attach --extension` or `attach --cdp`; `--isolated` is an MCP option only (old item 6 is now 6b, MCP).
- **E-DOC-03 (skill files and network calls):** §1 item 4 is now a rule (a skill file that needs a hook, network call, script or dependency is not copied; read each SKILL.md in full first), with supply-chain-risk-auditor named as an example. §3's row for that skill now also records its calls to api.osv.dev, registry.npmjs.org and api.npmjs.org and its Python ≥3.11 need (scripts/sources.py:304, pyproject.toml).
- **E-DOC-04 (@types/pg approval):** already correct in the current file: §2, §3, §5, §9 and decision item 2 all say @types/pg is not in the 29 Sept approval. No edit needed; checked by search.
- **Also updated:** the verification-status line near the top now lists which E changes were verified, unconfirmed and refuted; and the unsourced "needs a collector" claim for OpenTelemetry (§8 and §8b rows) now reads "needs a backend to send data to (a server; whether a collector is also needed is unconfirmed, E-10)".

### W1.7 F1 Decisions and open questions — register (wave 1, 31 Oct 2026)

Source: `/home/claude/rev/w1in/F1_decisions_and_open_questions.json` and the group report `/home/claude/rev/clusters/F1_decisions_and_open_questions.md`. Change ids are written short: "03" means `F1_decisions_and_open_questions-03`.

**Limits first.**
- Only the 33 changes the verifier marked verified are given in full below. 9 changes are refuted and are not used. The input lists no change as uncertain; the reviewer's unproved items and the limited or unsourced parts inside verified changes are in the unconfirmed list (section 3).
- The reviewer edited nothing. Repo facts come from the snapshot `repo_st5` at commit b467b27 (build ledger to L88, 17 Oct).
- Changes 07, 28, 29, 30 and 44 to the Claude Docs were checked against saved text extracts (Foundations rev 129, Engagement rev 34, Simplicity Audit rev 23), not against a fresh read of the live docs.
- The large project docs (Foundations Review Verdict, Open Questions v1 and v2, Weaknesses, the three .docx) were read in full by the reviewer through `project_read` but not saved to the corpus, because of transcription risk.
- No phone number is typed in this file; lines are referred to by name.
- IDs 10 and 33 do not exist: they were folded into 09 and 29 (report section 3).

**How to apply (from the verifier's notes).**
- 20 touches a LOCKED item. It does not change the lock: it adds a notice that a repo-only doc contradicts it. Flag, do not alter the LOCKED rule.
- 26 touches a decided item. It is written as a proposal with "Operator to confirm"; it does not change the decision until the operator answers.
- 32 touches the operator's confirmed one-page story (28 Oct). It is a proposal only. The operator's own words stay as they are; nothing is added without the operator's yes.
- 18 is a crisis-path change: one loop, test-first, alone, with an approved brief first (master prompt section 5). `verifiedOn` and `verifiedBy` must record the operator's existing 18 Sep check, never a value Claude fills in (canonical line 356: marking a crisis number verified is a human-only step).

#### 1. Register (one row per resource)

| Resource | Verdict | Reason | Adopted into the plan (not yet applied to the doc) |
|---|---|---|---|
| `claude/MCSA_CANONICAL_DECISIONS.md` | revise | Still the single source of truth. It omits the 3–5 Oct DECISIONS block from 'Also in force', has a dial line that conflicts with the 4 Oct never-test-dial rule, and has 4 superseded lines left unmarked (changes 01–08). | 03, 04, 05, 06, 07, 08 (01, 02 refuted) |
| `claude/MCSA_Foundations_Review_Verdict_v1.md` | revise | An accurate record, but 'None known beyond items 1–3' is now stale (change 44). | 44 |
| `claude/MCSA_Open_Questions_v2.md` | retire | Answered 3–5 Oct. Its 'that block is the record' competes with canonical, and it has no notice; add SUPERSEDED_NOTICE (change 09). Move its lawyer and clinician lists to canonical OPEN or the Fix Register. Merge into: claude/CLAUDE_CODE_MASTER_PROMPT_v2.md DECISIONS block + canonical OPEN items. | none (09 refuted: the notice needs re-drafting) |
| `claude/MCSA_Open_Questions_v1.md` | retire | Already superseded by v2 and canonical; keep unchanged as history. | none (keep unchanged) |
| `claude/SUPERSEDED_NOTICE_MCSA_Open_Questions_v1.md` | revise | It wrongly says 'volunteer-room-mod tiers' (change 11). | 11 |
| `MCSA-Master-Decision-Record.docx` | keep | Kept as history by the 19 Oct decision. Do not delete or edit the repo copy: tools/gen-crisis-card.mjs reads the GBV row's number from its conversion (change 18). | none to the doc; 18 changes how repo tools/gen-crisis-card.mjs reads it (crisis path, see section 2) |
| `claude/SUPERSEDED_NOTICE_MCSA-Master-Decision-Record.md` | revise | Stale award model; misses the streak, Man Power, mood-ring, empty-balance, DM and name changes (12, 13). | 12 (13 refuted) |
| `MCSA-Journey-Logic.docx` | keep | History. The build ledger cites its NODEs as spec, so its notice must be complete (14). | none (keep unchanged) |
| `claude/SUPERSEDED_NOTICE_MCSA-Journey-Logic.md` | revise | Misses B1, B2 (26 Oct pending read access), A8–A11 (change 14). | 14 |
| `MCSA Data-Lifecycle.docx` | keep | History. Still cited by the ASVS map, the backup runbook and the store matrix. | none (keep unchanged) |
| `claude/SUPERSEDED_NOTICE_MCSA_Data-Lifecycle.md` | revise | Misses pending-applicant reads, DMs, Tier B pseudonymous trails and six new data types (change 15). | 15 |
| `claude/MCSA_Weaknesses_Threats_v1.md` | revise | §18 is 'also in force'. K1 touches the open question on how the police and ambulance lines are verified (Master Plan §11; until you rule, every line is dialled by a person); C6 misses the card's 'checked' line; the hosting, volunteer and triage-rename items are stale (21–27). | 22, 23, 24, 25, 26 (operator to confirm) (21, 27 refuted) |
| `repo docs/converted/ (7 files)` | revise | The converter header calls the docx authoritative and no notice travels with the files; prepend the notices (16). The ManCaveSA risk plan has no notice and contradicts LOCKED (20). | 20 (touches LOCKED: flag only; it reinforces the lock) (16 refuted) |
| `Claude Doc: MCSA Foundations: Mission, Vision, Values & Loops` | revise | The trace lacks the 29 Oct decided features; the inventory status is stale; the 7-day undo is stated as decided; the story lacks G0 (28–32). | 28, 29, 30, 31, 32 (proposal only: operator words) |
| `Claude Doc: MCSA Engagement, Man Power & Research Spec v1` | revise | Five stale lines: the 15-minute rule, the parked research AI, the off switch, the open questions and the Flexes board (34–38). | 34, 35, 36, 37, 38 |
| `Claude Doc: MCSA Simplicity Audit v1` | revise | The superseded note is incomplete; the R7 and R3 rule text predates the 25 Oct answers; the Q15 boards answer was superseded (39–43). | 39, 40, 41, 42, 43 |

Changes whose target has no row of its own: 18 targets repo `tools/gen-crisis-card.mjs` (listed under the Master Decision Record row, because the card build reads that doc). Refuted 17 (repo `CLAUDE.md`) and 19 (card copy in `gen-crisis-card.mjs`) also had no row.

#### 2. Verified changes, in full

Each change is a full replacement of the named text, or an addition where the new text says so. "Touches" says whether the change touches a LOCKED item, a decided item, the operator's own words, or none. The verifier's note is kept in full because several notes carry a caveat or a needed adjustment.

##### 03 — claude/MCSA_CANONICAL_DECISIONS.md

- **Location:** 'Added 20 Oct: offline (DDIL) approach', Screen list of record (line 175)
- **Kind / severity:** fix_error / low
- **Touches:** none

**Current text:**

~~~~text
(20 Oct; 11 journeys, 523 entries)
~~~~

**New text:**

~~~~text
(20 Oct; 11 journeys, 523 entries) *[corrected 29 Oct: 524 entries; journey 2 has 46, not 45]*
~~~~

**Evidence:** claude/MCSA_Foundations_Review_Verdict_v1.md: "it read all **524** entries (the record says 523; journey 2 has 46, not 45)"; canonical line 820 also says 524.

**Verifier's note:** The quote is at canonical line 175. The Foundations Review Verdict says 'it read all **524** entries (the record says 523; journey 2 has 46, not 45)', and canonical line 820 says '524 entries (not 523; journey 2 has 46)'. Marking the correction in place, without changing any decision, is fine, and touches=none is right. Limit: I did not recount the inventory myself. The 524 rests on the verdict's script recount, which it rates medium confidence.

##### 04 — claude/MCSA_CANONICAL_DECISIONS.md

- **Location:** Title line (line 1)
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
# MCSA — CANONICAL DECISIONS (single source of truth) — 19 Oct 2026, updated 24 Oct (twice)
~~~~

**New text:**

~~~~text
# MCSA — CANONICAL DECISIONS (single source of truth) — started 19 Oct 2026; dated sections to 30 Oct 2026 (later sections supersede earlier ones)
~~~~

**Evidence:** The last entry in the same file reads "ponytail adopted for writing code (operator, 30 Oct ...)"; sections are dated to 29–30 Oct.

**Verifier's note:** The title line matches line 1. The last entry (line 895) reads 'ponytail adopted for writing code (operator, 30 Oct: ...)', so the title's 'updated 24 Oct (twice)' is stale. Minor wording point: the section headings only go to 29 Oct, and the 30 Oct date belongs to one bullet, so 'entries dated to 30 Oct' would be more exact than 'dated sections to 30 Oct'. 'Later sections supersede earlier ones' matches the stated convention; the 29 Oct 'restored' items are themselves later entries. touches=none is right.

##### 05 — claude/MCSA_CANONICAL_DECISIONS.md

- **Location:** 'Added 19 Oct (audit, batch 2)', Old Word docs (line 79)
- **Kind / severity:** fix_error / low
- **Touches:** none

**Current text:**

~~~~text
(12 notices written, covering the 6 .docx files plus 6 older .md docs)
~~~~

**New text:**

~~~~text
(13 notices written: the 6 project .docx files plus 7 older .md docs, the Website Copy v2 notice being added that evening. The repo's docs/ also holds a 7th .docx, `ManCaveSA-Master-Risk-Mitigation-Plan.docx`, which has no notice yet.)
~~~~

**Evidence:** project_info lists 13 SUPERSEDED_NOTICE_* docs (6 for docx: MDR, Journey, Data-Lifecycle, Revenue, Business-Audit, Risk-Mitigation-v2; 7 for md, incl. Website_Copy_v2 created 21:15:24); repo docs/ lists ManCaveSA-Master-Risk-Mitigation-Plan.docx, converted at docs/converted/ManCaveSA-Master-Risk-Mitigation-Plan.md.

**Verifier's note:** The quote is at line 79. project_info lists 13 SUPERSEDED_NOTICE_* docs. Six are for the project's .docx docs (MDR, Journey-Logic, Data-Lifecycle, Revenue, Business-Audit, Risk-Mitigation-Action-Plan-v2; all six .docx are listed as project docs). Seven are for .md docs (Website_Copy_v2, Open_Questions_v1, Master_Build_Plan_v1, TIA_PreSeed_v1, Avatar_Builder, Competition_Audit, Strategic_Entry_Brief). Twelve were created 21:11:42–21:11:53 on 19 Oct and the Website Copy v2 notice at 21:15:24. The repo's docs/ has a 7th file, ManCaveSA-Master-Risk-Mitigation-Plan.docx, with a conversion under docs/converted/ and no notice in the project.

##### 06 — claude/MCSA_CANONICAL_DECISIONS.md

- **Location:** 'Added 25 Oct: Simplicity Audit v1 answers', Grootmen bullet (line 415)
- **Kind / severity:** harmonise / medium
- **Touches:** none

**Current text:**

~~~~text
Grootmen have **both team and individual** boards (staff-only, per the working assumption).
~~~~

**New text:**

~~~~text
Grootmen have **both team and individual** boards (staff-only, per the working assumption). *[Superseded later on 25 Oct: Flexes are team boards only ("25 Oct — Features changed"); 26 Oct: Flexes are opt-in per person.]*
~~~~

**Evidence:** Same file, line 540: "**Flexes:** team boards only ... This supersedes the 25 Oct 'team + individual boards'." The 28 Oct 'superseded lines marked in place' pass did not mark line 415.

**Verifier's note:** The quote is at line 415. Line 540 reads 'Flexes: team boards only ... This supersedes the 25 Oct "team + individual boards"', and line 593 reads 'Flexes are opt-in for each staff member' (26 Oct). Line 713 lists the 13 lines marked in place on 28 Oct, and this one is not among them. The note is correct.

##### 07 — claude/MCSA_CANONICAL_DECISIONS.md

- **Location:** Heading of 'Added 25 Oct: Simplicity Audit v1 answers' (line 398)
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
top tasks 160 → 104 taps)
~~~~

**New text:**

~~~~text
top tasks 160 → 104 taps; *[29 Oct: this includes the retired 'Redeem Man Power' task (5 → 3); without it, 155 → 101 by that row's own counts]*)
~~~~

**Evidence:** The Simplicity Audit table gives Men 59→35, Grootmen 14→9, Pros 39→29, Moderators 48→31 (sum 160→104, recomputed). The Redeem row reads "5 taps to the code" → "3". The audit's own note says that task "no longer appl[ies]".

**Verifier's note:** The quote is in the line 398 heading. I recomputed from the Simplicity Audit extract (rev 23). Men's longest paths 3+3+4+2+6+8+5+10+5+4+4+5 = 59; after the cuts 3+3+3+1+3+3+3+3+3+3+3+4 = 35. The Redeem row reads '5 taps to the code' → '3'. Totals are 160 → 104, or 155 → 101 without Redeem. The audit's own note says the task no longer applies. Limit: I used the proposer's extract of the Claude Doc and did not re-read the live doc.

##### 08 — claude/MCSA_CANONICAL_DECISIONS.md

- **Location:** 'Added 24 Oct (Ecosystem Map Q&A)', Plans bullet (line 306)
- **Kind / severity:** harmonise / low
- **Touches:** none

**Current text:**

~~~~text
  - Better Man = My plans + courses + journal.
~~~~

**New text:**

~~~~text
  - Better Man = My plans + courses + journal. *[Superseded: four parts (My plans · Tools · Journal · Courses) later on 24 Oct; five parts, adding Pros, 29 Oct.]*
~~~~

**Evidence:** Same file, line 345: "Better Man = My plans · Tools · Journal · Courses"; line 789: "Better Man = My plans · Tools · Journal · Courses · Pros".

**Verifier's note:** The quote is at line 306. Line 345 reads 'Better Man = My plans · Tools · Journal · Courses' (24 Oct), and line 789 adds Pros as the fifth part (29 Oct). The note is accurate.

##### 11 — claude/SUPERSEDED_NOTICE_MCSA_Open_Questions_v1.md

- **Location:** Second 'Outdated' bullet
- **Kind / severity:** fix_error / medium
- **Touches:** none

**Current text:**

~~~~text
- Q39 paid vs volunteer moderators → **all paid** (19 Oct); staff and volunteer-room-mod tiers.
~~~~

**New text:**

~~~~text
- Q39 paid vs volunteer moderators → **all paid** (19 Oct): two tiers, staff moderators and room moderators, both paid and hired from outside (supersedes "volunteer room mods").
~~~~

**Evidence:** Canonical line 52: "Two tiers, **both paid and hired from outside** (19 Oct): staff moderators (safety work) and room moderators ... Supersedes 'volunteer room mods'."

**Verifier's note:** The quote is in the OQ v1 notice: '- Q39 paid vs volunteer moderators → **all paid** (19 Oct); staff and volunteer-room-mod tiers.' Canonical line 52 reads: 'Two tiers, **both paid and hired from outside** (19 Oct) ... Supersedes "volunteer room mods".' The current notice contradicts canonical, and the fix is correct.

##### 12 — claude/SUPERSEDED_NOTICE_MCSA-Master-Decision-Record.md

- **Location:** Awards bullet
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
- Peer-voted awards (Man of the Month, Big Brother, Caped Hero) → **men vote for grootmen, pros and courses** (19 Oct; pro awards are held under the ratings rule).
~~~~

**New text:**

~~~~text
- Peer-voted awards (Man of the Month, Big Brother, Caped Hero) → **course awards voted by men; pro awards staff-only (27 Oct, HPCSA); grootman awards are "most likely to" awards, one for every grootman and no winner; opt-in monthly huddle awards among men, everyone gets one (29 Oct)**.
~~~~

**Evidence:** Canonical line 692: "**Pro awards: staff-only**"; lines 831–835: "one for every grootman, no winner ... Monthly huddle awards among men (new) ... every man gets exactly one".

**Verifier's note:** The quote is in the MDR notice. Canonical line 692 (27 Oct): 'Pro awards: staff-only ... Course and grootman awards are unchanged'. Lines 831–835 (29 Oct): grootman 'most likely to' awards, one for every grootman, no winner; monthly huddle awards among men, opt-in, every man gets exactly one. Line 838: 'pro awards stay staff-only (HPCSA); course awards stay as decided', which is men voting for courses (line 81). Accurate.

##### 14 — claude/SUPERSEDED_NOTICE_MCSA-Journey-Logic.md

- **Location:** After the last bullet
- **Kind / severity:** contradiction / medium
- **Touches:** none

**Current text:**

~~~~text
- "Big brother" → **Grootman**; "rooms" → **Firesides**.
~~~~

**New text:**

~~~~text
- "Big brother" → **Grootman**; "rooms" → **Firesides**.
- B1 "here for support, or as a professional?" → **the first screen is the man's path; a smaller link opens the staff paths (26 Oct)**.
- B2 "DENY ... [likely] read access to user content" → **while pending, anyone may read the public Majita wall read-only (operator, 26 Oct); sensitive Firesides, crews and messages stay hidden**.
- A8 "on an empty balance" → **untested; don't claim it until the zero-airtime tests**.
- A9 streak repair → **only "days you showed up" (25 Oct)**.
- A10 "colour the avatar background" → **mood ring hidden unless he shares; the heaviest face shows the help card (20 Oct)**.
- A11 "IF a DM is expert→user THEN allow" → **no open DMs; "Can we talk?" after an exchange; pros through a booking or the care thread**.
~~~~

**Evidence:** Canonical line 606: "the first screen is the man's path"; line 617: "read the public Majita wall, read-only"; line 628: "Sensitive Firesides, crews and messages are never visible to applicants"; Journey B2: "DENY DMs to men, posting in support rooms, any 'verified' marker, [likely] read access to user content". The build ledger uses NODE lines as spec (L201, L221).

**Verifier's note:** The anchor quote is in the Journey notice. The Journey conversion has B1 'here for support, or as a professional?', B2 'DENY DMs to men, posting in support rooms, any "verified" marker, [likely] read access to user content', A8 'works offline, on an empty balance', A9 'forgiving repair ("never miss twice")', A10 'colour the avatar background' and A11 'IF a DM is expert→user THEN allow'. Canonical lines 606, 617 and 628 support the replacements, and lines 538, 34 and 161 support the others. BUILD_LEDGER lines 201 and 221 do quote NODE lines as spec (NODE A6; Journey-Logic.md L79–85).

##### 15 — claude/SUPERSEDED_NOTICE_MCSA_Data-Lifecycle.md

- **Location:** After the last bullet
- **Kind / severity:** gap / medium
- **Touches:** none

**Current text:**

~~~~text
- "Four stores" → **six as built**.
~~~~

**New text:**

~~~~text
- "Four stores" → **six as built**.
- Type 7 "A pending expert cannot reach any user content" → **pending applicants may read the public Majita wall read-only (26 Oct)**.
- Type 8 expert→user DMs → **no open DMs; care threads with his consent (19 Oct)**.
- Type 10 "de-identified at capture" → **true for one-off events only. Follow-over-time study trails use per-study tokens and are pseudonymous personal information while the map exists (4 Oct §O; lawyer to confirm).**
- **No lifecycle written yet** for: journal entries he sends to a pro (24 Oct; clinical store); the one-time emergency location (19 Oct; used once, deleted, logged); the SMS reminder number (19 Oct); a per-ticket call-back number; goal picks that reveal health or faith (20 Oct; special information, separate consent); the USSD callback number (28 Oct, DRAFT); what the monitor store holds.
~~~~

**Evidence:** Data-Lifecycle type 7: "A pending expert cannot reach any user content"; canonical lines 617, 233–235, 113, 99, 178, 709; master prompt §O: "A token MCSA can map back to an account is therefore pseudonymous personal information, not de-identified."

**Verifier's note:** The anchor quote is in the DL notice. The conversion has type 7: 'A pending expert cannot reach any user content'; type 8: 'expert→user and user↔user private messages'; and type 10: 'De-identified AT CAPTURE'. Its headings list only data types 1–10, with no lifecycle for journal sharing, location, SMS number, call-back number, goal picks, USSD or the monitor store. Canonical lines 617, 233–235, 113, 99, 178 and 709 back each item, and master prompt §O says 'A token MCSA can map back to an account is therefore pseudonymous personal information'.

##### 18 — repo tools/gen-crisis-card.mjs

- **Location:** function gbvLine()
- **Kind / severity:** optimise / medium
- **Touches:** none

**Current text:**

~~~~text
const mdr = fs.readFileSync(path.join(ROOT, 'docs', 'converted', 'MCSA-Master-Decision-Record.md'), 'utf8');
~~~~

**New text:**

~~~~text
Copy the GBV number once, programmatically and never typed, from the MDR conversion into `docs/extracted/overrides/crisis-lines.gbv.json` with `source`, `verifiedOn` and `verifiedBy` (the existing CRISIS_LABEL override pattern). gbvLine() reads that file and fails loudly if it is missing or lacks provenance. Crisis path: one loop, test-first, alone; §12.4 and 'never retype' unchanged.
~~~~

**Evidence:** gen-crisis-card.mjs comment: "The number is COPIED PROGRAMMATICALLY from the Master Decision Record"; the MDR notice: "SUPERSEDED in part (19 Oct 2026)". The safety card's build depends on a superseded doc.

**Verifier's note:** The quote is in gbvLine(). The code comment reads 'The number is COPIED PROGRAMMATICALLY from the Master Decision Record', and the MDR notice reads 'SUPERSEDED in part (19 Oct 2026)'. The override loader already requires source, verifiedOn and verifiedBy. Caveats to carry: this is a crisis-path change, so under master prompt §5 it needs an approved brief before building. verifiedOn and verifiedBy must record the operator's existing 18 Sep check at the Department of Justice page (named in the code comment), never a value Claude fills in, because canonical line 356 makes 'marking a crisis number verified' a human-only step. The row must stay pending ('Not yet checked by phone'). Say whether the Loop3 name/24-hour/toll-free cross-check is kept.

##### 20 — repo docs/ManCaveSA-Master-Risk-Mitigation-Plan.docx (converted copy)

- **Location:** New notice: claude/SUPERSEDED_NOTICE_ManCaveSA-Master-Risk-Mitigation-Plan.md, also placed in repo docs/notices/
- **Kind / severity:** contradiction / high
- **Touches:** LOCKED

**Current text:**

~~~~text
any AI placed in the crisis path → must be demoted to queue-ordering only
~~~~

**New text:**

~~~~text
# Superseded notice: ManCaveSA-Master-Risk-Mitigation-Plan (repo docs/ only)

**Status: SUPERSEDED in part (30 Oct 2026).** Kept unchanged as history. Where it disagrees with the canonical decisions (`operator/OPERATOR_DECISIONS_2026-10-19.md`), they win.

**Outdated in this doc:**
- Name "ManCaveSA" → **Men's Conference SA**.
- "AI, if used at all, only orders a human-reviewed queue" and "any AI placed in the crisis path → must be demoted to queue-ordering only" → **no AI, ML or classifier on the crisis path, ever (LOCKED)**. Screening is a clinician-built word list that pre-sorts only.
- 16–17-year-olds and competent-person consent → **adults 18+; under-18s go to youth help**.
- isiXhosa, isiZulu and English → **five UI languages**.
- The row labelled "SADAG Mental Health Line": the Citation Verification doc gives SADAG's mental-health line as a different number. **No number here is used by the build; every number stays unverified until a human dials it.**
- Operational / research / analytics split → **six stores as built**.
- Free static hosts (GitHub Pages, Netlify, Cloudflare Pages) → **no host chosen; the demo runs from the laptop (19 Oct)**.
- The "6 March 2026 health-information regulations" → a lawyer question; not verified.
~~~~

**Evidence:** docs/converted/ManCaveSA-Master-Risk-Mitigation-Plan.md §1: "AI, if used at all, only orders a human-reviewed queue and never makes a rescue decision"; §9: "any AI placed in the crisis path → must be demoted to queue-ordering only"; canonical line 13: "No AI, ML or classifier on the crisis path (LOCKED)"; docs/gbv/G0-reconcile.md cites this doc; no project copy or notice exists (project_info).

**Verifier's note:** The conversion has §1: 'AI, if used at all, only orders a human-reviewed queue' (line 39), and line 277: 'any AI placed in the crisis path → must be demoted to queue-ordering only'. It also has the 16–17-year-olds and competent-person consent, 'isiXhosa, isiZulu, and English', the operational/research/analytics split, 'GitHub Pages, Netlify, or Cloudflare Pages' and the '6 March 2026 health-information regulations'. docs/gbv/G0-reconcile.md cites this doc, and no project copy or notice exists. A masked comparison by script found that the doc's 'SADAG Mental Health Line' number differs from SADAG's own mental-health line in Citation Verification (and from the Cipla number). No tool or src file reads this doc, so 'no number here is used by the build' holds. The notice reinforces the lock and does not weaken it, so touches=LOCKED as a flag is right. No numbers are typed in it.

##### 22 — claude/MCSA_Weaknesses_Threats_v1.md

- **Location:** §1 table, row C6, Weakness cell
- **Kind / severity:** gap / medium
- **Touches:** none

**Current text:**

~~~~text
Live risks: "works on an empty balance"; "hosting in South Africa"; "12 months retention"; "verified helplines"
~~~~

**New text:**

~~~~text
Live risks: "works on an empty balance"; "hosting in South Africa"; "12 months retention"; "verified helplines"; the help card's "Numbers checked 4 September 2026" (a web cross-check, not a phone dial); "the numbers always work" (E1 copy)
~~~~

**Evidence:** gen-crisis-card.mjs: "Numbers checked ${CHECKED_DATE}" with CHECKED_DATE '4 September 2026'; Screen Design System v2 line 12 (web directories); E1: "the numbers always work".

**Verifier's note:** The C6 quote exists. The card note reads 'Numbers checked ${CHECKED_DATE}', with CHECKED_DATE '4 September 2026'. Screen Design System v2 line 12 cites web directories, and E1 reads 'the numbers always work'. One caveat: the description 'a web cross-check' rests on the Screen Design System's own claim, which CLAUDE.md line 55 calls unverifiable. The point that matters, that it was not a phone dial, holds either way (Weaknesses K1).

##### 23 — claude/MCSA_Weaknesses_Threats_v1.md

- **Location:** §15, E1
- **Kind / severity:** fix_error / medium
- **Touches:** none

**Current text:**

~~~~text
*Solution:* honest copy everywhere ("a counsellor may not be free; the numbers always work").
~~~~

**New text:**

~~~~text
*Solution:* honest copy everywhere ("a counsellor may not be free; the numbers are always on screen").
~~~~

**Evidence:** Foundations status line: "Reaching a person needs signal and someone on the rota." Zero-airtime tests are still an operator action (DECISIONS Q8); C6 already lists "works on an empty balance" as an overclaim.

**Verifier's note:** The E1 quote exists. 'The numbers always work' overclaims: zero-airtime use is untested (C6 'works on an empty balance'; Q8 lists the zero-airtime tests as an operator action), and the Foundations status line reads 'Reaching a person needs signal and someone on the rota.' The replacement matches the M2 wording, 'numbers always on screen'. Minor: 'always on screen' is literally true only on the help surfaces, so 'always shown' would be stricter.

##### 24 — claude/MCSA_Weaknesses_Threats_v1.md

- **Location:** §3 row L8 Solution; §5 row R8 Solution
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
Inventory of processors + data location; SA hosting (Fly jnb) / Fly trial deploy → phone rehearsal (approved in principle)
~~~~

**New text:**

~~~~text
L8: "Inventory of processors + data location. No host chosen yet (no cash; Fly.io has no free tier; the demo runs from the laptop, 19 Oct). When one is chosen, prefer a South African region (§12.2 stop)." R8: "Not deployed; the demo runs from the laptop (19 Oct). Any deploy is a §12.2 stop."
~~~~

**Evidence:** Canonical line 59: "No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop."

**Verifier's note:** L8 'Inventory of processors + data location; SA hosting (Fly jnb)' and R8 'Fly trial deploy → phone rehearsal (approved in principle)' exist as two cells; the current_quote joins them with ' / '. Canonical line 59 reads 'No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop', and CLAUDE.md §12.2 makes deployment a stop. 'Prefer a South African region' is a recommendation and follows from L8's own s72 concern.

##### 25 — claude/MCSA_Weaknesses_Threats_v1.md

- **Location:** §7 rows M2 and M4; §3 row L12
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
Recruit SADAG/LifeLine-trained volunteers; honest hours; numbers always on screen
~~~~

**New text:**

~~~~text
M2: "Paid staff moderators and room moderators hired from outside (19 Oct; how it's funded is OPEN, Q-D3); honest hours; numbers always on screen." M4: "CPD intention (decided); an hourly on-call rate plus a small fee per 'Ask an expert' answer and per-session pay from the sponsor pool, never per referral (19 Oct; rates set when funded)." L12: "Moderators' and grootmen's status (paid: employee vs contractor; background checks)."
~~~~

**Evidence:** Canonical line 53: "Pay (operator, 19 Oct): 'All paid'"; line 116: "an hourly on-call rate ... Never per referral."

**Verifier's note:** The M2 quote exists, and the M4 and L12 cells exist. Canonical lines 52–53 (both tiers paid, hired from outside; funding OPEN, Q-D3) and line 116 (hourly on-call rate, a fee per Ask-an-expert answer, per-session pay, never per referral, rates set when funded) support the rewrite. Small leftover: L12's Solution cell, 'Volunteer agreement; checks policy', is not updated.

##### 26 — claude/MCSA_Weaknesses_Threats_v1.md

- **Location:** §18, L3 bullet
- **Kind / severity:** contradiction / medium
- **Touches:** decided

**Current text:**

~~~~text
lean into "triage" for Track 2, defined narrowly
~~~~

**New text:**

~~~~text
Add a sub-bullet under L3: "**Conflict to close:** the 4 Oct answer to Q93 said to rename 'triage' and 'decision support' everywhere (unit P3-10). This 17 Oct answer leans into 'triage' instead. Proposal: this answer stands and P3-10 is retired; the intended-use statement, the written regulatory opinion and the SAHPRA appendix from Q93 stay. Operator to confirm."
~~~~

**Evidence:** Master prompt DECISIONS Q93: "rename 'triage' and 'decision support' **everywhere** (code, copy, docs)" and K list: "P3-10 The 'triage' and 'decision support' rename". Canonical lines 141–142 list Weaknesses §18 as in force.

**Verifier's note:** The L3 quote is in §18. The master prompt has Q93: 'rename "triage" and "decision support" **everywhere** (code, copy, docs)' and P3-10. Canonical line 141 lists Weaknesses §18 as in force. The sub-bullet is labelled as a proposal for the operator to confirm and does not change a decision, so touches=decided is reasonable.

##### 28 — Claude Doc: MCSA Foundations (1fc33a9b), section 'Status and limits' (Scope line) and 'Coherence audit' Limits

- **Location:** Status and limits, Scope paragraph; Coherence audit first paragraph
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
The 523-entry Screen & Journey Inventory v2 is not yet traced (open; see the review verdict, 29 Oct).
~~~~

**New text:**

~~~~text
The Screen & Journey Inventory v2 (524 entries, not 523) was checked against the trace by a separate agent on 29 Oct: 393 map to a traced feature, 79 to a superseded decision, 43 are outliers and 9 are unclear (counts recomputed; classes not each re-checked). The inventory itself is updated before the build (operator, 29 Oct). Also in the Coherence audit Limits, replace "not the 523 entries of the Screen & Journey Inventory v2 (not re-read for this pass)" with "the 524-entry Screen & Journey Inventory v2 was checked separately on 29 Oct (see the status line)".
~~~~

**Evidence:** Foundations verdict item 2: "**DONE after the verdict (29 Oct), by a separate agent:** it read all **524** entries"; canonical line 820.

**Verifier's note:** In the rev-129 extract of the Foundations doc, the Scope line reads 'The 523-entry Screen & Journey Inventory v2 is not yet traced (open; see the review verdict, 29 Oct)', and the Coherence audit Limits read 'not the 523 entries of the Screen & Journey Inventory v2 (not re-read for this pass)'. The verdict's item 2 and canonical line 820 give 524 entries and 393/79/43/9 (393+79+43+9 = 524). Limit: I checked the rev-129 read saved by the earlier step (foundations.txt); the doc itself (artifact 4vVDwkkzfium66S6ThMEZX) was located but not re-read in full.

##### 29 — Claude Doc: MCSA Foundations (1fc33a9b), section 'The trace'

- **Location:** Trace table: Step up row, 'Features that feed it' cell (plus Front door, Back-up, Grow and Feeders cells as listed)
- **Kind / severity:** gap / medium
- **Touches:** none

**Current text:**

~~~~text
Help card, "Talk to a human now", care thread, Ask an expert, bookings and sessions, directory, worried flags, distress queue, on-call rota
~~~~

**New text:**

~~~~text
Step up: "Help card, 'Talk to a human now', care thread, Ask an expert, bookings and sessions (with the 'I'd prefer a man' filter, and a reserved course once he starts: finish what you start), directory (incl. verified substance-use services), 'Is this normal?' cards, the drinking and drugs path, worried flags, distress queue, on-call rota." Front door: add "a public page for the people who love him (no account, never reporting on him)". Back-up: add "a one-tap share of his own help or tool experience (the pro never named in public)". Grow: add "the brother's fund (sponsor-funded; nominated privately)". Feeders: add "lived-experience stories (consented, clinician-reviewed); pros' working-with-men module; traditional healers and other spiritual and religious leaders researched as community partners (never on the crisis path)". In 'Who it serves', Partner row: add the same partner line.
~~~~

**Evidence:** In the Foundations text, "Is this normal", "prefer a man", "drinking", "love him", "healers", "lived-experience", "one-tap share" and "brother's fund" each occur once, only in the decisions log (grep count 1). Canonical lines 863–870, 770–779, 852.

**Verifier's note:** The Step up cell matches the extract, line 376. Grep counts in the extract: 'Is this normal' 1, 'prefer a man' 1, 'drinking' 1, 'love him' 1, 'healers' 1, 'lived-experience' 1, 'one-tap share' 1, "brother's fund" 1, and each sits only in the decisions-log rows (lines 575, 583, 587). The Front door row and the 'Partner (faith leaders, trainers, coaches, clinics)' row exist. Canonical lines 770–779, 852 and 863–870 support every addition. Same limit as 28: extract, not a fresh full live read.

##### 30 — Claude Doc: MCSA Foundations (1fc33a9b), Values table 'How we build'

- **Location:** Row 'His data is his', column 'Decisions that already follow it'
- **Kind / severity:** fix_error / low
- **Touches:** none

**Current text:**

~~~~text
POPIA consent; delete with a 7-day undo; k ≥ 10 (17–25 Oct)
~~~~

**New text:**

~~~~text
POPIA consent; delete with an undo window (7 days proposed; value OPEN); k ≥ 10 (17–25 Oct)
~~~~

**Evidence:** Canonical line 408: "one tap with a 7-day undo (value OPEN)".

**Verifier's note:** The extract has 'POPIA consent; delete with a 7-day undo; k ≥ 10 (17–25 Oct)' (line 135). Canonical line 408 reads 'one tap with a 7-day undo (value OPEN)'. The fix is correct.

##### 31 — Claude Doc: MCSA Foundations (1fc33a9b), 'The engineering trace' sources line

- **Location:** Engineering trace, 'Sources and limits' sentence
- **Kind / severity:** optimise / low
- **Touches:** none

**Current text:**

~~~~text
Status is as of the 2 Oct cloud copy; the laptop may be ahead.
~~~~

**New text:**

~~~~text
Status is as of the 2 Oct cloud copy; the laptop may be ahead. Re-checked 30 Oct on build/st5 b467b27 (ledger to L88, 17 Oct): still 38 server routes, and still none for crews, the Net, grootmen, Plans or Man Power (C7 holds).
~~~~

**Evidence:** `find src/routes -name '+server.ts' | wc -l` = 38 in /home/claude/corpus/repo_st5; src/routes/api lists auth, bookings, checkin, consent, crisis, dm, expert, experts, feed, health, learn, me, notifications, passkeys, posts, profile, rally, reports, rooms, telemetry, verify.

**Verifier's note:** The extract has 'Status is as of the 2 Oct cloud copy; the laptop may be ahead.' (line 396). In repo_st5, find src/routes -name '+server.ts' | wc -l gives 38. src/routes/api lists auth, bookings, checkin, consent, crisis, dm, expert, experts, feed, health, learn, me, notifications, passkeys, posts, profile, rally, reports, rooms, telemetry and verify, with none for crews, the Net, grootmen, Plans or Man Power. The last BUILD_LEDGER entry is '## L88 · ... — 17 Oct 2026'.

##### 32 — Claude Doc: MCSA Foundations (1fc33a9b), 'The one-page story'

- **Location:** After 'And he comes back.'; and the 'How we'll know' paragraph
- **Kind / severity:** gap / low
- **Touches:** operator_words

**Current text:**

~~~~text
And he comes back.
~~~~

**New text:**

~~~~text
PROPOSAL ONLY (operator's confirmed story): after "And he comes back." add "Above all of it: no barrier stands between a man and help. The brotherhood is the side door to it." In "How we'll know", after "from confirmed events:" add "where men drop off on the path to a person,".
~~~~

**Evidence:** Canonical line 858: G0 is the "New top goal, above the others (operator)" (29 Oct); the story was confirmed 28 Oct, before G0, and does not mention it. The goals table has G0 with three measures.

**Verifier's note:** 'And he comes back.' and the 'from confirmed events:' sentence are in the story (extract lines 531 and 539). Canonical line 858 reads 'New top goal, above the others (operator). Brotherhood is the side door to it.', and line 874 gives the G0 measure 'the path to a person (drop-off at each step)'. The wording follows those lines. It is labelled a proposal and touches=operator_words, which is right, because the story was confirmed by the operator on 28 Oct.

##### 34 — Claude Doc: MCSA Engagement, Man Power & Research Spec v1 (a4011b69)

- **Location:** Truthful proof table, row 'Showing up', 'Anti-faking rule' cell
- **Kind / severity:** contradiction / low
- **Touches:** none

**Current text:**

~~~~text
Counts only once he has been present for a minimum time (value open)
~~~~

**New text:**

~~~~text
Counts only once he has been present for 15 minutes (decided 25 Oct)
~~~~

**Evidence:** Canonical line 560: "**Showing up counts** after 15 minutes present (huddle, link-up, webinar)." The same spec's open question 5: "Showing up counts after 15 minutes present."

**Verifier's note:** The Engagement extract (rev 34) has 'Counts only once he has been present for a minimum time (value open)' (line 221). Canonical line 560 and the spec's own open question 5 both say 15 minutes.

##### 35 — Claude Doc: MCSA Engagement, Man Power & Research Spec v1 (a4011b69)

- **Location:** Researchers table, row 'Plain-English questions', 'When' cell
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
Demo on synthetic data; real data after legal clearance
~~~~

**New text:**

~~~~text
Parked until after the competition (27 Oct, outlier rule); if revived, synthetic data only until legally cleared
~~~~

**Evidence:** Canonical line 691: "**Research plain-English query AI showcase: parked** until after the competition."

**Verifier's note:** The extract has 'Demo on synthetic data; real data after legal clearance' (line 316) in the Plain-English questions row. Canonical line 691 reads 'Research plain-English query AI showcase: parked until after the competition' (27 Oct). The synthetic-only condition is kept.

##### 36 — Claude Doc: MCSA Engagement, Man Power & Research Spec v1 (a4011b69)

- **Location:** Risks table, row 'Encouragement feels like surveillance'
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
Simple rules on his own phone; nothing reads his messages; an off switch is proposed (open question 10)
~~~~

**New text:**

~~~~text
Simple rules on his own phone; nothing reads his messages; the lines can be switched off in Settings (decided 25 Oct). The heavy check-in follow-up stays, as part of the help path.
~~~~

**Evidence:** Canonical line 563: "**Encouragement lines can be switched off in Settings.** The heavy check-in follow-up stays".

**Verifier's note:** The extract has 'Simple rules on his own phone; nothing reads his messages; an off switch is proposed (open question 10)' (line 357). Canonical line 563 reads 'Encouragement lines can be switched off in Settings. The heavy check-in follow-up stays'.

##### 37 — Claude Doc: MCSA Engagement, Man Power & Research Spec v1 (a4011b69)

- **Location:** Heading 'Open questions' and item 8
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
Open questions
~~~~

**New text:**

~~~~text
Heading: "Open questions: answered 25 Oct (still open: 7 clinician sign-off; 9 research AI cost and s72, now parked)". Item 8: append "Done 26 Oct: claude/MCSA_Evidence_Staff_Wellbeing_v1.md."
~~~~

**Evidence:** Canonical line 555: "## 25 Oct — Engagement spec open questions answered"; line 564: "**Still open:** clinician sign-off on the lines, and pricing the research AI showcase"; this spec's staff section: "Staff-wellbeing evidence was researched on 26 Oct".

**Verifier's note:** The '## Open questions' heading is at extract line 439, with item 7 on clinician sign-off, item 8 on staff wellbeing and item 9 on the research AI. Canonical line 564 has 'Still open: clinician sign-off ... pricing the research AI showcase plus a POPIA s72 check', and line 691 has it parked. The spec text says 'Staff-wellbeing evidence was researched on 26 Oct (... MCSA_Evidence_Staff_Wellbeing_v1.md)', and the file is in project_info. Accurate.

##### 38 — Claude Doc: MCSA Engagement, Man Power & Research Spec v1 (a4011b69)

- **Location:** Key moments table, Pro row, 'Visible progress' cell
- **Kind / severity:** harmonise / low
- **Touches:** none

**Current text:**

~~~~text
Cases handed over cleanly; Flexes on the staff board
~~~~

**New text:**

~~~~text
Cases handed over cleanly; Flexes on the team board, if he opts in
~~~~

**Evidence:** Canonical line 540: "**Flexes:** team boards only"; line 593: "**Flexes are opt-in for each staff member.**"

**Verifier's note:** The extract has 'Cases handed over cleanly; Flexes on the staff board' (line 118). Canonical line 540 says team boards only, and line 593 says Flexes are opt-in per staff member.

##### 39 — Claude Doc: MCSA Simplicity Audit v1 (65c5af99)

- **Location:** 'Superseded in part, 29 Oct' note under the title
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
So the top task "Redeem Man Power for a conference ticket", the wallet screens (BM-20 to BM-23, PF-03 to PF-05), "Get my code", the rand value, and fixes B24 and B25 no longer apply.
~~~~

**New text:**

~~~~text
So these no longer apply: the top task "Redeem Man Power for a conference ticket" (its 5 → 3 taps are still inside the 160 → 104 totals); the wallet screens (BM-20 to BM-23, PF-03 to PF-05) and the PF-03 to PF-05 sweep row; "Get my code"; the rand value; fixes B22, B24, B25, B26 and B27; and the global fixes that merge the Man Power screens (BM vs PF) and add Undo to BM-23. Also superseded later on 25 Oct: grootman individual boards (team boards only) and the 24 Oct streak rules (only "days you showed up").
~~~~

**Evidence:** Audit row B22: "Put 'Get my code' on the conference card"; B26 "BM-23 Redeem ... 'Making your code…'"; B27 "BM-22 Rewards catalogue ... 'Not enough Man Power'"; men's global fixes: "merge the Man Power screens (BM vs PF)", "Undo instead of re-asking (R7): applies to ST-01, BM-23"; canonical line 848: "Gone: ... 'Get my code' and discount codes; its rand value; the two wallet screens".

**Verifier's note:** The quote matches the Superseded note (extract line 6). Rows B22 ('Put "Get my code" on the conference card'), B26 ('Show "Making your code…"'), B27 ('"Not enough Man Power" ... Add "How to earn more"') and the PF-03/PF-04/PF-05 sweep row (line 647) exist. So do the global fixes 'merge the Man Power screens (BM vs PF)' and 'Undo instead of re-asking (R7): applies to ST-01, BM-23'. Canonical line 848 and lines 538/540 support the rest. The 5 → 3 inside 160 → 104 was recomputed under change 07.

##### 40 — Claude Doc: MCSA Simplicity Audit v1 (65c5af99)

- **Location:** The Simplicity Standard, rule R7 (and X-21 row fix)
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
Undo instead of "Are you sure?", except the protective confirmations (delete, block, leaving a Net, location share, posting a mood publicly)
~~~~

**New text:**

~~~~text
Undo instead of "Are you sure?", except the protective confirmations: delete, block, leaving a Net, location share, posting a mood publicly, and (added 25 Oct) study withdrawal, unblock, and sending edit history to a pro
~~~~

**Evidence:** Canonical line 487: "**The protective-confirmation list now also covers:** study withdrawal, unblock, and sending edit history to a pro." Rows N37 and X-21 still direct Undo for unblock.

**Verifier's note:** R7 is in the extract (line 40). Canonical line 487 reads 'The protective-confirmation list now also covers: study withdrawal, unblock, and sending edit history to a pro'. N37 ('Unblock at once, with Undo') and X-21 (the five-item protective list) still conflict with canonical line 471 (unblock keeps its confirm).

##### 41 — Claude Doc: MCSA Simplicity Audit v1 (65c5af99)

- **Location:** The Simplicity Standard, rule R3
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
No more than 3 choices at once (lists excepted), with a sensible default already picked
~~~~

**New text:**

~~~~text
No more than 3 choices at once (lists excepted), with a sensible default already picked. Named exceptions (25 Oct): the five mood faces and PR-10's five outcomes, both with no default on purpose.
~~~~

**Evidence:** Canonical line 440: "Mood scales are a named exception to R3"; line 477: "PR-10 (Q45): five outcomes, no default, a named R3 exception."

**Verifier's note:** R3 is in the extract (line 24). Canonical line 440 reads 'Mood scales are a named exception to R3', and line 477 reads 'PR-10 (Q45): five outcomes, no default, a named R3 exception'.

##### 42 — Claude Doc: MCSA Simplicity Audit v1 (65c5af99)

- **Location:** 'Questions for the operator', 'Answered 25 Oct' list
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
Grootmen get both team and individual boards, and staff points are called Flexes (Q15).
~~~~

**New text:**

~~~~text
Grootmen get both team and individual boards, and staff points are called Flexes (Q15). [Superseded later on 25 Oct (engagement evidence): Flexes are team boards only; 26 Oct: Flexes are opt-in per person.]
~~~~

**Evidence:** Canonical line 540: "This supersedes the 25 Oct 'team + individual boards'."

**Verifier's note:** The quote is at simp3 extract line 350. Canonical line 540 says it 'supersedes the 25 Oct "team + individual boards"', and line 593 makes Flexes opt-in.

##### 43 — Claude Doc: MCSA Simplicity Audit v1 (65c5af99)

- **Location:** Better Man 'Patterns', last paragraph; and the Grootman and Pro 'Outside R1–R15' paragraph (GM-22)
- **Kind / severity:** stale / low
- **Touches:** none

**Current text:**

~~~~text
Out of date, outside R1–R15: the tab rules still say "no streaks" (allowed with protections, 24 Oct).
~~~~

**New text:**

~~~~text
Outside R1–R15: the tab rules say "no streaks". Since 25 Oct only "days you showed up" remains (a total that never breaks), so the tab rule needs just that one exception named. (The same applies to GM-22.)
~~~~

**Evidence:** Canonical line 538: "**Streaks:** only 'days you showed up' remains ... This supersedes the 24 Oct streak decisions."

**Verifier's note:** The quote is at extract line 1287, and GM-22 'no streaks' is at simp3 line 7. Canonical line 538 reads 'only "days you showed up" remains, a total that only grows ... supersedes the 24 Oct streak decisions'. Calling the never-breaking total the one exception to name is a judgement, and a defensible one.

##### 44 — claude/MCSA_Foundations_Review_Verdict_v1.md

- **Location:** 'Residual defects in the BEST-ACHIEVED doc'
- **Kind / severity:** stale / medium
- **Touches:** none

**Current text:**

~~~~text
- None known beyond items 1–3. Every defect found in rounds 1–11 was fixed and re-checked against the live doc.
~~~~

**New text:**

~~~~text
- None known beyond items 1–3 at the time of the verdict. Every defect found in rounds 1–11 was fixed and re-checked against the live doc.
- **Found 30 Oct (F1 review, rev 129):** the trace in section 7 does not yet list the later 29 Oct decided features (the seven barrier fixes, the one-tap help-experience share, lived-experience stories, the sponsor-funded brother's fund); the status line still says the inventory "is not yet traced" and gives 523; and the "His data is his" row states the 7-day undo as decided (the value is OPEN).
~~~~

**Evidence:** Foundations rev 129 text: each of those features occurs only in the decisions log (grep count 1); its status line: "The 523-entry Screen & Journey Inventory v2 is not yet traced".

**Verifier's note:** The verdict doc says '- None known beyond items 1–3. Every defect found in rounds 1–11 was fixed and re-checked against the live doc.' The added findings hold, per changes 28–30: the 29 Oct features appear only in the decisions log (grep count 1, 'working with men' only in the log), the status line still says '523' and 'not yet traced', and the '7-day undo' row omits 'value OPEN'. Limit: this was checked against the rev-129 extract.

#### 3. Unconfirmed list

These are not stated as fact anywhere in this group's plan content.

**Reviewer's unverified items (from the input):**
1. Whether `docs/consolidation/` on the laptop (excluded from the snapshot) holds a copy of the 3–5 Oct DECISIONS block or an `OPERATOR_DECISIONS_2026-10-04.md`. Not visible to the reviewer.
2. The SMS-line attribution in the Master Decision Record notice is supported by `claude/MCSA_Citation_Verification_v1.md` (search hit only); not re-checked at source.
3. Weaknesses L5 "POPIA health-information regulations (in force 6 Mar 2026)": its only trace is the ManCaveSA risk plan's attorney question. Not verified.
4. Weaknesses K11 "validation sample 75% female", U9 "~0.9 MB build", D4 "NHREC v3.2": not verified.
5. Whether Verified Consult (DECISIONS Q41) is still the AI showcase: the canonical file does not record it.
6. Whether grootmen still earn individual points behind team boards (canonical line 261 vs the 25 Oct "team boards only").
7. How the Simplicity Audit's men's total of 59 taps was composed. The reviewer could not rebuild it from the row values; the verifier's recount under 07 used the longest path per task and got 59 (see item 12 below for the limit).
8. That the repo `.docx` conversions match the project `.docx` byte for byte: checked by phrase only.
9. Any legal rule on test calls to emergency numbers: not checked. The refuted changes 02 and 21 rested on the project's own 4 Oct P0-09 record and safety reasoning.
10. The large project docs were read in full but not saved to the corpus (transcription risk); only the four notices were saved.

**Limited or unsourced parts inside verified changes (from the verifier's notes):**
11. 03 and 28: the 524-entry count rests on the Foundations verdict's script recount, which the verdict rates medium confidence. The verifier did not recount the inventory. For 28, 393 + 79 + 43 + 9 = 524 was recomputed, but the classes were not each re-checked.
12. 07: recomputed from the proposer's extract of the Simplicity Audit (rev 23), not a fresh read of the live doc.
13. 28, 29, 30, 44: checked against the Foundations rev-129 extract; the live doc was located but not re-read in full.
14. 22: calling the 4 Sep check "a web cross-check" rests on the Screen Design System v2's own claim, which repo `CLAUDE.md` line 55 calls unverifiable. The point that matters, that it was not a phone dial, holds either way.
15. 24: "prefer a South African region" is a recommendation, not a decision. It follows from L8's own s72 concern.
16. 43: naming the never-breaking "days you showed up" total as the one exception to the "no streaks" rule is a judgement (the verifier calls it defensible).
17. 04: the verifier notes "entries dated to 30 Oct" would be more exact than "dated sections to 30 Oct" (section headings only go to 29 Oct). Wording point, not applied here.
18. 23: the verifier notes "always on screen" is literally true only on the help surfaces; "always shown" would be stricter. Wording point, not applied here.
19. 25: L12's Solution cell ("Volunteer agreement; checks policy") is left stale by this change.
20. 18: whether the Loop3 name / 24-hour / toll-free cross-check is kept is not said.

#### 4. Refuted changes (not used)

- **01** (canonical "Also in force" + 4 Oct DECISIONS record): wrong dates (the record says 3–4 Oct, plus §W from 5 Oct and a 6 Oct update), and its "later changes" list reads as complete but misses at least five known changes.
- **02** (canonical police and ambulance line): misattributes the primary-source wording to P0-09 (it is P1-29), leaves canonical line 61 contradicting it, and the conflict is an operator question, not a direct change.
- **09** (new superseded notice for Open Questions v2): says 3–5 Oct where the source says 3–4 Oct, and its "later changes" list has the same gaps as 01.
- **13** (Master Decision Record notice, Man Power and other lines): maps Step 9 badges to Man Power with no source; canonical keeps milestones as a separate reward group.
- **16** (converter header + prepended notices): false premise that notices hold no phone numbers, and it changes crisis-card build input while calling itself docs-only; needs a code loop with a GBV-match test.
- **17** (repo `CLAUDE.md` §1 note): points Claude Code to `docs/notices/`, a folder that does not exist at b467b27 and depends on refuted 16.
- **19** (crisis card "Numbers checked" copy): its replacement claims the numbers came from the organisations' published lists, which is not supported; the verifier suggests a plain "Not yet checked by phone." instead.
- **21** (Weaknesses K1 dial rule): same faults as 02; applied alone it puts Weaknesses in conflict with canonical lines 61 and 114.
- **27** (Weaknesses status since 17 Oct): says P3 was decided 4 Oct and "confirmed" 17 Oct, but the 17 Oct answer changed Q14 rather than confirming it, and P3 is not in canonical.

#### 5. Files not fully read

| File | Note |
|---|---|
| `/home/claude/corpus/repo_st5/docs/converted/MCSA-Master-Decision-Record.md` | Same text as the project .docx (read in full there); conversion only spot-checked by grep |
| `/home/claude/corpus/repo_st5/docs/converted/MCSA-Journey-Logic.md` | Same as above; head and grep only |
| `/home/claude/corpus/repo_st5/docs/converted/MCSA_Data-Lifecycle.md` | Same as above; head and grep only |
| `/home/claude/corpus/repo_st5/tools/gen-crisis-card.mjs` | Lines 1–80 plus grep of the rest |
| `/home/claude/corpus/repo_st5/tools/convert-docs.mjs` | Header and the write logic (grep) |
| `project:claude/MCSA_Citation_Verification_v1.md` | project_search hits only (crisis-number section) |
| `/home/claude/corpus/project/claude__MCSA_Screen_Design_System_v2.md` | Grep for the verification claim only |
| `/home/claude/corpus/project/claude__MCSA_Build_Toolkit_v1.md` | Grep only (KMS/pooler) |

Note: the group report (section 0) says all seven `docs/converted/*.md` were read in full, while the input lists three of them as not fully read. The input's list is used here.

### W1.8 F2 evidence and research: register and verified changes (wave 1)

Source: /home/claude/rev/w1in/F2_evidence_and_research.json and the group report /home/claude/rev/clusters/F2_evidence_and_research.md. Change ids are shortened: '-01' means F2_evidence_and_research-01. The report uses the same numbers (F2-01 = -01). No phone numbers appear here; lines are named only, and digit matches are described, never shown.

Limits first: the five research PDFs have no text layer. The reviewer read them by machine OCR (tesseract) and checked only pages p3-01, p4-08 and p5-01 against the page images. Most PDF figures were not re-checked against their primary sources. sadag.org was read through WebFetch, which summarises the page with a smaller model, so the sadag.org labels and hours need a person to confirm. Consumer Context was checked against the canonical decisions, not against code. Two files were read only in part (section 5). Confidence: high on quotes, line references and recomputed numbers (each re-found at source by the verifier); medium-high on the crisis-card WhatsApp finding (the digit match was done in code, the label comes from a summary); lower on anything in section 3.

Counts: 11 resources; 18 verified changes; 1 uncertain change and 14 unverified review notes (section 3); 17 refuted changes; 2 files not fully read.

#### 1. Register

| Resource | Verdict | Reason | Adopted into the plan (not yet applied to the doc) |
|---|---|---|---|
| claude/MCSA_Barriers_Audit_v1.md | revise | The evidence was re-verified on 30 Oct (SASH 4,315/93%/OR 3.7/CAM 89%, Sedibeng 64, Masemola 13 = 68.4%). Its statuses, headings and item 7 predate the same-day adoption. Gaps: Finish-what-you-start vs the per-sponsor cap, male-pro wait, two booking questions, missing evidence checks (F2-19 to F2-27). Refuted (not used): -23. | -19, -20, -21, -22, -24, -25, -26, -27 |
| claude/MCSA_Evidence_Engagement_Research_v1.md | keep | Numbers recompute (e.g. Baykoca 12/19 = 63%, 234/262 = 89.3%). Honest about limits. Minor: used-by header and parked Section D (F2-33); Fincham author order (F2-34). Refuted (not used): -33, so the used-by header is not ready. | -34 |
| claude/MCSA_Evidence_Staff_Wellbeing_v1.md | keep | Sound and honest; decisions of 26 Oct follow it. Minor: used-by header and blur/grayscale transfer note (F2-35). Refuted (not used): -35, so the used-by header and transfer note are not ready. Related: -36 corrects the NICE citation in the canonical file. | none |
| claude/MCSA_Citation_Verification_v1.md | revise | 18 Sep record is partly stale: label fix applied 22 Sep, new WhatsApp-row label finding, SADAG own-line entry not found on sadag.org 30 Oct, PDFs now read (F2-32). | -32 |
| claude/MCSA_Consumer_Context_v1.md | revise | Dated 14 Oct, before the canonical file; an AI-facing brief that would repeat stale promises: AI pep talks (dropped), posts never hidden (anger posts now held), menu/names, age path, goal presets, payments, DMs, Man Power, heavy check-in, His Net missing. Rewrite as v2 from canonical; stopgap banner now (F2-04 to F2-18). Uncertain: -16 (section 3). Refuted (not used): -04 (so no stopgap banner is ready), -06, -10, -12, -13, -14, -15, -18; -08 was its youth-help mirror. | -05, -07, -09, -11, -17 |
| SA Suicide Sentiments.pdf | keep | 'ManCaveSA - Verified Evidence Base'; consistent with current decisions and self-corrected; background only. File name is misleading. Used as evidence by -26 and -27 (OCR only). | none |
| MSCA Secondary Market Research.pdf | merge into SA Suicide Sentiments.pdf | Same document (same title metadata 'ManCaveSA-Verified-Evidence-Base.md'; OCR diff shows only wrap/noise differences). The removal change -31 was refuted (section 4). | none |
| MCSA Existing Solutions 1.pdf | merge into repo docs/ManCaveSA-Loop3-Existing-Solutions.md | A print of the repo .md; the .md is greppable and is read by tools/gen-crisis-card.mjs and config/directory-sources.v0.json. The removal change -31 was refuted: the claude.ai project holds no copy of the repo .md (section 4). | none |
| MCSA App Retention vs App Purpose.pdf | keep | History only, behind a notice: XP currency, streak freezes, Man of the Month, Stanley-Brown, threshold lowering from analytics, wellbeing A/B tests, 3 languages and a wrong SMS label are superseded or wrong (F2-29). The notice change -29 was refuted, so no notice text is ready. | none |
| MCSA Data Collection Background Research.pdf | keep | Legal background for the lawyer brief, behind a notice; its 16-17-year-old user assumption is superseded by 18+; its s34/s35 analysis supports a no-data youth-help path (F2-08, F2-29). The notice (-29) and youth-help (-08) changes were refuted. The youth-help point in this reason comes from -08, which is not decided. | none |
| repo docs/ManCaveSA-Loop3-Existing-Solutions.md | revise | Load-bearing for the crisis-card generator and directory sources; needs a status banner (wrong SMS label, unsourced Vimbo price, superseded USSD-first and retention-target recommendations) without touching the GBV section the generator checks (F2-02). The banner change -02 was refuted (it would shift line numbers that other files cite, and its provenance sentence was wrong). | none |

Changes to files outside the register: -01 (repo docs/extracted/overrides/crisis-lines.override.json) and -28, -36 (claude/MCSA_CANONICAL_DECISIONS.md). F2-xx ranges in the reasons are the reviewer's; only the ids in the last column are verified.

#### 2. Verified changes in full

Each change keeps the reviewer's proposed text word for word. Where the verifier found a nit, it follows as 'Correction to carry', so the text and the correction travel together. 'Current text' is the quote the verifier re-found; where a change replaces more than the quote (a whole subsection or several table cells), the location says so.

##### -01
- **Doc:** repo docs/extracted/overrides/crisis-lines.override.json (row in docs/extracted/crisis-lines.json)
- **Location:** overrides array; crisis-lines.json row 3
- **Kind / severity:** safety / high
- **Touches:** none
- **Current text:** "name": "SADAG WhatsApp"
- **New text:** Add one override entry: match.href = the WhatsApp row's href COPIED PROGRAMMATICALLY from crisis-lines.json (never typed); field "name"; value "Cipla Mental Health WhatsApp (via SADAG)"; source "SADAG helpline list (sadag.org)"; verifiedOn/verifiedBy filled only after the operator checks the label on sadag.org. After the operator confirms hours, add a second entry field "what", value "Text instead of calling. Not 24 hours." Add this row to the CLAUDE.md §12.4 human re-dial/message list.
- **Evidence:** Masked digit-for-digit match: the card's WhatsApp number equals the number Loop3 .md line 54 labels "Cipla WhatsApp counselling line". sadag.org (opened 30 Oct via WebFetch summary) lists WhatsApp lines (8AM-5PM) including "Cipla Mental Health" with the same last four digits. Only the Cipla call line has an override today (crisis-lines.override.json).
- **Verifier's check:** The quote exists: crisis-lines.json row index 2 is named "SADAG WhatsApp". I compared the digits in code without printing them. The row's wa.me number matches the number on Loop3 .md line 54 labelled "Cipla WhatsApp counselling line", and docs/gbv/G0-reconcile.md:39 records the same mapping. I re-opened sadag.org (home page) on 30 Oct: its "WhatsApp lines (8AM–5PM)" list includes "Cipla Mental Health" with the same last four digits. crisis-lines.override.json has only the Cipla call-line entries. gen-crisis-card.mjs allows overrides of name/what only, and it fails generation when source, verifiedOn or verifiedBy is missing. So adding the entry only after the operator checks is the safe order. Small point: §12.4 already covers all six mock-up numbers, so the 'add to the list' step only confirms the row is covered. touches=none is acceptable because the override path is the established label-only mechanism. As a crisis-path change, it should still be built test-first and alone.
- **Correction to carry:** The §12.4 list already covers all six mock-up numbers, so the 'add this row' step only confirms the row is covered. Build it as a crisis-path change: test-first and alone. The words 'via SADAG' in the label are unconfirmed (section 3a) and need the operator. The sadag.org label and hours came from a WebFetch summary; a person must confirm before any label changes.

##### -05
- **Doc:** claude/MCSA_Consumer_Context_v1.md
- **Location:** §7.3 (whole subsection)
- **Kind / severity:** stale / high
- **Touches:** none
- **Current text:** ### 7.3 Pep talks [DESIGNED]
- **New text:**

    ### 7.3 After a check-in [DESIGNED]
    - One screen follows every check-in: "You're one of N majita who checked in today", then "Want to talk about it?" (his journal, his crew huddle or a pro first; the rest under "More").
    - On the heaviest face, the help card comes first: the numbers, his Net and "Breathe with me (2 min)".
    - No AI writes anything here. The AI pep talk was dropped on 19 Oct.
    - Opt-in supportive messages, at most twice a week, come from a hand-written library. He can stop them at any time.

- **Evidence:** canonical line 67: "Pep talk after check-in: dropped."; lines 294-297, 435, 525 ("our own hand-written library now"), 549.
- **Verifier's check:** The quote exists (line 254). Each bullet traces to canonical. Line 435: one follow-up screen with the 'You're one of N majita' line then 'Want to talk about it?'. Line 402: journal, crew huddle and pro first, the rest under 'More'. Lines 295 and 383/441: help card first on the heaviest face, with numbers, his Net and Breathe with me. Line 67: pep talk dropped 19 Oct. Lines 525/549: hand-written library, opt-in twice a week, stoppable. Small nits: canonical says 'twice a week', not 'at most'. The §6.2 step 7 cross-reference to pep talks, §8 and §10 still mention pep talks and need their own fixes.
- **Correction to carry:** Canonical says 'twice a week', not 'at most twice a week'; use 'twice a week'. Pep talks are still mentioned in §6.2 step 7 (cross-reference), §8 and §10; those need their own fixes (none verified yet).

##### -07
- **Doc:** claude/MCSA_Consumer_Context_v1.md
- **Location:** §2 Age, lines 83-84
- **Kind / severity:** stale / medium
- **Touches:** none
- **Current text:** - If the app learns a user is under 18, extra consent rules switch on.
- **New text:**

    - MCSA is for men 18 and over. A one-tap 18+ confirmation comes before any content, and Help is reachable before it.
    - Under-18s are restricted to youth help. **[OPEN]** What youth help contains is not yet specified (section 10).
    (Replaces both the quoted line and "- That path is **[OPEN]**: an ethics committee defines it.")

- **Evidence:** canonical line 23 "adults 18+. Under-18s are restricted to youth help."; line 183 (one-tap 18+ confirmation); Fix Register F4.
- **Verifier's check:** The quote exists (line 83; line 84 has the OPEN line). Canonical line 23 says 'adults 18+. Under-18s are restricted to youth help.' Line 183 has the one-tap 18+ confirmation before any content, with Help reachable before it. A corpus grep confirms no doc defines 'youth help', so the [OPEN] marker is honest. Section 10 lists 'minors' under lawyer sign-off.
- **Correction to carry:** None.

##### -09
- **Doc:** claude/MCSA_Consumer_Context_v1.md
- **Location:** §6.2 step 7 Goal
- **Kind / severity:** stale / medium
- **Touches:** none
- **Current text:**    - No health or religion presets.
- **New text:**    - Goal picks include "healthier body" and "closer to my faith/values" (20 Oct). These can reveal special personal information, so they need explicit, separate consent (lawyer to confirm). Screening questions carry no health or religion options.
- **Evidence:** canonical line 178: "Goal picks keep 'healthier body' and 'closer to my faith/values' ... The 4 Oct 'no health or religion options' rule now applies to screening questions only".
- **Verifier's check:** The quote exists (line 203). Canonical line 178 says goal picks keep 'healthier body' and 'closer to my faith/values'. The 4 Oct rule now applies to screening questions only. The picks need explicit, separate consent, lawyer to confirm. The proposed text matches.
- **Correction to carry:** None.

##### -11
- **Doc:** claude/MCSA_Consumer_Context_v1.md
- **Location:** §7.8
- **Kind / severity:** stale / medium
- **Touches:** none
- **Current text:** - **[OPEN]** Who pays for consultations. Some slots may be free (pro bono) and some paid; payments are built but switched off.
- **New text:** - Sessions are free to him, paid from a sponsor pool: a set number per man per year, per sponsor, and he may enter a sponsor code. When a pool is empty: a waitlist and the free services directory. Once he starts a course of sessions it is reserved for him ("Finish what you start", 29 Oct). Crisis help is never limited. In-app payments stay off.
- **Evidence:** canonical line 48 "Sessions: free to the man, sponsor-funded"; lines 92-97; line 865.
- **Verifier's check:** The quote exists (line 312). The text traces to canonical: line 48 (free to the man, sponsor-funded), lines 92-97 (a set number per man per year per sponsor; sponsor codes; waitlist plus free directory; crisis never limited), line 865 (Finish what you start), and lines 101/457 (no in-app payments; extras 'Coming soon'). Note: the doc's §0 requires a status label on every feature. Add [DESIGNED] for sponsor sessions and [DESIGNED, not built; course length set by the clinical lead] for Finish what you start. It also omits the general pool for men with no code (line 96).
- **Correction to carry:** The doc's §0 requires a status label on every feature: add [DESIGNED] for sponsor sessions and [DESIGNED, not built; course length set by the clinical lead] for Finish what you start. The text also leaves out the general pool for men with no code (canonical line 96); add it.

##### -17
- **Doc:** claude/MCSA_Consumer_Context_v1.md
- **Location:** §7.1, before the Sealed envelope block; and §7.12
- **Kind / severity:** gap / medium
- **Touches:** none
- **Current text:** **Sealed envelope [DESIGNED, needs clinician and lawyer sign-off]:**
- **New text:**

    Insert before it:
    **His Net and safety plan [DESIGNED]:**
    - His Net: people he chooses, with a "Call my net" button only he can press.
    - His own safety plan: MCSA's own, not the copyrighted Stanley-Brown template.
    - Both sit on the heaviest-face help card, below the numbers.
    
    Then add to the Sealed envelope heading and to "### 7.12 Opportunity hubs [PROPOSED]": "[Not found in the canonical decisions as of 30 Oct; confirm before mentioning]".

- **Evidence:** canonical lines 136-139 (His Net; our own safety plan, not Stanley-Brown); line 383 (Breathe with me on the heaviest-face card below numbers and his Net). grep of canonical finds no 'envelope' or 'opportunit'.
- **Verifier's check:** The quote exists (line 240). Canonical 136-139: His Net with a 'Call my net' button only he can press; our own safety plan, not Stanley-Brown. Line 161: the help card shows his Net, safety plan and numbers. Lines 383/441: numbers on top, Breathe below numbers and Net. The Net backend is not built (line 810), so [DESIGNED] fits. A grep of canonical for 'envelope' and 'opportunit' returns nothing, so the added notes are accurate as worded.
- **Correction to carry:** None needed by the verifier. Note: whether the sealed envelope and opportunity hubs exist in code was not checked (section 3a).

##### -19
- **Doc:** claude/MCSA_Barriers_Audit_v1.md
- **Location:** line 3, end of the opening paragraph
- **Kind / severity:** stale / medium
- **Touches:** none
- **Current text:** **Proposals are not decisions.**
- **New text:** **Status (29 Oct): all seven fixes and all three G0 measures were adopted by the operator (see the box below and the canonical decisions, 29 Oct). Only the "another chance" rule still awaits the operator. Nothing here is built.**
- **Evidence:** canonical lines 862-874 ("Barrier fixes: all seven adopted"; "G0 measures: all three (operator)"; "another chance" proposal not decided).
- **Verifier's check:** The quote exists (Barriers line 3). Canonical 862-874: all seven fixes and all three G0 measures adopted; the 'another chance' rule is a proposal awaiting the operator (872). The doc's own box (lines 5-8) agrees. Nothing is built. The status line is redundant with the box but accurate.
- **Correction to carry:** None. The status line repeats the doc's own box (lines 5-8), but it is accurate.

##### -20
- **Doc:** claude/MCSA_Barriers_Audit_v1.md
- **Location:** Barriers table, Status column rows B1, B6, B8, B9, B10, B11, B12, B13
- **Kind / severity:** stale / medium
- **Touches:** none
- **Current text:** | B8 | **Few male professionals** | Sedibeng | — | **Gap.** He can't ask for a male pro |
- **New text:** Replace Status cells: B1 "**Fix adopted 29 Oct:** 'Is this normal?' cards (not built)"; B6 "**Fix adopted 29 Oct:** Finish what you start (not built; the 'another chance' rule awaits the operator)"; B8 "**Fix adopted 29 Oct:** 'I'd prefer a man' filter (not built)"; B9 "**Fix adopted 29 Oct:** Working with men module, owned by the clinical lead (not written)"; B10 "**Fix adopted 29 Oct:** idioms go into the 'Is this normal?' cards (not written)"; B11 "**Fix adopted 29 Oct:** drinking and drugs card plus directory entries (not built; numbers only after a human dial)"; B12 "**Fix adopted 29 Oct:** public page for the people who love him (not written)"; B13 "**Research adopted 29 Oct:** traditional healers and other spiritual and religious leaders as community partners (not started)".
- **Evidence:** canonical lines 863-870.
- **Verifier's check:** The quoted B8 row exists (line 37). Each new cell matches canonical 864-870: B1/B10 'Is this normal?' cards; B6 Finish what you start plus another chance pending (865, 872); B8 filter; B9 module owned by the clinical lead; B11 card plus directory, numbers only after a human dial; B12 public page; B13 widened to spiritual and religious leaders. The '(not built)', '(not written)' and '(not started)' tags are consistent with nothing being recorded as built.
- **Correction to carry:** None.

##### -21
- **Doc:** claude/MCSA_Barriers_Audit_v1.md
- **Location:** heading line 46 and item 7 line 53
- **Kind / severity:** stale / low
- **Touches:** none
- **Current text:** 7. **Traditional healers (B13):** keep parked, or research engaging them as community partners (labelled "Not a health professional", never on the crisis path).
- **New text:** Heading "## Proposals for the gaps (Claude; for the operator)" becomes "## Fixes for the gaps (adopted 29 Oct; build specs still to write)". Item 7 becomes: "7. **Traditional healers and other spiritual and religious leaders (B13):** research engaging them as community partners (operator, 29 Oct), labelled \"Not a health professional\", never on the crisis path."
- **Evidence:** canonical line 870: "include other kinds of spiritual and religious leaders as potential community partners".
- **Verifier's check:** The heading (line 46) and item 7 quote (line 53) exist. Canonical 863 says 'Barrier fixes: all seven adopted'. Line 870 widens item 7 to 'other kinds of spiritual and religious leaders', labelled 'Not a health professional', never on the crisis path. The new wording matches.
- **Correction to carry:** None.

##### -22
- **Doc:** claude/MCSA_Barriers_Audit_v1.md
- **Location:** heading line 55
- **Kind / severity:** stale / low
- **Touches:** none
- **Current text:** ## G0 measures (proposals; targets after the pilot baseline)
- **New text:** ## G0 measures (adopted 29 Oct; targets after the pilot baseline)
- **Evidence:** canonical line 874.
- **Verifier's check:** The heading quote exists (line 55). Canonical 874 says 'G0 measures: all three (operator)' with targets after the pilot baseline (718-719).
- **Correction to carry:** None.

##### -24
- **Doc:** claude/MCSA_Barriers_Audit_v1.md
- **Location:** item 3
- **Kind / severity:** gap / low
- **Touches:** decided (listed in the plan, section 9, as 'Claude changed this decision')
- **Current text:** 3. **"I'd prefer a man" (B8):** an optional filter when booking or asking an expert. Never on the crisis path, where the first person free claims him.
- **New text:** 3. **"I'd prefer a man" (B8):** an optional filter when booking or asking an expert. Never on the crisis path, where the first person free claims him. When he uses the filter, he sees the honest wait, and a one-tap "First pro free" choice sits beside it, so the filter never makes him wait without knowing. It never applies to "Talk to a human now".
- **Evidence:** Sedibeng (DOAJ, opened 30 Oct): "The scarcity of male healthcare professionals hinders open discussions."; evidence-base PDF appendix: no verified figure for the male share of SA psychologists; canonical line 465 ("Talk to a human now").
- **Verifier's check:** The quote exists (Barriers line 49). The Sedibeng quote is already recorded at Barriers line 21. The evidence-base OCR appendix (doc1 lines 402-403) confirms no verified male-psychologist share, and canonical 465 defines 'Talk to a human now'. The addition only guards the adopted filter (it adds no barrier) and keeps it off the crisis path. Wording note: 'First pro free' can be read as a price claim next to 'Free to you' (canonical 394). Prefer 'First pro available'. Booking times are not built yet (canonical 809), so 'the honest wait' depends on that work.
- **Correction to carry:** Say 'First pro available', not 'First pro free': 'free' can be read as a price claim next to 'Free to you' (canonical 394). 'The honest wait' depends on booking times, which are not built yet (canonical 809). This change touches a decision: see the plan, section 9.

##### -25
- **Doc:** claude/MCSA_Barriers_Audit_v1.md (and canonical lines 780/874)
- **Location:** G0 measures, second bullet
- **Kind / severity:** optimise / medium
- **Touches:** decided (listed in the plan, section 9, as 'Claude changed this decision')
- **Current text:** - **What nearly stopped you:** an optional one-tap question at his first booking ("What nearly stopped you?", picking from the barrier list). It also tells us which barriers matter most.
- **New text:** - **What nearly stopped you:** an optional one-tap question shown **after** his first booking is confirmed, never before it and never on the crisis path ("What nearly stopped you?", picking from the barrier list). It shares one skippable screen with the G5 question ("Is this your first time talking to a professional?"), so he answers both, or skips both, with one tap. It also tells us which barriers matter most.
- **Evidence:** canonical line 780 (G5 one-tap question at booking) and line 874 ("What nearly stopped you?" at first booking): two separate asks at the same moment; R17 no learning curve (line 686); G0 (line 857). Trade-off: answers arrive after booking rather than at it; nothing extra stands between him and the pro.
- **Verifier's check:** The quote exists (Barriers line 57). Canonical 780 (G5 one-tap question 'at booking') and 874 ('What nearly stopped you?' optional at first booking) are two asks at the same moment, and moving both after confirmation removes a possible step before the pro, in line with G0 (857) and R17 (686). The trade-off is stated, and touches='decided' is the right label because G5 is an operator decision. Wording fix: two questions cannot both be answered with one tap. Say 'skips both with one tap'.
- **Correction to carry:** Two questions cannot both be answered with one tap. Say 'he answers both, or skips both with one tap'. This change touches a decision (G5 is an operator decision): see the plan, section 9. The doc field also names canonical lines 780 and 874, which would need the same update.

##### -26
- **Doc:** claude/MCSA_Barriers_Audit_v1.md
- **Location:** new section after G0 measures
- **Kind / severity:** gap / medium
- **Touches:** none
- **Current text:** ## G0 measures (proposals; targets after the pilot baseline)
- **New text:**

    Add after the G0 measures section:
    ## Evidence still to check before building
    The 24 Oct rule applies: the evidence for each tool is checked before it's built. Not yet checked:
    - mental-health literacy and psychoeducation for men (for the "Is this normal?" cards), including idiom-based work in SA languages;
    - brief alcohol and drug interventions delivered digitally or by lay workers in South Africa (B11);
    - guides for partners and family of men at risk (B12);
    - men's stated preference for male clinicians and its effect on uptake (B8);
    - Seidler 2018 (men in psychological treatment), not read.
    The project's evidence-base PDF already holds SA figures on traditional-healer and religious-advisor use (Sorsdahl et al. 2009) and on men's substance use (Pengpid et al. 2017); their primary sources were not re-opened.

- **Evidence:** canonical line 336: "The evidence for each skill is checked before it's built."; Barriers Audit Limits ("Seidler's 2018 review ... wasn't read"); SA Suicide Sentiments.pdf §3.3 and §4.2 (OCR).
- **Verifier's check:** The anchor heading exists (line 55). Canonical 336 says 'The evidence for each skill is checked before it's built.' This extends it from tools to cards, which is reasonable since the cards live in Tools. The Barriers Limits (line 14) confirm Seidler 2018 was not read. OCR of SA Suicide Sentiments shows §3.3 'Pengpid, Peltzer & Ramlagan 2017' substance use and §4.2 'Sorsdahl et al. 2009' with traditional-healer and religious/spiritual-advisor figures. The note that the primary sources were not re-opened is honest. Limit: I grepped the OCR, I did not read it in full.
- **Correction to carry:** Canonical line 336 says 'skill', not 'tool'; the verifier found the extension to the 'Is this normal?' cards reasonable because the cards live in Tools. The verifier grepped the OCR text of the evidence-base PDF; it did not read it in full.

##### -27
- **Doc:** claude/MCSA_Barriers_Audit_v1.md
- **Location:** Limits, after the PubMed Central bullet
- **Kind / severity:** fix_error / low
- **Touches:** none
- **Current text:** - **PubMed Central pages were blocked** by a browser check.
- **New text:** Add a bullet: "- Yousaf et al. (2013) was read through a Healthy Male summary, not the paper. SASH sample sizes differ by paper: 4,315 in the barriers analysis (Bruwer et al. 2011, re-checked 30 Oct) and 4,351 in Herman et al. 2009 as cited by the project's evidence-base PDF; each is right for its own paper."
- **Evidence:** Barriers Audit Sources (healthymale.org.au summary link); ps.psychiatryonline.org abstract opened 30 Oct ("4,315 adult South Africans"); SA Suicide Sentiments.pdf §2.1 (n=4,351, Herman SAMJ 2009).
- **Verifier's check:** The quote exists (Barriers line 14). The Barriers sources (line 65) show Yousaf was read via the healthymale.org.au summary. ps.psychiatryonline.org did not open for me (permission request timed out). I verified instead at scholar.sun.ac.za/handle/10019.1/16707: authors 'Bruwer B., Sorsdahl K., Harrison J., Stein D.J., Williams D., Seedat S.', 2011, Psychiatric Services, '4,315 adult South Africans'. Evidence-base OCR doc1 line 92 reads 'SAMJ 2009 ... n=4,351' for Herman et al. Both figures are right for their own papers.
- **Correction to carry:** psychiatryonline did not open for the verifier. The 4,315 figure was confirmed at scholar.sun.ac.za/handle/10019.1/16707 (Bruwer et al. 2011, Psychiatric Services). Cite that page as the 30 Oct check. The 4,351 figure for Herman et al. 2009 comes only from the evidence-base PDF (section 3a).

##### -28
- **Doc:** claude/MCSA_CANONICAL_DECISIONS.md
- **Location:** 29 Oct — G0 section, line 859
- **Kind / severity:** harmonise / low
- **Touches:** none
- **Current text:** The 7 proposed fixes and the G0 measures are **awaiting the operator**.
- **New text:** The 7 proposed fixes and the G0 measures are **awaiting the operator**. *[Superseded the same day: all adopted; see "29 Oct — Barrier fixes, G0 measures and repo adoptions".]*
- **Evidence:** canonical line 862-874 ("Barrier fixes: all seven adopted"); the file's own convention of marking superseded lines in place (line 713).
- **Verifier's check:** The quote exists (canonical line 859), and lines 862-874 adopt all seven fixes and all three measures the same day. Line 713 documents the convention of marking superseded lines in place with notes only. This adds a note and changes no decision.
- **Correction to carry:** None.

##### -32
- **Doc:** claude/MCSA_Citation_Verification_v1.md
- **Location:** new section after the date line
- **Kind / severity:** stale / medium
- **Touches:** none
- **Current text:** **18 September 2026.** Every citation used across the MCSA documents, checked against its original source on the web.
- **New text:**

    Add after the opening paragraph:
    ## Status, 30 Oct 2026 (F2 review)
    - The Cipla label fix was applied on 22 Sep through `docs/extracted/overrides/crisis-lines.override.json` (CLAUDE.md appendix 8). The human re-dial is still pending.
    - **New:** the card's "SADAG WhatsApp" row carries the number that sadag.org lists as the "Cipla Mental Health" WhatsApp line (8AM–5PM). Treat it like the Cipla call line: correct the label through the override file after the operator checks it, and add it to the §12.4 list.
    - The number this doc records as SADAG's own "Mental Health Line" was not found on sadag.org on 30 Oct. That page lists a different SADAG number, labelled an office number and not a toll-free helpline. Re-check before using either anywhere.
    - The five research PDFs were read on 30 Oct (OCR plus page checks). Two are the same document. Their conflicts with current decisions are listed in `claude/NOTICE_Research_PDFs_v1.md`.

- **Evidence:** crisis-lines.override.json (one override, Cipla call line); CLAUDE.md appendix 8 ("corrected 22 Sep"); sadag.org via WebFetch 30 Oct; masked digit match against Loop3 .md line 54.
- **Verifier's check:** The quote exists (Citation Verification line 4). CLAUDE.md appendix 8 says the label was 'corrected 22 Sep from the operator's 18 Sep check, pending re-dial'. The override file has two entries for the Cipla call line (name and what). I re-checked sadag.org on 30 Oct: 'Cipla Mental Health' is listed under WhatsApp lines (8AM–5PM), and the last four digits match the card's WhatsApp row. The page has no 'SADAG Mental Health Line' entry. It does list a number under '8AM-8PM SADAG OFFICE NUMBER' whose last four differ from the number this doc records. Caveat: the 30 Oct check was the sadag.org home page, and the 18 Sep check was SADAG's emergency-numbers page. Say 'not found on the sadag.org home page'. 'Not a toll-free helpline' is inferred from the 'office number' label. The doc already says 'Re-check before using either'.
- **Correction to carry:** Say 'not found on the sadag.org home page' (the 18 Sep check used SADAG's emergency-numbers page; the 30 Oct check used the home page). 'Not a toll-free helpline' is inferred from the 'office number' label. The last bullet points to claude/NOTICE_Research_PDFs_v1.md, which would be created by -29; -29 was refuted (section 4), so drop that pointer or hold the bullet until a re-issued, verified notice exists.

##### -34
- **Doc:** claude/MCSA_Evidence_Engagement_Research_v1.md
- **Location:** Topic 4b citation
- **Kind / severity:** fix_error / low
- **Touches:** none
- **Current text:** Fincham G, Montero-Marin J, Strauss C, Cavanagh K (2023), with the authors in the order the repository page lists them.
- **New text:** Fincham GW, Strauss C, Montero-Marin J, Cavanagh K (2023). This order is as listed by PsyPost, a secondary news page, on 30 Oct; the repository page gave a different order, so check against nature.com before public use.
- **Evidence:** https://www.psypost.org/2023/02/breathwork-shows-promise-in-reducing-stress-anxiety-and-depression-according-to-new-meta-analysis-67636 (opened 30 Oct): "Guy William Fincham, Clara Strauss, Jesus Montero-Marin, and Kate Cavanagh".
- **Verifier's check:** The quote exists (line 124). I re-opened the PsyPost URL: 'authored by Guy William Fincham, Clara Strauss, Jesus Montero-Marin, and Kate Cavanagh'. The proposed text says this is a secondary order, that the repository page differed, and that it should be checked on nature.com before public use. Labelled honestly. Add the PsyPost URL to the doc's opened-sources list.
- **Correction to carry:** Add the PsyPost URL to the doc's list of opened sources.

##### -36
- **Doc:** claude/MCSA_CANONICAL_DECISIONS.md
- **Location:** 26 Oct — Staff wellbeing, line 599
- **Kind / severity:** fix_error / low
- **Touches:** none
- **Current text:** no forced or single-session debriefs (Cochrane; NICE NG116 says not to offer them).
- **New text:** no forced or single-session debriefs (Cochrane review; NICE NG116 as quoted by a secondary source, with the wording not yet checked on nice.org.uk).
- **Evidence:** Staff Wellbeing §3b: "Confidence: Medium until the wording is checked on nice.org.uk"; nice.org.uk/guidance/ng116/documents/evidence-review-14 opened 30 Oct did not contain the wording.
- **Verifier's check:** The quote exists (canonical line 599). Staff Wellbeing §3b says the NICE pages were 'Not opened' and 'Confidence: Medium until the wording is checked on nice.org.uk'. I opened nice.org.uk/guidance/ng116/documents/evidence-review-14 on 30 Oct. It is a June 2018 draft evidence review: it lists psychologically-focused debriefing as an intervention in scope but has no 'do not offer' wording in the fetched excerpt, which was cut off before the debriefing evidence. The rewording is accurate. It only changes a citation note, not the decision, so touches=none is right.
- **Correction to carry:** None.

#### 3. Unconfirmed

##### 3a. Uncertain change (not used in the plan)

###### -16
- **Doc:** claude/MCSA_Consumer_Context_v1.md
- **Location:** §6.2 step 6 Handle
- **Kind / severity / touches:** stale / medium / none
- **Current text:** - **The account is created at this step.** Nothing is stored on the server before it, so a man who drops out leaves no trace.
- **Proposed text:** - **The account is asked for only when he posts, books or joins a crew (24 Oct).** Nothing is stored on the server before it, so a man who only looks around leaves no trace.
- **Evidence:** canonical line 185: "The account is asked for only when he posts, books or joins a crew".
- **Why uncertain:** The quote exists (line 197), and the main fact is right: canonical 185 says the account is asked for only when he posts, books or joins a crew. I could not check the new claim 'a man who only looks around leaves no trace'. The adopted G0 measure 'The path to a person: drop-off at each step from first open' (canonical 874; Barriers line 56) implies recording events before any account exists. I did not trace whether the build stores any pre-account event server-side. Confirm with the analytics design, or reword to 'nothing linked to him is stored'.

##### 3b. Unverified review notes (stated, not guessed)

- SASH dropout: abstract says 20%; results reportedly show 54% by sector. Not resolved without the full text.
- Masemola et al. 2022 total sample of 19 is inferred from 13 = 68.4%; the repository page does not state it.
- Herman et al. 2009 SASH n = 4,351 comes only from the project's evidence-base PDF, not re-opened at source.
- sadag.org labels and hours (Cipla Mental Health WhatsApp line 8AM-5PM; the SADAG office number 'not a toll-free helpline') come from a WebFetch small-model summary. A person must confirm before any label changes.
- Whether the WhatsApp line is run 'via SADAG' for Cipla (the proposed label wording mirrors the existing override and needs the operator).
- NICE NG116 'do not offer psychologically-focused debriefing' wording: still not seen on nice.org.uk.
- Willems et al. 2020 DOI: RePEc shows no DOI.
- Fincham et al. 2023 author order comes from a secondary news page (PsyPost).
- Data Collection PDF: the Information Regulator fines (2023, 2024) and the scope of the March 2026 health-information regulations were not re-checked.
- All other figures in the five research PDFs were not re-checked against primary sources.
- Consumer Context claims not checked against code: 'only a handful of strings can switch language', 'professional content mixed in at fixed intervals', 'no professional is actively alerted', restorative-ban details, sealed envelope and opportunity hubs status.
- Whether 'youth help' is defined in some document outside the corpus (none found in the corpus).
- Whether the laptop's CLAUDE.md matches repo_st5's CLAUDE.md.
- OCR fidelity: the PDF text was machine-read (tesseract). Only pages p3-01, p4-08 and p5-01 were checked against page images.

##### 3c. Findings that appear only inside refutation notes

The verifier re-checked these at source while refuting a change, but none has its own verified change, so the plan does not use them. They are kept visible because several are safety matters; each needs a fresh, verified change.

- tools/gen-crisis-card.mjs (lines 26-32) copies the GBV row number from docs/converted/MCSA-Master-Decision-Record.md, not from crisis-lines.json. The card shows all numbers now, before any re-dial ('Not yet checked by phone'). Any sentence saying crisis numbers come only from crisis-lines.json is therefore false (from -02 and -03).
- CLAUDE.md §0 rule 1 allows numbers 'copied from a /docs file', while /docs research notes carry wrong labels: the verifier confirmed the Retention PDF (p.1) pairs SADAG with the Cipla SMS line, matched by last four digits. The fix touches LOCKED-adjacent wording, so it is an operator stop under §12.5 (from -03).
- Inserting anything near the top of docs/ManCaveSA-Loop3-Existing-Solutions.md shifts line numbers cited by config/directory-sources.v0.json, BUILD_LEDGER.md:308 and docs/gbv/G0-reconcile.md:26 (from -02).
- 'A mood tap alone is never treated as the highest tier' is still true and safety-relevant (config/triage.v0.json:32); any rewrite of Consumer Context §7.2 must keep it (from -13).
- The rally author-consent step is not built: src/lib/server/rally.ts and BUILD_LEDGER L44 show a brother's ask then a moderator decision (from -14).
- The claude.ai project holds no copy of docs/ManCaveSA-Loop3-Existing-Solutions.md; removing 'MCSA Existing Solutions 1.pdf' would leave the project with none (from -31).
- No document records a Consumer Context v2 being prepared (from -04).

#### 4. Refuted (not used)

- -02 (repo docs/ManCaveSA-Loop3-Existing-Solutions.md): Loop3 banner below line 1 would shift line numbers that three files cite, and its provenance sentence was false (the GBV row comes from the MDR; numbers show before any re-dial).
- -03 (repo CLAUDE.md): CLAUDE.md rule-1 sentence contradicted the operator-approved GBV row source and restated a LOCKED §2 rule; it is an operator stop, not touches=decided.
- -04 (claude/MCSA_Consumer_Context_v1.md): Consumer Context banner said 'a v2 is being prepared' with no source, ignored the two existing correction notices, and called Man Power stale when it is missing.
- -06 (claude/MCSA_Consumer_Context_v1.md): Promise 6 added 'He can still see it', which rests only on an undecided, clinician-unsigned draft notice, inside a section of locked promises.
- -08 (claude/MCSA_CANONICAL_DECISIONS.md (mirror in Consumer Context §10)): Youth-help definition called the numbers 'verified' (none are re-dialled yet), stated a POPIA legal conclusion as fact, and put a proposal in the decided Members list.
- -10 (claude/MCSA_Consumer_Context_v1.md): Glossary rewrite placed Firesides in the Majita tab and a 'privacy centre' in Settings with no source, and dropped the inbox, saved items and map.
- -12 (claude/MCSA_Consumer_Context_v1.md): 'Staff reach him only through the ask-first notice' is too strong: pros also reach him inside bookings, care threads and Ask-an-expert answers.
- -13 (claude/MCSA_Consumer_Context_v1.md): Mood-ring rewrite deleted 'a mood tap alone is never treated as the highest tier', which is still true and safety-relevant, and left out his safety plan.
- -14 (claude/MCSA_Consumer_Context_v1.md): Rally consent status cited Fix Register F12, which records a doc update, not a code status; cite BUILD_LEDGER L44 and src/lib/server/rally.ts instead.
- -15 (claude/MCSA_Consumer_Context_v1.md): Recognition promise left out the operator's opt-in rule for 'most likely to' awards, and left the stale 'never miss twice' line in place.
- -18 (claude/MCSA_Consumer_Context_v1.md): New OPEN item rested on a wrong premise (a man who declines the consent is not scanned, so nothing is held) and was mislabelled touches=decided.
- -23 (claude/MCSA_Barriers_Audit_v1.md (and canonical 29 Oct barrier section)): Funding rule for Finish what you start moved the overflow cost onto the general pool that serves men with no sponsor code, for a collision that is only hypothetical; a simpler option exists.
- -29 (claude/NOTICE_Research_PDFs_v1.md (new)): Research-PDF notice presented the undecided youth-help proposal as settled and made a blanket 'consistent with current decisions' claim with no check shown.
- -30 (repo docs/research-text/ (new folder)): Putting OCR text under repo docs/ would make error-laden OCR a citable source under CLAUDE.md rule 1, risks missing garbled crisis numbers, and adds a tool that may need §12.3 approval.
- -31 (MSCA Secondary Market Research.pdf; MCSA Existing Solutions 1.pdf): Removing the Existing Solutions PDF would leave the claude.ai project with no copy of the Loop3 .md; removing the duplicate evidence-base PDF alone is fine.
- -33 (claude/MCSA_Evidence_Engagement_Research_v1.md): Engagement used-by header cited a canonical section that does not cite this doc, and misattributed the 29 Oct Spider 2.0 re-sourcing (that was the Foundations doc).
- -35 (claude/MCSA_Evidence_Staff_Wellbeing_v1.md): Staff-wellbeing transfer note overstated the LOCKED media rule: it covers men's posts and messages, not lesson video, Indaba video, the podcast or avatar images.

#### 5. Files not fully read

- /home/claude/corpus/repo_st5/tools/gen-crisis-card.mjs: lines 1-80 and the size-budget lines only; enough to see its dependency on the Loop3 doc
- /home/claude/corpus/project/claude__MCSA_Fix_Register_v1.md: lines 1-30 plus grep for Consumer/Citation, to avoid duplicating F4/F6/F7/F11/F17
- Also partly read, per the group report: the five research PDFs were read by OCR, with only three pages checked against images. Per the verifier: the Engagement evidence doc (-33 note) and the Staff Wellbeing doc (-35 note) were read by headings and grep hits, not in full; the evidence-base PDF OCR was grepped for -26, not read in full.


## W2. Wave 2 (30 Oct): business side — competition, funding, revenue, running costs, company and legal, website

**Source:** `/home/claude/rev/w2_inputs.json` (written verbatim from the workflow input; it holds the full current quote, proposed text and evidence for every change below) and the cluster reports `/home/claude/rev/clusters/G1_competition_and_funding.md` and `/home/claude/rev/clusters/G2_revenue_costs_legal_web.md` (both read in full).

**What "applied" means here:** a verified change is written into `MCSA_Master_Plan_v1.md` (§9.w2, §11.w2, §12) as the plan's statement of fact. **No project doc, repo file or laptop file was changed**; changing the source docs is a separate step. Changes touching decided items are proposals only. Nothing LOCKED was changed. (31 Oct: G1-26 and G2-20 are now marked touches=LOCKED as flags only; see "Correction (31 Oct)" at the end.) No phone number appears in this register.

**Counts:** resources 35 (G1 18, G2 17). Verified changes 57 (G1 37, G2 20). Refuted 25 (G1 16, G2 9). Uncertain 0.
**ID gaps (w2 review):** G1 IDs run to G1-57, but G1-11, G1-12, G1-15 and G1-30 are in neither list. They appear nowhere in `w2_inputs.json` or in the G1 report (its §4 goes from G1-10 to G1-13, from G1-14 to G1-16, and from G1-29 to G1-31). Why they were never issued is **not recorded**. G2 IDs 01–29 are all accounted for.
**Corrections from the w2 review:** the proposed texts of G1-21, G1-23, G1-26, G1-28, G1-49, G1-55, G2-14 and G2-20 in `w2_inputs.json` carry defects. When applying them, use the corrected wording in the Review log (w2) at the end, not the `w2_inputs.json` text. The plan already uses the corrected wording. **31 Oct:** for G1-26 and G2-20, use the wording in "Correction (31 Oct)" at the end of this register; it replaces the Review log (w2) wording for those two.

### W2.1 Resources

| # | Cluster | Resource | Verdict | Why |
|---|---|---|---|---|
| 1 | G1 | `2026 SA MedTech Innovation Challenge: Strategic Entry Brief for a Mens Mental-Health Platform.md` | retire | History. Its unknowns (tracks, criteria, T&Cs) are answered by MCSA_MedTech_Guidelines_Verified_v1 and MCSA_Competition_TandCs_Verified_v1; its strategy is replaced by MCSA_Competition_Evaluation_v1 and the canonical AI line. Keep unchanged behind its (revised) notice. |
| 2 | G1 | `claude/SUPERSEDED_NOTICE_Strategic_Entry_Brief.md` | revise | Misses the hybrid-ML recommendation vs the canonical AI line, four stores vs six, in-country hosting not chosen, and the enquiries route/administrator (G1-16). |
| 3 | G1 | `MCSA_Competition_Audit_v1.md` | retire | History; replaced by MCSA_Competition_Evaluation_v1 and the canonical decisions. Keep behind its (revised) notice. |
| 4 | G1 | `claude/SUPERSEDED_NOTICE_MCSA_Competition_Audit_v1.md` | revise | Misses the §B eligibility route, the §C 'three algorithmic components', §J four stores, and unbuilt matching instrumentation (G1-17). |
| 5 | G1 | `claude/MCSA_Competition_Evaluation_v1.md` | revise | Track stated as fact though canonical says OPEN; 'Deploy the demo' and the pep-talk showcase are stale; 'five browser engines' is wrong; no dated status block (G1-01..05). Should become the single live competition doc (Win Plan merged in). |
| 6 | G1 | `claude/MCSA_Competition_TandCs_Verified_v1.md` | revise | Sound transcription; add a dated status line under 'Still unknown' (G1-45). |
| 7 | G1 | `claude/MCSA_MedTech_Guidelines_Verified_v1.md` | revise | 'T&Cs not seen' and both open questions are stale (G1-43, G1-44). |
| 8 | G1 | `claude/MCSA_Win_Plan_v1.md` | merge into claude/MCSA_Competition_Evaluation_v1.md (as v2: competition plan and status) | Overlaps the Evaluation; its thesis, demo and build order contradict later canonical decisions (G1-06..10). One competition doc stops drift. |
| 9 | G1 | `claude/MCSA_SWOT_v1.md` | revise | 'five-browser CI' wrong; weaknesses omit two built features that contradict decisions (G1-13, G1-14). |
| 10 | G1 | `claude/MCSA_TIA_PreSeed_Money_Draft_v1.md` | retire | Superseded by v6 for planning, but keep unchanged: it (draft v3, R652,394) may be the budget TIA actually holds (submission was before v4). Notice revised (G1-18). |
| 11 | G1 | `claude/SUPERSEDED_NOTICE_MCSA_TIA_PreSeed_Money_Draft_v1.md` | revise | Points to v4, itself superseded; silent on which draft was submitted (G1-18). |
| 12 | G1 | `claude/MCSA_TIA_PreSeed_Money_Draft_v4.md` | retire | Superseded by v5 then v6; has no notice (G1-19). |
| 13 | G1 | `claude/MCSA_TIA_PreSeed_Money_Draft_v5.md` | retire | Superseded by v6; has no notice; its activity table still names removed work (G1-20, G1-27). |
| 14 | G1 | `claude/MCSA_TIA_PreSeed_Money_Draft_v6.md` | revise | Current budget, arithmetic exact; but 'dearest'/'a third' wording errors, no form text for Table 3/3.1a, no ethics-approval gate or on-call cost for the pilot, TTS conflicts with native-speaker recordings, Route 2 conflicts with the operator's instruction (G1-21..29). |
| 15 | G1 | `claude/MCSA_Invention_Disclosure_Answers_v1.md` | revise | Filing is on hold (inventorship OPEN), so fix now: five stores (six), hosting in SA (none chosen), empty-balance claim, matching 'instrumented', stale not-yet-done list, inventorship answer (G1-31..40). |
| 16 | G1 | `claude/MCSA_Arc_VoiceNote_FactCheck_v1.md` | revise | Fact-check and scorecard recompute; lessons 2 and 8 describe AI features later switched off (G1-41, G1-42). |
| 17 | G1 | `repo docs/submission/DEMO_SCRIPT.md` | revise | Timings add to 9 min 45 s not 6; shows member-to-expert DMs and the moderator AI against 19 Oct decisions; no caveat for the card's 'Numbers checked 4 September 2026'; predates the 26 Oct demo structure (G1-46..50). |
| 18 | G1 | `repo docs/submission/HONESTY_REPORT.md` | revise | Header still 22 Sep / L1-L35 (ledger at L88); 'five engines'; moderator AI not reconciled with 19 Oct; known-false lines (NPC, 're-checked. All current') missing; hosting stance; stale bundle figure (G1-51..56). |
| 19 | G2 | `MCSA-Revenue-Strategy.docx` | retire | Superseded in part; old name, unsupported SDL figure. Keep as history behind its notice (change 09); current use replaced by the canonical Business section plus proposed claude/MCSA_Business_Model_v1.md (change 14). |
| 20 | G2 | `claude/SUPERSEDED_NOTICE_MCSA-Revenue-Strategy.md` | revise | Missing no-ads, k>=10 answer, brother's fund, 'Coming soon' extras, measures, unchecked competitor figures (09). |
| 21 | G2 | `MCSA-Business-Audit.docx` | retire | Pre-build audit; Netlify, megaprompt, load-shedding, north-star statements stale. Keep as history behind notice (10, 11). |
| 22 | G2 | `claude/SUPERSEDED_NOTICE_MCSA-Business-Audit.md` | revise | Generalises 'round to 5' wrongly; misses several stale items (10, 11). |
| 23 | G2 | `MCSA-Risk-Mitigation-Action-Plan-v2.docx` | retire | Replaced by MCSA_Backend_Security_Safety_Spec_v1.md and BUILD_LEDGER.md; hosting and CDN items stale (12). |
| 24 | G2 | `claude/SUPERSEDED_NOTICE_MCSA-Risk-Mitigation-Action-Plan-v2.md` | revise | Add hosting, CDN, tier-name clash, five-language crisis screens (12). |
| 25 | G2 | `claude/MCSA_Running_Costs_and_ManPower_v1.md` | revise | Ballpark not reproducible; stale Man Power body; pros' AI line not marked off; avatar prices stale; hosting basis differs from TIA v6; adopted tools and people costs uncosted (01-08). |
| 26 | G2 | `claude/MCSA_MOI_SIGNING_v1.md` | revise | No DRAFT/not-legal-advice header despite 'signing copy' (21); crisis clause vs LOCKED wording and voice input (22). |
| 27 | G2 | `claude/MCSA_Shareholders_Agreement_DRAFT_v1.md` | revise | Director summary still wrong (F13 flagged, unfixed) (23); crisis clause (24); business scope too narrow (25). |
| 28 | G2 | `claude/MCSA_Founders_IP_Assignment_DRAFT_v1.md` | revise | Schedule 1 evidence stale (26, 27); clause 1.2 scope to align with 25. |
| 29 | G2 | `claude/MCSA_Background_IP_Record_DRAFT_v1.md` | revise | Timeline stops at 5 Oct (28); creator line stays on hold (inventorship OPEN). |
| 30 | G2 | `claude/MCSA_Website_Copy_v2.md` | retire | Superseded by the live Claude Doc 'MCSA Website Copy'; keep notice. |
| 31 | G2 | `claude/SUPERSEDED_NOTICE_MCSA_Website_Copy_v2.md` | revise | Its 'Community / Better Me / Crisis numbers' claim does not match the live doc or canonical menu (15). |
| 32 | G2 | `claude/CORRECTION_NOTICE_remaining_docs.md` | revise | Types two emergency numbers (17); grootman awards and F14 rows stale (18, 19). |
| 33 | G2 | `claude/CORRECTION_NOTICE_F13_legal_business.md` | revise | TIA row points at v4; v6 supersedes it (20). |
| 34 | G2 | `claude/CORRECTION_NOTICE_F7_overclaims.md` | keep | Its 'pitch only what is built' list verified in code: six schemas, AES-256-GCM in crypto.ts, passkeys.ts, hash-chained audit (ledger LF3). |
| 35 | G2 | `MCSARevenueRoadmap 1.png` | retire | Old name and palette; revenue lines not in canonical; keep as history with a new notice (13). |

### W2.2 Verified changes (written into the Master Plan; not applied to the source docs)

| ID | Doc | Location | Kind · severity | Touches | In the plan | Evidence (as verified) |
|---|---|---|---|---|---|---|
| G1-01 | `claude/MCSA_Competition_Evaluation_v1.md` | Header line 'Entry:' | contradiction · medium | none | §12.2 | claude__MCSA_CANONICAL_DECISIONS.md line 76: "**Track: OPEN.** The operator is checking which track was submitted as primary." and line 9: "the pitch treats Track 2 (AI-Enabled Care & Triage) and Track 3 (Secure Workflow & Referral) as equals" |
| G1-02 | `claude/MCSA_Competition_Evaluation_v1.md` | §5 item 4 | stale · medium | none | §12.2 | Canonical line 59: "**Cash:** none right now. No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop." CLAUDE.md §12 item 2: "Before any deployment or any paid/cloud resource creation." |
| G1-03 | `claude/MCSA_Competition_Evaluation_v1.md` | §6, first bullet | stale · high | none | §12.2, §11.w2 item 1 | Canonical line 67: "**Pep talk after check-in: dropped.**"; line 80: "**Moderator AI: none for now**"; line 326: "stay on the roadmap, **off until legally cleared**. Not built now."; line 691: "Research plain-English query AI showcase: parked"; line 14: "**Demo:** synthetic data only; avatars pre-made; AI spend $0." Guidelines Verified, readiness item 7. |
| G1-04 | `claude/MCSA_Competition_Evaluation_v1.md` | §3 table, Technical robustness row | fix_error · low | none | §12.2 | repo docs/submission/HONESTY_REPORT.md §1 item 7: "Chromium, Firefox and WebKit (Safari's engine) on desktop, plus Pixel 7 and iPhone 15 *emulation*" and "Emulation is not a phone: it is the engine at a phone's size" |
| G1-05 | `claude/MCSA_Competition_Evaluation_v1.md` | End of 'Limitations first' (new section after it) | gap · medium | none | §12.2 | MCSA_Competition_TandCs_Verified_v1.md: s14.4 "between 2 – 4 December 2026 at the CSIR ICC"; s10.7/s10.12 14-day deadlines; canonical line 585 "Competition demo: one perfect path per role (about 5 screens each, plus the help path), plus showing how MCSA handles failures". No s4.7 answer found in canonical (grep). |
| G1-13 | `claude/MCSA_SWOT_v1.md` | Strengths, sixth bullet | fix_error · low | none | §12.2 | HONESTY_REPORT §1 item 7 (Chromium, Firefox, WebKit plus Pixel 7 and iPhone 15 emulation). |
| G1-16 | `claude/SUPERSEDED_NOTICE_Strategic_Entry_Brief.md` | 'Outdated in this doc' list, after the last bullet | stale · medium | none | §12.2 | Canonical lines 12, 80, 84 ("Data stores: six, verified in code"), 59; MCSA_Competition_TandCs_Verified_v1.md "Administered by the CSIR … funded by the DSTI", "Enquiries: info@satechchallenge.co.za", s1 partner list. |
| G1-18 | `claude/SUPERSEDED_NOTICE_MCSA_TIA_PreSeed_Money_Draft_v1.md` | 'Outdated in this doc', first bullet | stale · medium | none | §12.3 | v4 limitation 1: "The application was already submitted."; v5 limitation 1: "the application was submitted before v4.1 existed"; v1 file header "draft v3, 28 Sept 2026". (Project memory, user data: TIA application "submitted by 29 Sep 2026".) |
| G1-19 | `claude/MCSA_TIA_PreSeed_Money_Draft_v4.md` | New file: claude/SUPERSEDED_NOTICE_MCSA_TIA_PreSeed_Money_Draft_v4.md | stale · low | none | §12.3 | v5 header "Supersedes draft v4.1"; v6 header "Supersedes v5" and operator instruction (22 Oct); no SUPERSEDED_NOTICE for v4 in the project doc list. |
| G1-21 | `claude/MCSA_TIA_PreSeed_Money_Draft_v6.md` | §B, paragraph after the image table | fix_error · low | none | §12.3 | v6 §B table rows: "FLUX.2 [max] \| $0.07" and "OpenAI `gpt-image-1.5`, High \| $0.133". Recomputed: (0.067−0.009)×5,000 = $290; (0.133−0.009)×5,000 = $620; ×16.4796. |
| G1-22 | `claude/MCSA_TIA_PreSeed_Money_Draft_v6.md` | §B, same paragraph, last sentence | fix_error · low | none | §12.3 | Recomputed 0.0336 ÷ 0.067 = 0.50 and 0.0168 ÷ 0.067 = 0.25; canonical line 22 "cheapest model that fits the house style, after the lawyer checks s72". |
| G1-23 | `claude/MCSA_TIA_PreSeed_Money_Draft_v6.md` | Limitation 5, last sentence | fix_error · low | none | §12.3 | v6 §B table (FLUX.2 [max] $0.07; gpt-image-1.5 High $0.133). |
| G1-24 | `claude/MCSA_TIA_PreSeed_Money_Draft_v6.md` | §E M4 line items, image API line | fix_error · low | none | §12.3 | Same as G1-21. |
| G1-26 | `claude/MCSA_TIA_PreSeed_Money_Draft_v6.md` | §E 'M3 — R111,909 (unchanged)' heading; and §G Still excluded | safety · high | **LOCKED (flag only; corrected 31 Oct: every card line dialled by a person before launch; use the wording in "Correction (31 Oct)")** | §12.3, §11.w2 items 10 and 26 | Canonical line 64 "An ethics committee approves before any study starts"; line 130 "Live on-call starts only with a **named clinician** and **ethics approval**"; line 53 "**Pay (operator, 19 Oct): 'All paid'**"; v5 M0 deliverable "ethics application submitted" (not approval); v5 M3 deliverable "time to reach a human". |
| G1-28 | `claude/MCSA_TIA_PreSeed_Money_Draft_v6.md` | §A, Route 2 bullet | contradiction · medium | none | §12.3, §11.w2 item 9 | v6 'Operator instruction (22 Oct)': "list the contingency honestly after recalculation rather than padding back to R1,000,000". |
| G1-31 | `claude/MCSA_Invention_Disclosure_Answers_v1.md` | Advantages, 'Privacy is architectural' paragraph, first sentence | fix_error · medium | none | §12.3 | db/migrations/0001_stores.sql (operational, clinical, analytics, audit, channel) and 0011_monitor.sql (monitor); canonical line 84 "Data stores: six, verified in code". |
| G1-32 | `claude/MCSA_Invention_Disclosure_Answers_v1.md` | Advantages, same paragraph | fix_error · high | none | §12.3 | Canonical line 59 "No paid hosting chosen; Fly.io has no free tier; the demo runs from the laptop"; HONESTY_REPORT §7 "Nothing has been deployed". |
| G1-33 | `claude/MCSA_Invention_Disclosure_Answers_v1.md` | Advantages, 'It works when nothing else does' | fix_error · medium | none | §12.3 | MCSA_Competition_Evaluation_v1 §4: "'none works on an empty prepaid balance' (invention disclosure): zero-rating isn't in place, and 0800 calls have been charged on at least one network"; HONESTY_REPORT §1 item 3: no number has been dialled. |
| G1-35 | `claude/MCSA_Invention_Disclosure_Answers_v1.md` | 'Who did what in the development of the innovation?' | contradiction · high | none | §12.3 | Canonical line 73: "**Inventorship: OPEN.** The operator is checking with the partner; the CPUT filing wording is on hold." |
| G1-37 | `claude/MCSA_Invention_Disclosure_Answers_v1.md` | Advantages, privacy paragraph, WhatsApp sentence | fix_error · low | none | §12.3 | HONESTY_REPORT §2: "WhatsApp front door \| NOT BUILT \| The channel store exists with a test proving it can never hold a foreign key". |
| G1-38 | `claude/MCSA_Invention_Disclosure_Answers_v1.md` | Future plans, last part of the 'Next twelve months' sentence | contradiction · low | none | §12.3 | Canonical line 69: "**Men can pay for optional extras** (premium courses, ebooks). Everything else in the app is free to him, including professional sessions (sponsor-funded). **Never paywalled:** help, crisis content, the Firesides, basic lessons." |
| G1-39 | `claude/MCSA_Invention_Disclosure_Answers_v1.md` | Existing solutions, closing paragraph | fix_error · low | none | §12.3 | MCSA_SWOT_v1 Limitations: "'not seen' … is not a claim that they lack the feature"; an absolute 'none' about competitors cannot be evidenced. |
| G1-40 | `claude/MCSA_Invention_Disclosure_Answers_v1.md` | Header version line | stale · low | none | §12.3 | Canonical line 73; BUILD_LEDGER.md last entry L88 (17 Oct). |
| G1-41 | `claude/MCSA_Arc_VoiceNote_FactCheck_v1.md` | Lessons table, row 8, 'How it applies to MCSA' cell | stale · low | none | §12.2 | Canonical lines 80, 889, 892. |
| G1-42 | `claude/MCSA_Arc_VoiceNote_FactCheck_v1.md` | Lessons table, row 2, 'How it applies to MCSA' cell | stale · low | none | §12.2 | Canonical line 326: "off until legally cleared. Not built now."; line 14 "AI spend $0". |
| G1-45 | `claude/MCSA_Competition_TandCs_Verified_v1.md` | 'Still unknown' heading | stale · low | none | §12.2 | No s4.7 or shortlist answer in claude__MCSA_CANONICAL_DECISIONS.md (read in full); Competition Evaluation §1 "it's still open". |
| G1-46 | `repo docs/submission/DEMO_SCRIPT.md` | Title line | fix_error · medium | none | §12.2 | Section timings in the script: 60 + 90 + 60 + 60 + 90 + 60 + 45 + 90 + 30 = 585 s = 9 min 45 s (recomputed). Canonical line 585. |
| G1-47 | `repo docs/submission/DEMO_SCRIPT.md` | §5d, the 'Inbox' sentence | contradiction · high | none | §12.2 | Canonical line 46: "**No open DMs from men to pros.** Men use one 'Ask an expert' question or a booking."; src/lib/server/dm.ts:8 "who may open a thread: a MEMBER with a verified EXPERT (expert-first". The script's own line "that decision is still open in the Decision Record" is stale for the same reason. |
| G1-48 | `repo docs/submission/DEMO_SCRIPT.md` | 'Do not claim', moderator assistant bullet, last sentence | contradiction · medium | none | §12.2 | Canonical line 80: "**Moderator AI: none for now** (no cash, no resources). Rules only"; ledger L75 "`AI_MODE` is `off` (the default everywhere". |
| G1-49 | `repo docs/submission/DEMO_SCRIPT.md` | §1 step 4 | safety · medium | none | §12.2 | static/help-card.html:90 "Numbers checked 4 September 2026."; HONESTY_REPORT §1 item 3: "that check cannot be evidenced (the document it cites is missing)"; canonical line 468: undialled numbers "labelled 'not yet checked'". |
| G1-50 | `repo docs/submission/DEMO_SCRIPT.md` | 'Do not claim', first bullet | gap · medium | none | §12.2 | src/lib/mockup/logic.js:388 "Our hosting is in South Africa" and :389 "We keep data for 12 months after your last visit, then delete it."; Phone.svelte:77 "Men's Conference SA NPC"; logic.js:330; canonical lines 153 and 163; Competition Evaluation §4 on 0800 charging. |
| G1-52 | `repo docs/submission/HONESTY_REPORT.md` | §1 item 7 | fix_error · low | none | §12.2 | The sentence itself lists three engines; Pixel 7 emulation runs Chromium and iPhone 15 emulation runs WebKit. |
| G1-53 | `repo docs/submission/HONESTY_REPORT.md` | §9 opening paragraph | contradiction · medium | none | §12.2 | Canonical line 80; ledger L75 gate description. |
| G1-54 | `repo docs/submission/HONESTY_REPORT.md` | §1, after item 8 | gap · medium | none | §12.2 | Phone.svelte:77; logic.js:330 (no override in wire.js: grep finds the string only in logic.js); dm.ts:8; canonical lines 46, 153, 163. |
| G1-55 | `repo docs/submission/HONESTY_REPORT.md` | §7 heading | stale · low | none | §12.2 | Canonical line 59. |
| G1-56 | `repo docs/submission/HONESTY_REPORT.md` | §3 Audits bullet | stale · low | none | §12.2 | BUILD_LEDGER.md line 272 "bundle-budget PASS (client JS 86.8 KB gz of 300)" (later than line 143's 74.1 KB); static/help-card.html measured 5,732 bytes raw, 1,494 bytes gzip. |
| G1-57 | `claude/MCSA_CANONICAL_DECISIONS.md` | Identity and story, 'Story beats' line | contradiction · low | decided (proposal only; not applied) | §9.w2, §11.w2 item 2 | Canonical line 691: "Research plain-English query AI showcase: parked until after the competition."; `src/routes` holds api, directory, expert, help, mfa, moderate, recover, review, signin, verify (no research route). |
| G2-01 | `claude/MCSA_Running_Costs_and_ManPower_v1.md` | §1, 'Ballpark for the tech at 1,000 men' line | fix_error · medium | none | §12.4 | Recomputed from the doc's own table: 9.59+10.21+0.60=20.40; 9.59+38+0.60=48.19. Same doc: moderator AI 'NOT USED for now'; 'Laya (roadmap only)'. With both added the range is ~$34-$70, so $25-$60 matches no combination. |
| G2-02 | `claude/MCSA_Running_Costs_and_ManPower_v1.md` | §3 whole section (under the 'Superseded 29 Oct' note) | stale · medium | none | §12.4 | Canonical lines 501-505, 556 ('10 for a confirmed real-life action and 5 each ... most he can earn is 25 a day'), 845-853 ('let man power do nothing but contribute to the fireside challenges'; 'Gone: spending ... discount codes; its rand value'). Doc §3 still lists 'A weekly earning cap' and 'Partners later (data bundles, retailers): they fund rewards'. |
| G2-03 | `claude/MCSA_Running_Costs_and_ManPower_v1.md` | §5 Operator decisions, first bullet | stale · low | none | §12.4 | Canonical line 499: 'Supersedes the 24 Oct individual Man Power model'; line 847 earning = 'the four kinds and points of 25 Oct'. |
| G2-04 | `claude/MCSA_Running_Costs_and_ManPower_v1.md` | §1 table, row 'Course-outline drafting for pros' | contradiction · medium | none | §12.4 | Canonical line 12: AI 'stays off until it's legally cleared'; line 326: 'AI features already designed ... stay on the roadmap, off until legally cleared. Not built now.' |
| G2-05 | `claude/MCSA_Running_Costs_and_ManPower_v1.md` | §1 'One-off per new man: the generated avatar' bullets | stale · low | none | §12.4 | claude/MCSA_TIA_PreSeed_Money_Draft_v6.md §B: 'Gemini Nano Banana 2.1, 1K \| $0.0336 ($0.0168 batch)'; 'FLUX.2 [klein] 4B ... $0.014'; gpt-image-1.5 'the page labels the model deprecated'. 2,200x0.0336=73.92; x0.0168=36.96; x0.014=30.80. |
| G2-06 | `claude/MCSA_Running_Costs_and_ManPower_v1.md` | §1, new line under the table | contradiction · low | none | §12.4, §11.w2 item 15 | TIA v6 M4: 'hosting, Fly.io Johannesburg: app machine $12.66 + Managed Postgres Basic $38 + 10 GB storage $2.80 = $53.46/month' and 'second app machine ... $12.66/month'. 53.46+12.66=66.12. |
| G2-08 | `claude/MCSA_Running_Costs_and_ManPower_v1.md` | New §7 after §6 | gap · high | none | §12.4, §11.w2 item 16 | Canonical 52-53 ('All paid'; 'OPEN: how this is funded while there's no cash (Fix Register Q-D3)'), 116 (pro pay), 127, 132, 594-598, 719. MCSA-Business-Audit.docx: human-ops cost 'currently unquantified, and quantifying it is the highest-value piece of analysis not yet done'. |
| G2-12 | `claude/SUPERSEDED_NOTICE_MCSA-Risk-Mitigation-Action-Plan-v2.md` | Add after the last bullet | stale · medium | none | §12.1 | Canonical 59, 485 ('Crisis screens ... ship in all five languages at launch, after native review'); CLAUDE.md line 45 'never ship the mock-up's runtime, its CDN references'; grep cdn/unpkg/jsdelivr in repo src and static: no hits; fly.toml primary_region jnb. |
| G2-14 | `(new) claude/MCSA_Business_Model_v1.md` | New document | gap · high | none | §12.1 | Canonical lines 14, 48, 52-53, 57-60, 69, 74, 92-97, 116, 127, 163, 193, 217, 457, 552, 852; CORRECTION_NOTICE_F7: 'The Master Prompt (Q73) puts the "State of SA Men" report first'; TIA v6 limitation 1 (reply unconfirmed). |
| G2-15 | `claude/SUPERSEDED_NOTICE_MCSA_Website_Copy_v2.md` | Bullet '19 Oct (rev 267)' | fix_error · medium | none | §12.6 | Live Claude Doc 'MCSA Website Copy' (extracted text): 'Majita Your home base...', 'Firesides Groups built...', 'Better Man Your goals, a private journal, and short courses...', 'Help One tap from every screen'. Canonical line 17: 'Main menu: Majita · Better Man · Help · Settings · Profile (operator, 19 Oct: old names kept'. |
| G2-16 | `Live Claude Doc 'MCSA Website Copy' (and claude/MCSA_Website_Copy_v2.md)` | App section table, Grootman row | contradiction · low | decided (proposal only; not applied) | §9.w2, §12.6 | Canonical 352 (human only: 'verification and grootman matching'), 475 ('Match note ... the coordinator decides'), 127 ('ask for another'). Canonical 162: 'The other overclaims stay as written, by operator choice' — so proposal only. |
| G2-17 | `claude/CORRECTION_NOTICE_remaining_docs.md` | Row MCSA_Trust_Optimisation_and_Maintenance_v1.md, 'Outdated text' cell | safety · medium | none | §12.5 | The cell types two emergency numbers in full immediately before the quoted text (not reproduced here). Canonical 61: 'Crisis numbers: never typed from memory; a human dials them before launch.' The notice repeats the error it corrects. |
| G2-18 | `claude/CORRECTION_NOTICE_remaining_docs.md` | Row MCSA_Grootman_Experience_Spec_v1.md, 'Read as' cell | stale · low | none | §12.5 | Canonical 692 ('Pro awards: staff-only'), 829-838 ('one for every grootman, no winner'). |
| G2-19 | `claude/CORRECTION_NOTICE_remaining_docs.md` | Row 'Visual tokens (F14)', 'Read as' cell | stale · low | none | §12.5 | Canonical 670 ('Scale: golden ratio, rem-based'), 214 ('one font family and type scale, one radius set and spacing scale, and a motion style'); repo CLAUDE.md line 72: 'one brown scheme per Screen Design System v3 ... system font stack'. |
| G2-20 | `claude/CORRECTION_NOTICE_F13_legal_business.md` | Row `claude/MCSA_TIA_PreSeed_Money_Draft_v4.md` | stale · medium | **LOCKED (flag only; corrected 31 Oct: carries the same M3 start gate as G1-26, word for word)** | §12.5, §12.3, §11.w2 item 26 | TIA v6: '~~avatar builder, 298 h × R425: 126,650~~ — removed 22 Oct'; M0 'Clinical, legal and ethics readiness'; limitation 1 'Whether CPUT/TIA will take any revised budget is unconfirmed'. Canonical 130: 'Live on-call starts only with a named clinician and ethics approval.' |
| G2-21 | `claude/MCSA_MOI_SIGNING_v1.md` | Subtitle line under the title | safety · high | none | §12.5 | CORRECTION_NOTICE_F13: 'Called a "signing copy", but it has no "draft / not legal advice" header ... Don't sign the MOI on its own.' SHA: 'Do the MOI amendment and this agreement as one package'. Canonical 60: 'Lawyer: after the competition.' Label change only, no legal wording. |
| G2-23 | `claude/MCSA_Shareholders_Agreement_DRAFT_v1.md` | 'What 60/40 means in practice', second bullet under the table (explanatory summary, not a clause) | fix_error · medium | none | §12.5 | Same doc clause 5.1: 'Shareholder B ... may directly appoint, remove and replace one director'; 'The other director is elected by the Shareholders under section 68'. CORRECTION_NOTICE_F13 flagged it 19 Oct; text unchanged. |
| G2-25 | `claude/MCSA_Shareholders_Agreement_DRAFT_v1.md` | Clause 1.1 (and Founders' IP Assignment clause 1.2) | gap · medium | none | §12.5, §11.w2 item 19 | SHA 4.1 'carry on the Business and nothing else'. Canonical 7 ('The conferences are the heartbeat'), 57 (revenue: conferences, podcast...), 69 (tickets and merch paid). CORRECTION_NOTICE_F13: 'Decide with the lawyer: widen "Business", or put those ventures in a separate entity.' |
| G2-26 | `claude/MCSA_Founders_IP_Assignment_DRAFT_v1.md` | Schedule 1, Founder B, row 3 'Evidence and date' cell | stale · low | none | §12.5 | repo BUILD_LEDGER.md line 1490: '## L88 · The app opens offline from scratch (cold open) — 17 Oct 2026'. Commit b467b27 from the review brief (no .git in snapshot to confirm). |
| G2-28 | `claude/MCSA_Background_IP_Record_DRAFT_v1.md` | Timeline table, after the '3–5 Oct 2026' row | stale · low | none | §12.5 | repo BUILD_LEDGER.md line 1490 (L88, 17 Oct 2026); canonical 895 (30 Oct entry). Creator line stays on hold: canonical 73 'Inventorship: OPEN'. |

### W2.3 Refuted (not used as fact; each needs a corrected re-proposal)

The verifier's reason and corrected wording, as given. Where the plan carries the item as open, the §11.w2 item is named.

- **G1-06** (§11.w2 item 5): Quote exists and the stale-AI diagnosis is right (canonical line 12; 326). But the proposed thesis has three problems. (1) The very next Win Plan sentence still says "This answers readiness checklist item 7 ('integration across device, AI-enabled functionality...')". With AI removed from the thesis, that sentence becomes false and the change does not touch it. (2) "Accessibility comes from ... not from AI" drops voice input, which the operator decided on 19 Oct (canonical line 70: "Voice input: allowed everywhere"). (3) It effectively demotes the Track 2 pitch while canonical line 9 keeps Tracks 2 and 3 as equals; G1-03 itself says that is an operator decision. Also, line 892 sits under "AI as a helper for staff (29 Oct, proposal, not decided)", and OPERATOR_AI_v1 items 1–2 cover only the crisis path and mentor conversations, not pros.
- **G1-07** (§11.w2 item 5): Heading quote exists, and canonical line 585 supports the per-role shape. Two defects. (1) Item 2 cites the line 8 beats "Show up, Back-up, Step up". The 27 Oct decision (canonical line 687) adds Grow: "Show up → Back-up → Grow → Step up". (2) Item 2 presents "Majita with the Today card" as a demo step without a not-built label, but canonical line 820 lists the Today card among "Decided features with no screen yet". Items 3, 4, 6 and 7 check out: /review asks why (ledger L16); claim and audit are built; game days are in HONESTY §9b; 44 of 91 is in §8 item 10.
- **G1-08** (§11.w2 item 5): Quote exists. The crisis-first list matches canonical line 810, the false lines match canonical 153/163, and F-001 fixed at L58 matches HONESTY §8. But the closing parenthesis drops voice navigation and read-aloud as "AI features ... off until legally cleared". Voice input was decided 'allowed everywhere' (canonical line 70), and read-aloud is a decided accessibility setting (line 331), not an AI feature. The list also silently drops B1 hygiene (type checks and lint blocking in CI). That is not done: .github/workflows/ci.yml has no svelte-check or lint step, and ledger line 670 records the type gap as unfixed. Fix: correct the parenthesis and keep B1.
- **G1-09** (§11.w2 item 5): Quote exists. The L88 figures match ledger lines 1490–1530 ("Chromium e2e 169/169; Tier-1 + unit 150/150; audits 31/31"; "Not run: ... GitHub CI"). But "last full GitHub CI: run 36801515541 (1 Oct)" is wrong. Ledger L79b says "`8c95a56`, run 36984205762. **Every step of every job succeeded.**" (2 Oct, all five browsers), and SESSION_STATE.md line 116 says the same. Run 36801515541 is only the last run merged to main. Fix: cite 36984205762 (2 Oct, build/st5), or say 'last on main'.
- **G1-10** (§11.w2 item 5): Quote exists and the operator's words are kept, which is correct. The 24 Oct item (line 326) and $0 (line 14) are accurate. But the 29 Oct item is labelled one of the "Later decisions" when canonical line 892 sits under line 889: "AI as a helper for staff (29 Oct, proposal, not decided)". Also, OPERATOR_AI_v1 items 1–2 (repo operator/OPERATOR_AI_v1.md) cover the crisis path and mentor conversations, not pros. Fix: drop the 29 Oct item, or label it as the proposal doc's reading of current rules. Canonical line 12 alone already covers the point.
- **G1-14** (§11.w2 item 24): Anchor quote exists. The new weakness bullets are well evidenced: dm.ts:8 "a MEMBER with a verified EXPERT (expert-first"; canonical line 46; moderation-assist.ts and ledger L75; Phone.svelte:77 "Men's Conference SA NPC"; logic.js:330. But the extra Limitations change, "MCSA facts come from the repo at b467b27 (ledger to L88...)", is false for the rest of the SWOT. Its existing facts (e.g. 'only 5 translatable strings', the side-by-side table) were taken from the 4 Oct copy and were not re-verified at b467b27. Fix: keep the old line and add 'the two added weakness bullets were checked at b467b27'.
- **G1-17** (§11.w2 item 24): Anchor exists, and the §B, §C, §J, §D and §I sections exist in MCSA_Competition_Audit_v1.md. But "§C 'three algorithmic components' → none is built" is false. §C component 3 is "The lexicon pre-sort you already have", and it is built (ledger L16 G2 routing; HONESTY §8 item 10 measured it, 44 of 91). Fix: 'of the three, only the lexicon pre-sort is built (rules, not AI); matching instrumentation and the community verification signal are not built'. The six-store and build-order items are correct.
- **G1-20** (§11.w2 item 13): The v5 items are accurate: limitation 7 avatar builder; M1 cell "UX/UI redesign"; M2 cell "Avatar builder"; contingency 31,875. But the last bullet says "use v6 §J". v6 has no §J; it exists only if G1-27 lands, and G1-27 is refuted here. As proposed, the pointer would dangle. Fix: drop the §J pointer, or land it only with a corrected G1-27.
- **G1-25** (§11.w2 item 11): The quote exists, and the direction is supported. Canonical lines 880–881 say fixed messages are recorded by native speakers; Build Toolkit row 27 says "Help card, tour and key lines read aloud in all 5 languages"; line 38 says Commercial TTS → native-speaker recordings. Two defects. (1) It attributes "(help card, consent, onboarding, tour)" to the 29 Oct record, but the record says "Help card, tour and key lines"; consent and onboarding come from v5's M2 deliverable, not the 29 Oct record. (2) Striking the R89 line leaves M2 at 136,184 and every total and ratio in §A, §C and §D unreconciled (recomputed M2 without it: 136,095), and nothing flags this. Fix: correct the attribution and add a line saying the totals must be recomputed once the studio quote arrives.
- **G1-27** (§11.w2 item 11): Its v5 premises check out (M1 cell "UX/UI redesign for cross-role cohesion", M2 "Avatar builder", Table 3 "UX/UI expert, avatar builder"), and v6 has no form text. But the proposed M2 activities read "Named-translator strings; native-speaker recordings; transcripts". v6's own §E M2 still budgets "Azure neural text-to-speech" and studio time for "isiXhosa and Setswana only", so the form text contradicts v6's line items unless a corrected G1-25 lands with it (coupled change). Placement is also inconsistent: the location says 'after §I', but the text says 'at the end' (v6 ends with Sources). Other cells trace to v5 ('app passing on all 4 phones'; 'audio for ... consent and onboarding'), so they are not invented.
- **G1-29** (§11.w2 item 12): Quote exists, and Build Toolkit line 3 and line 17 (impeccable, ui-skills) match. But "Manus ... and Mobbin (R1,483) are paid design tools chosen on 22 Oct" is false for Mobbin. Mobbin was added in v4.1 on 30 Sept (v4: "Mobbin added for 6 months of design work (R1,474)"; insurance trimmed "operator choice 30 Sept"), and Open Questions v1 lists it as already answered. Also, 'replace anything paid with a free, legal alternative' is the toolkit's paraphrase. The operator's own words (canonical line 877) are "can we find free alternatives to replace what is paid …". The ratio arithmetic is correct: dropping both lowers the Standard ratio only to about 23.9%.
- **G1-34** (§11.w2 item 14): Quote exists. Two problems. (1) "Since 22 September ... two moderator queues have been built": `/review` (the distress queue) was built at ledger L16 on 22 Sep, inside the L16–L28 range the disclosure was already updated against. Only `/moderate` (L33, 23 Sep, 'added 24 Sep' per HONESTY M6) is new. (2) "tested in CI only" is contradicted by SESSION_STATE line 35 (verified locally on PostgreSQL 16 on 29 Sep) and ledger L88 (a cloud copy). F-009 open, F-008 open and the smoke-load wording are accurate. Fix: 'the report control with its enforcement queue (/moderate) and expert-role MFA have since been built and pass automated tests'.
- **G1-36** (§11.w2 item 14): Quote exists. The proposed "Today's matching is rules-based (availability and language)" has no source. src/lib/server/experts.ts:166 lists verified experts "ORDER BY a.handle" with no availability or language ordering. Canonical line 179 says he picks the pro from the directory, and ledger line 494 says the availability/load ordering is "the ST7 proposal, not built" (HONESTY §9c: "fewest-active-first ... is not implemented"). Fix: 'there is no automated matching today: verified experts are listed by handle and he picks; outcome instrumentation is designed, not built.'
- **G1-43** (§11.w2 item 24): Quote exists, and 'no weightings in the T&Cs' is correct (TandCs headline 1). But "the Terms and Conditions were read in full on 3 Oct" overclaims. TandCs Verified says the 60-page PDF's text was extracted and "the relevant sections read in full". Fix: 'the relevant sections were read in full on 3 Oct'.
- **G1-44** (§11.w2 item 24): Quote exists. TRL 4 (Win Plan, 30 Sept) and track OPEN (canonical lines 9 and 76, Q-C1) are correct. But "Answered: ... no weightings exist" contradicts TandCs Verified, which says only that there are none 'anywhere in the Terms and Conditions' and still lists as unknown "Whether a scoring rubric or weighting exists for the six criteria." Fix: 'the T&Cs contain no weightings; whether a separate rubric exists is still unknown'.
- **G1-51** (§11.w2 item 24): Header quote exists. Two problems. (1) "sections updated to 1 October (ledger L77)" is off by one: HONESTY §8 cites "ledger L78" (the harsh network preset, 1 Oct). (2) It tells regenerators to use only BUILD_LEDGER.md and operator/OPERATOR_DECISIONS_2026-10-19.md 'for the decisions of 19–29 Oct'. The repo file is dated 19 Oct; the 24–29 Oct decisions live only in the project's claude/MCSA_CANONICAL_DECISIONS.md, so the instruction would miss them. Fix: L78, and add the canonical decisions doc as a source.
- **G2-07** (§11.w2 item 17): The quote is at lines 8-9, and the owncast, relay-server and USSD claims check out (Build Toolkit line 28; USSD spec line 7: 'No quote has been asked for'; canonical 708). But 'TIA v6 budgets voice-overs at R2,056 and studio time at R12,800, both estimates' misstates the source. v6 marks only the voice-overs as an estimate. Studio time is '8 h × R1,600 excl. VAT (Bigmouth Studios, v3), isiXhosa and Setswana only', so it is not labelled an estimate and does not cover five languages. Fix: 'voice-overs R2,056 (estimate); studio time R12,800 (Bigmouth Studios v3 rate, isiXhosa and Setswana only)'. The '(see §7)' item also depends on change 08.
- **G2-09** (§11.w2 item 22): Two factual errors. (1) 'Competitor figures (... the Bonitas tie-up ...) are not re-checked' is false. Citation Verification v1 (18 Sep), under 'Confirmed as recorded', says 'Bonitas the first medical aid to offer it'. (2) Revenue Strategy §3.5 does not propose platform ad revenue. It says the podcast's money is sponsorship and funnel, 'not platform ad revenue, which needs large scale before it is meaningful'. Telling readers to 'read §3.5's platform ad revenue as outside the app only' misreads it. Also, 'The revenue roadmap image has its own notice' is false today; it is true only if change 13 is applied. The other bullets do check out (canonical 193, 95, 552, 852, 457, 206-207, 874, 719).
- **G2-10** (§11.w2 item 22): The quote is at Business-Audit notice line 11. The new claim 'Rounding to 5 is decided only for the mood map's province counts' is not supported. claude/MCSA_Research_Programme_and_AI_DDIL_v1.md §A5, 'Protecting the outputs (already decided, applied here)', says 'Suppress cells under 10, round to 5, secondary suppression'. Experience Excellence I1 (round to the nearest 5, NHS) is in that doc's §8 build order. The existing notice therefore has support, and the change would remove a recorded rule. The additions (19 Oct small-cohort rule; 25 Oct dominance, zero and overlapping-query checks, canonical 95 and 552) are fine to add without the 'only' sentence.
- **G2-11** (§11.w2 item 22): Most of it checks out: fly.toml lines 4-5 (app = "mcsa", primary_region = "jnb"); BUILD_LEDGER line 439 (GD1/GD2 run on every CI build, including load-shedding with server and roster down); the ledger ends at L88; no 'opportunit' or 'trademark' in the canonical file; TIA v6 'trade mark, 2 classes × R590: 1,180'; Business Audit lines 61, 65 and 73 (Netlify, 40-60%, $5-$50), with no links in this copy. The error: 'the software falls back to the numbers when the roster is empty' misdescribes the repo. In triage.ts and ledger lines 538/597, an emptied roster sets the ticket to status 'fallback' and alerts the backup roster. The numbers are shown up front on the man's path, not as the fallback. Fix: 'when the roster is empty, the ticket falls back to the backup roster, and the card and numbers stay reachable (GD1/GD2)'. Weaker point: the canonical file still uses 'webinar' separately (lines 49, 207, 503), so 'webinars → Indaba' is a judgement call, not a recorded rename.
- **G2-13** (§11.w2 item 22): The image text is confirmed: 'ManCaveSA — Revenue Roadmap', 'Telco zero-rating', 'Social Impact Bonds (outcomes)', 'Licensing · white-label', '1–2 B2B pilots (SDL hook)', 'Insurer channel (proven)', 'Grants bridge + donations', and the gates are conditions, not dates. No notice for the PNG exists. The problem: listing telco zero-rating among things to 'treat as ideas' contradicts a decision in force. Canonical line 141 keeps Experience Excellence §9 decisions in force, and §9 M6 says 'data-free access comes after the competition. The pitch states we will approach a reverse-billing provider.' Fix: move zero-rating out of the 'ideas' list and cite M6 (data-free access after the competition, in principle). Everything else checks out (canonical 6, 25, 57, 69, 95; HWSETA 20% per Citation Verification).
- **G2-22** (§11.w2 item 18 (LOCKED flag)): The quote is at MOI line 178. The evidence holds: canonical 13 'No AI, ML or classifier on the crisis path (LOCKED)' and 70 (voice input everywhere; speech-to-text 'decides nothing'). But the proposed wording 'no ... automated classifier decides anything on the crisis path' narrows the LOCKED rule from presence ('on the crisis path') to deciding. That would allow AI that sorts, summarises or ranks crisis items without formally 'deciding'. A proposal must not weaken a LOCKED item. Safer wording: 'no artificial intelligence, machine learning or automated classifier is used on the crisis path, except speech-to-text that only transcribes his own words and decides nothing [lawyer and operator to confirm]'. The 'LOCKED' label itself is right.
- **G2-24** (§11.w2 item 18 (LOCKED flag)): The quote is at SHA line 193. It has the same defect as change 22: 'decides anything' narrows the LOCKED 'No AI, ML or classifier on the crisis path' (canonical 13) from presence to deciding. Matching the MOI word for word is right (SHA line 23, s15(7)), but both texts should use non-weakening wording with an explicit transcription-only carve-out for the lawyer and operator to decide.
- **G2-27** (§11.w2 item 20): The quote is at IP Assignment line 211. The end-date fix is right (canonical runs to a 30 Oct entry, line 895). But the proposed '3 Oct 2026 onwards' is false for project claude/ documents. The corpus note on claude/MCSA_Citation_Verification_v1.md gives created_at 2026-09-18, and the doc is dated 18 September 2026. Fix: 'project claude/ documents from 18 Sep 2026 (earliest seen) and docs/consolidation/* from 3 Oct, still being written on 30 Oct; list them on the signing day'. **w2 review: this correction is also wrong.** The project listing gives `claude/MCSA_Screen_Design_System_v2.md` created_at 2026-09-04, and `claude/MCSA_Sticker_Research_v1.md` and `claude/MCSA_Avatar_Builder_Spec_v1.md` 2026-09-16; root uploads date from 2026-09-01. Use the wording in Review log (w2) row 4.
- **G2-29** (§11.w2 item 21): Confirmed: Phone.svelte line 1 says 'GENERATED by tools/convert-mockup.mjs ... do not edit', and line 77 contains the NPC notice and 'Full notice, all three languages'. logic.js:384 has 'Men's Conference SA NPC runs this app'. Canonical 163 and 24 support the fix. The problem: the proposed app copy 'Information Officer "not yet registered"' adds a fact with no source. No project doc or repo file I searched records the Information Officer's registration status (canonical, Fix Register line 106, and operator/ AUDIT_PLAN and SPEC_PROFESSIONAL only list it as a to-do). Use a placeholder such as '[Information Officer: to be named]'. The rest is right, and 'decided' fits because canonical 163 puts the NPC notice on the build list.

### W2.4 Unconfirmed (not checked; do not treat as fact)

**From the G1 review:**
- The revised master plan (/home/claude/rev/MCSA_Master_Plan_v1.md) does not exist, so no check against 'decisions Claude changed in section 9' was possible.
- Official challenge site (https://www.satechchallenge.co.za): fetch blocked (permission not answered). Shortlist status, Stage 3 format and any s4.7 reply are unknown.
- Which TIA budget draft was actually submitted: not recorded in any doc; project memory (user data) says submitted by 29 Sep, which predates v4 (30 Sept).
- Whether CPUT/TIA accepts a revised budget, applies the UNISA 80/20 rule, classifies contingency as enabling, or funds personnel: all still unconfirmed in every draft.
- MyBroadband Dec 2021 Cell C 0800-charging test cited by the Competition Evaluation: not opened.
- Fly.io Managed Postgres availability in jnb; Manus, Grok, image-API and Mobbin prices; the R16.4796 rate: not re-fetched.
- The card's 'Numbers checked 4 September 2026' origin (F1 cluster covers it).
- Information Regulator health-information regulations (draft Sept 2025, final) and SAHPGL-MD-04 '16 rules' claims in the Strategic Brief: not re-verified.
- Alignment with the National Mental Health Policy Framework 2023–2030 claimed in the invention disclosure: not checked.
- Current client JS bundle size at b467b27: not rebuilt or measured; latest ledger figure is 86.8 KB gz (L22).
- Whether the member-to-expert DM path is reachable in the current UI (demo script says yes; code allows it; not run).
- Thirteen of the sixteen project docs were not saved to /home/claude/corpus/project (transcription risk); a verifier must re-read them with project_read.

**From the G2 review:**
- Master plan section 9 not checked: /home/claude/rev/MCSA_Master_Plan_v1.md did not exist during this review.
- All statute, regulation and case-law statements in the SHA, MOI, Founders' IP and Background IP drafts (Companies Act amendment commencement dates, Coria judgment, Regs 32A/32B/121A, ConCourt Copyright Amendment Bill ruling, ECTA s13, IPR-PFRD) were not re-verified.
- Fly.io prices and Managed Postgres availability in Johannesburg not re-fetched; image-model prices taken from TIA v6 (fetched 22 Oct), not re-fetched.
- Revenue and business claims not re-checked: SDL 40%, Vimbo price, October Health triage levels and Bonitas tie-up, RevenueCat ~0.9%, Spring Health ~$5 PEPM, '40-60% cheaper', '$5-$50 per million tokens'.
- Risk plan's POPIA Code-of-Conduct status and enforcement figures not re-verified.
- Live website line 'Help One tap from every screen' not verified against the build (LOCKED rule is 3 taps or fewer).
- Commit b467b27 taken from the review brief; the snapshot has no .git.
- Whether the domain and Information Officer address in Phone.svelte:77 exist or belong to MCSA.
- Live website Claude Doc read only by text extraction and targeted search, not end to end.
- Corpus copies of the Risk plan, its notice and CORRECTION_NOTICE_remaining_docs have helpline/emergency numbers redacted (8 in total); everything else is verbatim. .docx files are saved as text extracts under their original names.

**From the 30 Oct step (writing the plan and register; history: the plan is now complete, 31 Oct):**
- The Master Plan did not exist; only §9, §11 and §12 were written (see its status line). Sections 1–8, 10 and 13 are unwritten, so nothing in them was checked against these changes.
- The canonical decisions file (corpus copy, 895 lines) was not read in full in this step: lines 1–220, 548–600, 684–722 and 838–895 were read, and the rest was searched for business terms. The cluster reviewers read it in full.
- Of the source docs, only `claude/MCSA_TIA_PreSeed_Money_Draft_v6.md` (via project_read, in full) and the Running Costs doc (searched for the cost lines) were re-opened here. All other changes rest on the verifiers' records in `w2_inputs.json`.
- No price, statute, web page or code line was re-checked in this step beyond the arithmetic recomputed here: 9.59 + 10.21 + 0.60 = 20.40; 9.59 + 38 + 0.60 = 48.19; 12.66 × 2 + 38 + 2.80 = 66.12; 394,476 ÷ 785,410 = 50.2%.
- The "submitted by 29 Sep 2026" TIA date comes from the user's project memory (`areas/mcsa-funding.md`, cited by the G1 reviewer), not from a document.

**Not read in full by the wave-2 reviewers (as reported):**
- G1: `/home/claude/corpus/project/claude__MCSA_Build_Toolkit_v1.md`: lines 1-48 read; rest grepped for paid tools, voices and TTS
- G1: `/home/claude/corpus/project/claude__MCSA_Citation_Verification_v1.md`: grepped for the specific citations used in my docs
- G1: `/home/claude/corpus/project/claude__MCSA_Sticker_Research_v1.md`: grepped for the 190/226/70 counts
- G1: `/home/claude/corpus/repo_st5/BUILD_LEDGER.md`: headings L65-L88, L75 and L88 bodies, bundle and card-size lines grepped
- G1: `/home/claude/corpus/repo_st5/SESSION_STATE.md`: first 60 lines
- G1: `/home/claude/rev/clusters/F1_decisions_and_open_questions.md`: first 50 lines, to avoid duplicating F1 findings
- G1: `repo code greps`: src/lib/mockup/Phone.svelte:77 (NPC), src/lib/mockup/logic.js:330 and 386-389, src/lib/server/dm.ts, src/lib/server/ai/, db/migrations/0001 and 0011, static/help-card.html size, src/routes listing
- G2: `Live Claude Doc 'MCSA Website Copy' (artifact 4ad3941c)`: not assigned; text extracted (18,590 chars) and searched for specific lines only
- G2: `/home/claude/corpus/project/claude__MCSA_Build_Toolkit_v1.md`: grep for owncast/voices only
- G2: `/home/claude/corpus/project/claude__MCSA_USSD_Layer_Spec_v1.md`: grep for cost/provider only
- G2: `/home/claude/corpus/repo_st5 (fly.toml, BUILD_LEDGER.md, SESSION_STATE.md, CLAUDE.md, db/migrations, src/lib/server/crypto.ts, passkeys.ts, src/lib/mockup/Phone.svelte, logic.js, docs/extracted/crisis-lines.json)`: targeted reads and greps only; crisis-lines.json read for structure only, numbers not printed


## Review log (w1)

**History. Superseded on 31 Oct:** the wave-1 rows (W1.1 to W1.8) and Master Plan §1 to §8, §10 and §13 are now written, and the E changes have a verifier record (W1.6; `/home/claude/rev/w1parts/E_tools_and_repos_register.md`). Rows 1 and 2 and the "Still open" line below are kept as history only. The live open list is Master Plan §11 and §13; the final log is "Review log (final)" at the end of this register.

Scope: findings applied to `MCSA_Toolchain_Harmonised_v1.md` (the only one of the three assigned documents that exists). Every fix was re-checked at source before writing. Sources used: the repo at `build/st5` b467b27 (`CLAUDE.md`, `.github/workflows/ci.yml`, `.claude/`), the project docs `MCSA_CANONICAL_DECISIONS.md`, `MCSA_Backend_Security_Safety_Spec_v1.md`, `MCSA_Build_Toolkit_v1.md`, `MCSA_Harness_v2_Proposal.md`, `MCSA_Repo_Scan_Batch2_v1.md`, the E cluster report, the w1 parts p01–p15, and the scanned tool sources (trailofbits_skills, google_osv-scanner, obra_superpowers, microsoft_playwright-cli, microsoft_playwright-mcp).

| # | Finding (severity) | What I did | Re-check at source |
|---|---|---|---|
| 1 | **[Superseded 31 Oct: both documents now exist and are written; see the History line.]** Master Plan and Revision Register do not exist; checks cannot run (BLOCKING) | **Not fixed.** Writing them needs the finished verified-changes input (finding 2); writing them now would be filling gaps. Only this stub with the log was created. Both stay **NOT REVIEWED**. | `ls /home/claude/rev` at 16:57 and again before writing: no Master Plan, no Register, no `w1_inputs.json`. |
| 2 | **[Superseded 31 Oct: the E changes now have a verifier record (W1.6).]** `w1_inputs.json` missing; E changes unverified (BLOCKING) | **Partly fixed.** Could not finish the input (outside this step). Added a "Verification status" line to the Toolchain doc: the E changes have no verifier record; treat every E-derived row as unverified; remove any row whose E change is refuted. | p01–p15 joined fail `json.loads` ("Expecting value: line 16 column 1"). Record IDs found: 39 A1, 37 A2, 4 B; `E_tools` count 0 in all 15 parts. |
| 3 | `@types/pg` presented as approved 29 Sept (BLOCKING) | **Fixed** in §3, §5, §9 and the new decide list: svelte-check and `@types/node` sourced to the Backend spec; `@types/pg` marked not approved, §12.3 stop. | Backend spec, Open decisions 1: "APPROVED by the operator, 29 Sept 2026 (§12.3): Node type definitions (`@types/node`), ESLint, Prettier, svelte-check and OpenTelemetry … any other new dependency" still needs sign-off. A1-45 lists "@types/node" and no `@types/pg`. |
| 4 | `supply-chain-risk-auditor` runs third-party Python via `uv` with GitHub calls (BLOCKING) | **Fixed.** Moved to its own §3 row "Not used now" (a §12.3 stop for `uv` and the scripts); removed from §4 milestone, §5 copies and the §1 rule-4 conflict; osv-scanner and npm audit named as cover; §9 row added. | SKILL.md: "uv run {baseDir}/scripts/collect.py …", "several HTTP requests per dependency"; `scripts/` holds collect.py, sources.py, render.py, model.py and tests. |
| 5 | `insecure-defaults` has no SKILL.md (MINOR) | **Fixed.** Now "checklists only: read `references/*.md`; never run `workflows/audit.js`" in §3 and §5. | `find` lists commands/audit.md, workflows/audit.js, tests/*, references/*, plugin.json, README.md; no SKILL.md. |
| 6 | osv-scanner `--offline` coverage of deps.dev unverified (MINOR) | **Fixed.** §7 item 4 and §3 row restated; added to the "Not re-verified" limits. | README: OSV.dev API "Data sent includes package names, versions, ecosystems, and file hashes. Use `--offline` mode …"; deps.dev API used for "Container image scanning" and "License scanning (`--licenses` flag)", "Data sent includes package names, versions, and ecosystems". |
| 7 | §8 says CLAUDE.md §11 updated; precedence clash on ECC (MINOR) | **Fixed.** §8 row now "change proposed (E-37), not made"; §1 clash row says the rule does not settle it yet and §11's absent-branch applies. Did **not** cite "operator acceptance of E-37" (the finding's wording) because no such acceptance was found. | CLAUDE.md §11: "If the ECC plugin is present …"; "If ECC is absent: plain equivalents". Repo `.claude/` holds only `launch.json`. Canonical: no line rules on ECC (case-insensitive grep for "ECC" matches only "specced" on line 527; "everything-claude": no hits). |
| 8 | Decided items changed without a tag (MINOR) | **[Superseded 31 Oct: §8b now lists only E-08 and E-04; E-02 and E-37 are refuted and E-10 is unconfirmed, so they are not offered (Review log (final), row 2).]** **Fixed.** Added §8b "Claude-changed decided items" (E-02, E-08, E-10, E-37), each touches=decided, awaiting the operator. | Canonical, 29 Oct "Build toolkit" line: "anti-fragility (chaos-maker plus Toxiproxy) … monitoring (OpenTelemetry)" (line 880 of the corpus copy). Backend spec Open decisions 1 approves ESLint, Prettier, OpenTelemetry. E report tags E-02, E-08, E-10, E-37 "decided". |
| 9 | §4 gives unconditional orders for unapproved tools (MINOR) | **Fixed.** Added a "(gated)" rule and marks on the TDD skill file, `npm run check`, `/ponytail-review`, `differential-review`, `/ponytail-audit`, `agentic-actions-auditor`, repomix. | Same doc §9 lists these as §12.3 items not yet approved. |
| 10 | Copied superpowers TDD file applies to all work and says delete code (MINOR) | **Fixed.** §5 now gives the adaptation (description "Tier-1 surfaces only"; header "Never delete existing committed code under this rule; write the missing test instead"; ledger record) or the read-only alternative. | SKILL.md:3 "Use when implementing any feature or bugfix"; :37 "Write code before the test? Delete it. Start over."; LICENSE: MIT. CLAUDE.md §6: "for Tier-2, write the smoke test alongside". |
| 11 | CI gate instruction incomplete (MINOR) | **Fixed.** §4 now requires an `id`, `continue-on-error: true` and an `echo` line in the record block, then raising `-ge 27`. | ci.yml: 19 `continue-on-error` lines; "record this job's outcomes" block lists 15 step ids; gate counts lines in SUMMARY.txt `-ge 27`. |
| 12 | Playwright MCP vs CLI "Either" (MINOR) | **Fixed.** CLI chosen; MCP fallback only, one §12.3 ask; §3, §5, §7, §8, §9 aligned. | CLI README:9 "CLI invocations are more token-efficient"; MCP package.json:40 `"playwright": "1.64.0-alpha-…"`; MCP README:464 persistent profile is the default, :435 `--isolated`. |
| 13 | Record wording presented as operator quote (MINOR) | **Fixed.** §9 now: adopted by the operator 30 Oct ("use this repo too"); canonical records that installing it is a §12 approval. | Canonical line 895: "ponytail adopted for writing code (operator, 30 Oct: \"use this repo too\") … Installing it is a §12 approval." |
| 14 | impeccable licence and binary claim not from source (MINOR) | **Fixed.** Added a "Not scanned from source" limits bullet; confidence line now excludes impeccable. | No impeccable folder in the scanned sources; Build Toolkit v1 line 17 is the only source. |
| 15 | Precedence rule lets non-current canonical lines outrank LOCKED (MINOR) | **Fixed.** §1 rule 1 now says only current operator lines count, and no canonical line weakens a LOCKED item without the operator's words (§12.5). | Canonical: line 872 "Proposal for \"another chance\" (Claude, not decided)"; line 889 "AI as a helper for staff (29 Oct, proposal, not decided)"; line 713 records 13 superseded lines. (The finding cited lines 869 and 887; the actual lines in the corpus copy are 872 and 889.) |
| 16 | §3/§5 state approval as fact; only §9 hedges (BLOCKING) | **Fixed**, together with 3. One wording in all places: "recorded as operator-approved 29 Sept in the Backend spec (a Claude-written record, not in the canonical file); operator to confirm". I did **not** use the finding's wording "Claude reads A1 evidence as approved", because the Backend spec does record an operator approval; the honest gap is that the record is Claude-written and absent from the canonical file. | Canonical grep "29 Sep": no dependency approval line. Backend spec Open decisions 1 quoted in row 3. |
| 17 | Status says nothing changed; §8 says §11 updated (BLOCKING) | **Fixed**, together with 7. Status now: no repo file, CLAUDE.md included, has been changed; §8 says the §11 change is proposed, not made. | CLAUDE.md §11 still carries the ECC branch (quoted in row 7). |
| 18 | No plain list of operator decisions; mixed status cells (MINOR) | **Fixed.** Added "What you need to decide" (8 yes/no items) at the top; §9 status cells rewritten as "waiting for your yes", "you said yes on …" or "Claude's proposal". | Built only from items already in the doc and the sources in rows 3, 4, 13. |
| 19 | A1-40 relies on unverified Node 22.20 default (MINOR) | **Fixed.** §13 A1-40 line now flagged "not re-verified, so check it before acting". | Toolchain doc Limits already listed the Node 22.20 default as not re-verified; Batch 2 scan: "Node.js has it by default from 22.20.0". |
| 20 | §8 StrykerJS cell implies mutation-check runs weekly (MINOR) | **Fixed.** §8 cell and §4 Weekly now say "proposed, not yet running". | Toolchain §2: `tools/mutation-check.mjs`, "not run in any workflow". |
| 21 | Terms not explained for the operator (MINOR) | **Fixed.** Added a glossary under Limits; dropped the internal reviewer label from the Status line. | §12.2 and §12.3 quoted from CLAUDE.md §12 items 2 and 3; Step-up items from canonical (29 Oct build order): DG1, queue order, F-009, shared rate limits with flood protection, run-once background jobs, booking times; Harness v2 from canonical "proposal, not applied". |

**[Superseded 31 Oct; see the History line above.]** **Still open after this pass:** findings 1 and 2. The Master Plan and the register body are not written, the verified-changes input is not finished, and the E changes in the Toolchain doc have no verifier record. A fresh prosecution of all three documents is needed once they exist. Nothing LOCKED was touched; no operator words were rewritten.


## Review log (w2)

**History. Superseded on 31 Oct:** wave-1 rows and Master Plan §1 to §8, §10 and §13 are now written; the titles no longer say NOT ACCEPTED (the plan's Status line now says "Not accepted" and why); §9.w1 now lists E-04 and E-08 only (E-02 and E-37 refuted, E-10 unconfirmed); the police and ambulance wording in rows 1 and 3 is withdrawn (Correction (31 Oct) row 1). Rows are kept as history. The live open list is Master Plan §11 and §13.

Scope: 17 findings applied to `MCSA_Master_Plan_v1.md` and this register (30 Oct 2026). Only these two files were changed. Every fix was re-checked at source before writing. No project doc, repo file or laptop file was changed. No phone number is typed here.

**Sources re-opened in this step:** the two assigned files (read in full); `claude/MCSA_TIA_PreSeed_Money_Draft_v6.md` and `claude/MCSA_Competition_TandCs_Verified_v1.md` (project_read, in full); the project_info doc listing (created_at values); corpus copies of the canonical decisions file (lines 13, 52–53, 59, 61, 64, 95, 128–130, 552, 604, 630–640, 720, 878–882, plus greps), `claude__MCSA_Screen_Design_System_v2.md` lines 10–13, `claude__MCSA_MOI_SIGNING_v1.md` (grep "signing copy"), `claude__CORRECTION_NOTICE_F7_overclaims.md` line 8, `claude__CORRECTION_NOTICE_F13_legal_business.md` (grep "real-user"); repo `docs/submission/HONESTY_REPORT.md` lines 9 and 71, `BUILD_LEDGER.md` lines 240 and 431–433 (plus greps for §12.2), `CLAUDE.md` §12 (lines 164–172); cluster reports F1 lines 14–18, A1 lines 122–126, D lines 206–209, G1 §4; `w2_inputs.json` (the G1-21, G1-23, G1-26, G1-28, G1-49, G1-55, G2-14 and G2-20 records, the ID lists and the refuted lists); `MCSA_Toolchain_Harmonised_v1.md` lines 1–18 and §8b (grep).

**Not read in full in this step (stated, not hidden):** the canonical decisions file (only the lines above); the cluster reports (only the lines above); `w2_inputs.json` (only the records above); `BUILD_LEDGER.md`, `HONESTY_REPORT.md` and `CLAUDE.md` (only the lines above); the Toolchain doc (lines 1–18 and §8b).

| # | Finding (severity) | What I did | Re-check at source |
|---|---|---|---|
| 1 | **[Police and ambulance wording superseded by "Correction (31 Oct)" row 1.]** §12.3 pilot gate says "no live crisis path for pilot men", not "no pilot"; it conflicts with the LOCKED help rule, and G2-20 words the gate differently (BLOCKING) | **Fixed.** §12.3 now says: the pilot (M3) does not start, and no real man takes part in it, until ethics approval is received, a named clinician is on the rota, **[WITHDRAWN 31 Oct, do not apply; use Correction (31 Oct) row 1]** ~~the numbers are checked by a person (police and ambulance: see row 3)~~, and the clinical rules are signed and legal opinions received (v4's real-user gate as the F13 notice quotes it). A new bullet says the help card and its numbers are never switched off for anyone (LOCKED). §9.w2's note was updated to match. touches=LOCKED as a flag only; nothing LOCKED was changed. **[WITHDRAWN 31 Oct, do not apply; use Correction (31 Oct) row 1]** ~~**Corrected G1-26 text (v6 §E M3):** "**M3 start gate (new):** the pilot does not start, and no real man takes part in it, until all of these are true: ethics-committee **approval** received (not just submitted); a **named clinician** on the on-call rota for the whole pilot window; the crisis numbers checked by a person (the police and ambulance lines checked against their published source, not test-dialled, until the operator rules); and the clinical rules signed and legal opinions received. The help card and its numbers are never switched off for anyone (LOCKED)."~~ The §G on-call line is unchanged. **[WITHDRAWN 31 Oct, do not apply; use Correction (31 Oct) row 1]** ~~**Corrected G2-20 cell (2):** "v6 states no real-user gate; it must carry the same M3 start gate, word for word."~~ | Canonical 128–130 ("Testers use synthetic accounts. 'I'm not safe' shows the real numbers and a clearly labelled demo ticket. Live on-call starts only with a **named clinician** and **ethics approval**"), 604 ("LOCKED: reachable in 3 taps or fewer from the first screen, offline"), 720, 64. F13 notice line 12: "The real-user gate says 'clinical rules signed and legal opinions received' but not '**ethics approval received**'". |
| 2 | **[Superseded 31 Oct: wave-1 rows and plan sections now written; §9.w1 now lists E-04 and E-08 only (E-02, E-37 refuted; E-10 unconfirmed)]** Neither document is complete; w1 rows and plan §1–8, 10, 13 are missing; w1 findings 1 and 2 still open (BLOCKING) | **Not fixed; partly addressed.** Both titles and status blocks now say **NOT ACCEPTED** and why. I did not write the wave-1 rows or plan sections 1–8, 10 and 13. The wave-1 verified-changes input does not exist, so writing them now would state unverified reviewer output as register fact, which is filling gaps. It is also a structural job of its own (more than 81 resource rows plus whole plan sections), not a fix. **Needed next:** finish the wave-1 verified-changes input; write one register row per resource in the A1–F2 reports; write plan §1–8, 10 and 13 (with a toolchain section pointing to `MCSA_Toolchain_Harmonised_v1.md`); then run a fresh prosecution of both documents. | `ls /home/claude/rev/*.json`: no `w1_inputs.json`. p01–p15 joined still fail `json.loads` ("Expecting value: line 16 column 1 (char 109717)"). My re-count of table verdict rows (keep/revise/retire/merge): A2 24, B 21, E 9, F1 16, which matches the finding. F2 uses mixed labels ("keep (minor revise)"), so my pattern found 4, not the finding's 11. Not re-counted further. |
| 3 | **[The "checked against their published source, not test-dialled" wording is superseded by "Correction (31 Oct)" row 1.]** Demo answer says the 4 Sep check "cannot be evidenced"; "until a person dials them" silently resolves the police/ambulance dial conflict (MINOR) | **Fixed.** §12.2 demo answer now: "On 4 September the numbers were compared with SADAG's directory and findahelpline.com. None has been confirmed by phone yet, so we treat all seven as unconfirmed." The source is named, and the card line is left to wave-1 D-25 (not changed here). New §11.w2 item 26 puts the dial-or-never-dial question to the operator. **[WITHDRAWN 31 Oct, do not apply; use Correction (31 Oct) row 1]** ~~Until he rules, the plan asks for the police and ambulance lines to be checked against their published source, not test-dialled. That is a proposal on a decided line (touches=decided, canonical 61), not a change. The gate (row 1) uses the same caveat.~~ **Corrected G1-49 text** (added after step 4): *If asked about "Numbers checked 4 September 2026": "On 4 September the numbers were compared with SADAG's directory and findahelpline.com. None has been confirmed by phone yet, so we treat all seven as unconfirmed."* | `claude__MCSA_Screen_Design_System_v2.md` line 12: "Crisis numbers were verified 4 Sep 2026 against SADAG's helpline directory and findahelpline.com". F1 finding 5: "4 Oct P0-09: never dial the police and ambulance numbers ... it needs the operator". A1-06 proposed "Never test-dial the Police or Ambulance lines". Canonical 61: "a human dials them before launch". CLAUDE.md §12 item 4: "a human dials them". |
| 4 | §11.w2 item 20 date "18 Sep" is wrong; "project documents" drops "claude/" (MINOR) | **Fixed** in item 20, and noted under G2-27 in W2.3. **Corrected wording:** "Project claude/ documents from 4 Sep 2026 (earliest created_at seen: claude/MCSA_Screen_Design_System_v2.md); root project uploads from 1 Sep 2026; docs/consolidation/* from 3 Oct; still being written on 30 Oct. List them with dates on the signing day. (created_at is the upload date, which may be later than authorship.)" The docs/consolidation date is the verifier's figure and was not re-checked (that folder is excluded). | project_info: `claude/MCSA_Screen_Design_System_v2.md` 2026-09-04T23:47; `claude/MCSA_Sticker_Research_v1.md` 2026-09-16T15:07; `claude/MCSA_Avatar_Builder_Spec_v1.md` 2026-09-16T17:21; `MCSA-Revenue-Strategy.docx` 2026-09-01T20:35. |
| 5 | Item 17 "No cost doc lists" native-speaker recordings is false (MINOR) | **Fixed.** Item 17 now says recordings are partly costed in v6 (voice-overs R2,056, estimate, languages not stated; studio time R12,800, isiXhosa and Setswana only). en-ZA, zu-ZA and af-ZA sit on the Azure TTS line (item 11). Only owncast, the huddle relay and USSD are uncosted. I did not use the finding's "the other three languages are uncosted", because v6's voice-over line does not name its languages. | TIA v6 §E M2: "voice-overs, 10 h × R205.58 (*estimate*): 2,056"; "studio time, 8 h × R1,600 excl. VAT (Bigmouth Studios, v3), isiXhosa and Setswana only: 12,800"; "Azure neural text-to-speech, en-ZA, zu-ZA, af-ZA ... 89". Recomputed: 10 × 205.58 = 2,055.8; 8 × 1,600 = 12,800. |
| 6 | Route 2 called "the padding the operator's instruction asked to avoid" as fact (MINOR) | **Fixed** in §12.3 Routes and §11.w2 item 9. Route 2 now "may conflict with the 22 Oct instruction as v6 paraphrases it"; the operator decides; all three routes stay open. touches=operator_words as an interpretation only; no operator text rewritten. **Corrected G1-28 note for v6:** "*Note: Route 2 may conflict with the 22 Oct instruction as paraphrased above ('rather than padding back to R1,000,000'). The operator says whether a named contingency counts as padding.*" | v6 header: "**Operator instruction (22 Oct):** ... list the contingency honestly after recalculation rather than padding back to R1,000,000" (no quote marks; Claude's wording); v6 §A: "So there are three honest routes". Canonical grep for TIA / ontingency / padding / R1,000,000 / Route [123]: no TIA hit (one unrelated "padding" at line 676, on CSS). |
| 7 | G2-14 business-model draft claims "decided lines only" but carries a non-canonical "State of SA Men" line (MINOR) | **Fixed** in §12.1. **Corrected G2-14 text:** status line "**Status:** decided lines from `claude/MCSA_CANONICAL_DECISIONS.md`, plus one line from `claude/CORRECTION_NOTICE_F7_overclaims.md` (Q73), marked where it appears. Where it disagrees with the canonical file, the canonical file wins." and the line "The first intelligence product is the 'State of SA Men' report (per CORRECTION_NOTICE_F7, following Master Prompt Q73; not yet in the canonical file)." Alternatives kept open: drop the line, or the operator adds it to the canonical file. | `grep -rn "State of SA"` in the corpus: hits only in Intelligence_Platform_Strategy (lines 97, 165), CORRECTION_NOTICE_F7 line 8 ("The Master Prompt (Q73) puts the 'State of SA Men' report first") and CORRECTION_NOTICE_remaining_docs line 20; none in canonical. |
| 8 | Plan lines say changes are done though nothing was applied (MINOR) | **Fixed** with row 11. | As row 11. |
| 9 | HONESTY_REPORT contradicts itself on the §12.2 lift; G1-55 keeps "lifted 23 Sep" (MINOR) | **Fixed.** New §11.w2 item 25 (operator) and an updated §12.2 hosting line. One correction to the finding: the 23 Sep lift **is** recorded. Ledger line 431 says "**deployment approved** (§12.2 lifted for one Fly.io app + one Postgres in `jnb` ...)". Line 240, in the earlier L19 entry (22 Sep), says "never lifted". So the contradiction is between a recorded lift and later "never lifted" statements, not an unsourced heading. **Corrected G1-55 text:** "## 7. Deployment — prepared, not deployed" followed by the line "The ledger records a §12.2 lift on 23 Sep for one Fly.io app and one Postgres in `jnb` (BUILD_LEDGER.md, L36, 23 Sep), but item 1 of this report says §12.2 was never lifted, and since 19 Oct the operator's record says no paid hosting is chosen, Fly.io has no free tier, and the demo runs from the laptop. Treat deployment as a §12.2 stop until the operator confirms in writing." Item 1 needs the same operator answer. | HONESTY_REPORT line 9: "a hard stop (§12.2) that was never lifted"; line 71: "§12.2 lifted 23 Sep for one Fly.io app + one Postgres in `jnb`"; BUILD_LEDGER line 240 and line 431 as quoted; canonical 59. |
| 10 | "At the top of the well-sourced options" is inaccurate: FLUX.2 [max] at $0.07 is from a credible source (MINOR) | **Fixed** in §12.3 "Wording fixes". **Corrected G1-21 text:** "**Costed at $0.067 (Gemini 3.1 Flash Image, 1K, Google's own page) — deliberately near the top of the listed 1K prices.** Two listed options cost more: FLUX.2 [max] at $0.07 (BFL help page) and gpt-image-1.5 High at $0.133 (on a page that marks the model deprecated). At 5,000 images, $0.009 to $0.067 is a spread of $290 (≈R4,780); to $0.133 it would be $620 (≈R10,220)." **Corrected G1-23 text:** "The price ($0.067) is near the top of the listed 1K options, deliberately, so the line is robust if volume runs over; two listed options are dearer (FLUX.2 [max] $0.07, gpt-image-1.5 High $0.133; see §B)." | v6 §B table: "FLUX.2 [klein] 4B ... $0.014 \| BFL help page — cheapest credible"; "FLUX.2 [max] \| $0.07 \| BFL help page"; "gpt-image-1.5, High \| $0.133 \| same page, same caveat" (deprecated). Recomputed: 290 × 16.4796 = 4,779; 620 × 16.4796 = 10,217. |
| 11 | §12 describes changes as done; no owner, gate or order for applying them (BLOCKING) | **Fixed.** Every §12 line that cites a change ID now says "to be ..." / "not yet done". The MOI line shows the doc's current wording ("signing copy version 1"); the G2-17 line says the numbers are still typed. Lines that describe things already true (the Brief, Competition Audit, Revenue Strategy, Business Audit and Risk plan are already behind existing notices; Website Copy v2 is retired) are kept, and the roadmap PNG is marked as having no notice yet. §12.0 says all changes are proposals. **New §12.8:** state today; owner and gate **not recorded anywhere**, so a clearly labelled Claude proposal (Claude applies in a separate step the operator starts; touches=decided waits for his yes; LOCKED goes to him and the lawyer); order with G2-17 and G2-21 first. I did not state "owner: Claude" as fact, because no record names one. | Register line 11 (now 13): "No project doc, repo file or laptop file was changed". MOI corpus line 5: "signing copy version 1 · October 2026". Project listing: SUPERSEDED_NOTICE files exist for the Revenue Strategy, Business Audit, Risk plan, Strategic Entry Brief, Competition Audit and Website Copy v2; none for `MCSARevenueRoadmap 1.png` (G2-13 verifier: "No notice for the PNG exists"). |
| 12 | **[Superseded 31 Oct: wave-1 rows and plan sections now written; §9.w1 now lists E-04 and E-08 only (E-02, E-37 refuted; E-10 unconfirmed)]** §9 says "None" though wave 1 changed four decided items (BLOCKING) | **Fixed.** Added §9.w1 (E-02, E-08, E-10, E-37; awaiting the operator; no verifier record) and pointed to the Toolchain doc's eight-item decide list. §9.w2 "None" is now "None in wave 2". §12.7 item 13 covers them. | `MCSA_Toolchain_Harmonised_v1.md` §8b rows (lines 150–153) and decide-list item 7 (line 14): "Accept the four changes to decided items in §8b ... waiting for your yes". |
| 13 | "Ask must be at least R910,095" holds only after the Manus/image-API move (BLOCKING) | **Fixed** in §12.3, using v6's exact enabling totals rather than the finding's estimates. If CPUT accepts the move: R910,095. If not: R957,475 (Standard); R1,135,455 (Extended), above the R1,000,000 ceiling. Both assume the added money is project activity. | v6 §A: enabling R191,495 (Standard), R227,091 (Extended), R182,019 (reclassified); "the ask must be **at least R910,095**". Recomputed: 5 × 182,019 = 910,095; 5 × 191,495 = 957,475; 5 × 227,091 = 1,135,455; 191,495 ÷ 785,410 = 24.38%; 227,091 ÷ 821,006 = 27.66%. |
| 14 | G1-11, G1-12, G1-15, G1-30 missing without a trace (MINOR) | **Fixed** as far as the record allows. An "ID gaps" line under Counts says they appear nowhere in `w2_inputs.json` or the G1 report, and that **the reason is not recorded**. I did not write "never issued" or "withdrawn", because neither is evidenced. | Python search of `w2_inputs.json` for `funding-11/12/15/30`: no hits. G1 report §4 goes from "G1-10" to "G1-13", "G1-14" to "G1-16", "G1-29" to "G1-31". G2 01–29 all present (verified plus refuted lists). |
| 15 | Unexplained jargon; "§12.2 stop" collides with the plan's own §12.2 (MINOR) | **Fixed.** "§12 / §12.2 stop" now reads "CLAUDE.md §12 stop" in the plan's own text. A "Terms used in this plan" glossary under §12.0 covers CLAUDE.md §12 stops, LOCKED, enabling/80-20, M0–M4, s4.7, Q-D3, ledger Lnn, A/C clusters, converter seam, and dominance and zero checks. The last is marked "named but not defined in the canonical file" rather than defined from guesswork. Quoted source text (for example "§12.2 lifted" in item 25) is left as written. | CLAUDE.md §12 items 2–5 (lines 166–170); T&Cs Verified: "Each Applicant may submit one (1) entry only"; canonical 53 (Q-D3), 552; v6 §A (80/20) and §C (milestone names); G2-29 verifier (Phone.svelte "GENERATED by tools/convert-mockup.mjs"). |
| 16 | §12.7 omits operator items and puts the route ahead of the CPUT facts (MINOR) | **Fixed.** §12.7 is now an ordered 13-step list of every operator-owned item in §11.w2 and §9: safety first (items 26, 25), then CPUT items 7 and 8, before the route (9). | Plan §11.w2 owners re-read: operator items 1, 3, 4, 7, 8, 9, 10, 12, 15, 16, 25, 26; operator and lawyer 18; lawyer 19; §9 G1-57, G2-16 and §9.w1. |
| 17 | Confidence "high on quotes" overstates (MINOR) | **Fixed.** §12.0 confidence now: high for TIA v6, the T&Cs doc (re-read in this step), the Running Costs doc and corpus files; **medium** for quotes from the 13 of 16 project docs that were not saved to the corpus, because whether a verifier re-read them is not recorded. | Register W2.4: "Thirteen of the sixteen project docs were not saved to /home/claude/corpus/project (transcription risk); a verifier must re-read them with project_read." Nothing in the register records that re-read. |

**[Superseded 31 Oct: wave-1 rows and plan sections now written; §9.w1 now lists E-04 and E-08 only (E-02, E-37 refuted; E-10 unconfirmed)]** **Still open after this pass:** row 2 (both documents NOT ACCEPTED: wave-1 input, wave-1 rows and plan §1–8, 10 and 13 missing), plus the w1 log's findings 1 and 2. Operator rulings are now needed on §11.w2 items 25 and 26. A fresh prosecution of both documents is needed once they are complete. Nothing LOCKED was changed (row 1 is a flag that tightens the gate). No operator words were rewritten (row 6 is an interpretation note only).

## Correction (31 Oct, wave-2 final check)

Scope: the pilot safety gate and the police and ambulance lines. Only `MCSA_Master_Plan_v1.md` and this register were changed. No project doc, repo file or laptop file was changed. No phone number is typed here.

| # | Finding (severity) | What I did | Re-check at source |
|---|---|---|---|
| 1 | The pilot gate and the demo answer let the police and ambulance lines be "checked against their published source, not test-dialled, until the operator rules". That quietly applied one side of an open operator decision on a LOCKED rule (BLOCKING) | **Fixed.** Plan §12.3 gate now reads "every crisis-card number dialled by a person before launch, every line included", plus a line that any proposal to treat the police and ambulance lines differently is an open operator decision (§11.w2 item 26), not applied. Also fixed: §12.2 (G1-49 dial sentence), §9.w2, §11.w2 item 26, §12.7 item 1, §12.8. W2.2 rows G1-26 and G2-20 are now touches=LOCKED (flag only). Review log (w2) rows 1 and 3 are marked superseded on this point. **Corrected G1-26 text (v6 §E M3):** "**M3 start gate (new):** the pilot does not start, and no real man takes part in it, until all of these are true: ethics-committee **approval** received (not just submitted); a **named clinician** on the on-call rota for the whole pilot window; every crisis-card number dialled by a person before launch, every line included (canonical: 'a human dials them before launch'); and the clinical rules signed and legal opinions received. The help card and its numbers are never switched off for anyone (LOCKED)." The §G on-call line is unchanged. **Corrected G2-20 cell (2):** "v6 states no real-user gate; it must carry the same M3 start gate as G1-26, word for word." | Canonical corpus copy line 61: "**Crisis numbers:** never typed from memory; a human dials them before launch."; line 114 (the police and ambulance numbers): "still to be dialled by a human". Repo `CLAUDE.md` line 169 (§12 item 4): "Crisis-number re-verification: present the numbers found in the mock-up/design doc; a human dials them; only then are they marked verified in the build." |
| 2 | Wave-1 verified changes would apply the same unresolved choice (BLOCKING) | **Held.** A1-06 (master prompt P0-09 and Q8) and A2-08 (SESSION_STATE proposal): held, not applied, touches=LOCKED. A1-33: adopted with a carried correction (not yet applied): "(not yet dialled by a person)" in place of "(never test-dialled)". Each is marked in its W1 entry. | A1-06 verifier note: "canonical 19 Oct (line 114) says the police and ambulance numbers are 'still to be dialled by a human'. This change contradicts that parenthetical, so the operator should reconcile the two." A2-08 verifier note: "§12.4 says 'a human dials them'". |

**Still open:** the operator's ruling on §11.w2 item 26. Until then the canonical record stands as written. A fresh check of both documents as wholes is still needed.

## Review log (final)

Scope (31 Oct): 19 review findings applied (rows 12, 13, 14 and 19 overlap rows 2 and 3, 3, 9 and 11; each overlap is handled once and cross-referenced) to `MCSA_Master_Plan_v1.md`, this register and `MCSA_Toolchain_Harmonised_v1.md`. Only those three files, all under `/home/claude/rev/`, were changed. No project doc, repo file or laptop file was changed. No phone number is typed here; lines are named only. No `.env` file was opened.

**Limits first.** Each fix was re-checked at source before writing, but I did not re-read the three documents end to end afterwards, and nobody who did not write them has checked them as whole documents. So they are still **not accepted** (Master Plan Status line and §13 item 5). Sources re-opened in this step: the canonical corpus copy (lines 61, 72, 114, 429, 809, 810, plus greps); `w1in/E_tools_and_repos.json` (verified, uncertain, refuted and E-DOC records); `w1parts/E_tools_and_repos_register.md` §2 to §6; `w1parts/F2_evidence_and_research_register.md` (WebFetch lines); all `w1in/*.json` (the `touches` field of every verified change); the local copy of the Resource Catalogue (chaos-maker, Toxiproxy and toolchain rows only).

**Decisions:** nothing LOCKED was changed. No decided item was newly changed by Claude in this step. E-04 was added to the Toolchain doc's §8b only to match Master Plan §9, where it was already listed as "Claude changed this decision" (old, new, evidence, trade-off and undo are in that row). The operator's own words were not rewritten; operator-words items are now fenced off (row 4).

| # | Finding (severity) | What I did | Re-check at source |
|---|---|---|---|
| 1 | A1-33 New text and Review log (w2) rows 1 and 3 still held the withdrawn police-and-ambulance wording as ready-to-copy text (BLOCKING) | **Fixed.** A1-33 New text now reads "The Police and Ambulance lines have no primary-source verification on file (not yet dialled by a person)." The verifier note gained a line saying its accepted wording is withdrawn. In Review log (w2) row 1, the gate sentence, the old "Corrected G1-26 text" and the old "Corrected G2-20 cell" are struck through behind "WITHDRAWN 31 Oct, do not apply; use Correction (31 Oct) row 1"; the same is done for the police-and-ambulance sentences in row 3. The W1.0 A1-33 row marks the old wording WITHDRAWN. | `grep -n "test-dial\|published source\|test call\|never dial"` after the edit: every hit is in a HELD entry (A1-06 lines 191 to 209; A2-08 lines 1412 to 1417), a WITHDRAWN marker, the Correction (31 Oct) finding text that describes the withdrawal, or an F1 register reason that describes a conflict in a source doc (lines for the canonical and Weaknesses rows); none is replacement text to apply. Canonical 61 "a human dials them before launch" and 114 "still to be dialled by a human" re-quoted. |
| 2 | Toolchain doc asks for a yes on refuted E-02, E-37 and unconfirmed E-10; §8b has no undo column (BLOCKING) | **Fixed.** Decide item 7 now offers only E-08 and E-04. §8b is retitled "Claude changed this decision", has a "How to undo" column, and holds only E-08 and E-04 (undo text taken from Master Plan §9). E-02 and E-37 moved to "Refuted, needs rework" with the verifier's reason; E-10 to "Unconfirmed". §8 rows ESLint/Prettier and OpenTelemetry are labelled "Proposal, not verified"; the ECC row says E-37 is refuted and not offered. §1 clash row, §3 monitor row, §5 "Not installed now" and §12 ECC and Prettier bullets aligned. | E json: verified touches=decided are E-04 and E-08 only; E-10 in `uncertain`; E-02 and E-37 in `refuted` (E-02: "@types/pg is not approved ... a new gated step would turn the CI report gate red"; E-37: "makes method tools unconditional ... before their copies have §12.3 approval"). E register §2 E-04 and E-08 entries re-read for old/new/evidence. |
| 3 | The two documents disagree on tools: CI type check "now"; decide items 3 to 6 rest on refuted changes (MINOR) | **Fixed in both.** Toolchain §4 CI step now: "type check (new; only after a recorded baseline or ratchet for the 489-error backlog; no verified fix yet ...)"; §3 TypeScript row, §8 and §10 match. Decide items 3 (osv-scanner part), 4 and 5 now say "not for a yes yet ... needs a fresh verifier before the §12.3 ask"; §9 statuses match. Master Plan §4 gained the same item-by-item list with the same status. | E-35 and E-02 verifier notes: Backend spec M-1 "489 errors"; "needs a baseline or ratchet". E refuted list: E-01 (TDD skill copy broken link), E-05 (osv-scanner deps.dev), E-07 (Playwright CLI flags). E register §6: E-DOC-01 to 03 are Claude's corrections in this file; no verifier record found for them. |
| 4 | §2.10 and §13 step 4(d) let a general "go" touch the operator's own words (MINOR) | **Fixed.** §2.10 opens with a line naming A1-55, A2-23, A2-54, B-69, D-20, D-21, D-24, D-35 and F1-32: "only with his specific yes; added beside his text, never replacing it"; each item is also tagged where it appears. §13 step 4(d) now excludes operator-words items (§11.1 items 14 and 15). | Script over `w1in/*.json`: the verified changes with touches=operator_words are exactly these nine (D-19 is touches=none). |
| 5 | Autoplay stated stricter than the decision (MINOR) | **Fixed** in §3 and §7: "next-lesson autoplay only on Wi-Fi and not in battery saver; he can turn it on anywhere (canonical 25 Oct) [A1-37; the CLAUDE.md wording should add "unless he turns it on"]". §9's A1-37 trade-off already said this; unchanged. | Canonical line 429 re-read: "**Autoplay:** next-lesson autoplay only on Wi-Fi and not in battery saver; he can turn it on anywhere." |
| 6 | First-use voice notice shown as decided (MINOR) | **Fixed** in §5: "**Proposed (canonical 19 Oct, not yet decided):** a one-line notice the first time he uses voice; typing and the numbers always work without it." | Canonical line 72 re-read: "**Proposed:** a one-line notice the first time he uses voice; ...". The 19 Oct date is the section the plan's voice bullet already cites ("allowed everywhere (19 Oct)"); not re-derived beyond that. |
| 7 | WhatsApp row hours stated flatly though unconfirmed (MINOR) | **Fixed** in §2.2 item 15 and §5: "per the sadag.org home page as read by WebFetch on 30 Oct; the operator confirms before any label or hours change". | F2 register: "sadag.org was read through WebFetch, which summarises the page with a smaller model, so the sadag.org labels and hours need a person to confirm" and the unconfirmed-list line. |
| 8 | Resource Catalogue has no verdict; it marks chaos-maker and Toxiproxy "Adopted" against E-08 (MINOR) | **Fixed.** New W1.6 row for `claude/MCSA_Resource_Catalogue_v1.md`: revise; if E-08 is accepted, both rows become "Not now (E-08)". Master Plan §4 says the catalogue follows E-08. I did **not** re-run the finding's "all 191 rows have a verdict" script; I confirmed only that the catalogue appeared nowhere in the plan or register (grep). | Local catalogue copy: chaos-maker and Toxiproxy rows end "Adopted" (lines 73, 75). The project copy was not re-read; the row says so. |
| 9 | Old Review log (w2) rows 2, 12 and "Still open" carry no superseded marker (MINOR) | **Fixed.** Each now starts "[Superseded 31 Oct: wave-1 rows and plan sections now written; §9.w1 now lists E-04 and E-08 only (E-02, E-37 refuted; E-10 unconfirmed)]". Same job as row 14. | Master Plan §9.w1 E table has rows E-08 and E-04 only, plus "Not used: E-02 and E-37 (refuted), E-10 (unconfirmed)". |
| 10 | Technical terms not explained (MINOR) | **Fixed.** §0.5 gained plain lines for X25519MLKEM768, HMAC, SBOM, SLSA, "2^-32 vs 1/256" and CDP throttling, labelled as Claude's own explanations, not project decisions. | 2^32 = 4,294,967,296 (about 4.3 billion), recomputed. "SLSA Level 1" from §4 (L86, A1-15); "recomputable by anyone with the account list" from §2.4 (B-42, B-64). |
| 11 | §12.3 bullet cites a memory-sourced date it never states (MINOR) | **Fixed** by deleting the clause; the bullet now ends "(G1-18.)". The date stays only in the register's unconfirmed list (W2.4), labelled as from project memory. | `grep "submitted by 29"`: now only in register W2.4 (two lines), not in the plan. |
| 12 | Toolchain doc still asks for refuted work, says "Type check now", and line 5 does not say which rows rest on refuted changes (BLOCKING) | **Fixed** with rows 2 and 3. Line 5 now names the rows that rest on refuted or unconfirmed changes, and says "three corrected (E-DOC-01 to 03), one already correct (E-DOC-04)", with no separate verifier record for the three. | E register §6: "3 corrected in place, 1 (E-DOC-04) already correct". `grep -n "489"` in the Toolchain doc now has hits in line 5, §3, §4, §8, §8b and §10. |
| 13 | The two documents give different approval lists (MINOR) | **Fixed.** Master Plan §11.1 item 12 now lists each Toolchain decide item 3 to 6 with its status (pending with verified basis, or not offered because it rests on refuted E-xx); repomix [E-13] added to the §12.3 list. | E-13 is in E's verified list (repomix, touches=none). Toolchain decide items 3 to 6 re-read after the edit. |
| 14 | Review logs (w1, w2) end with "still open" lines that are false now (MINOR) | **Fixed.** A dated "History. Superseded on 31 Oct" line opens each log; w1 rows 1, 2 and 8 and its "Still open" line carry superseded markers. Rows kept as history. | Master Plan has §0 to §13; register has W1.1 to W1.8; E verifier record exists. `grep "NOT ACCEPTED"` in the plan: none before this step (the new Status line says "Not accepted"). |
| 15 | The top-level limit is buried at the end (MINOR) | **Fixed.** Status line now says "Not accepted: no fresh reviewer has checked this plan and the register as whole documents (§13 item 5)", followed by a short "Start here" box: what Claude changed (35 items, §9), the 3 held safety items, the first four rulings, and the next step. | 35 recounted from §9.w1: A1 22 + A2 1 + C 3 + D 5 + E 2 + F2 2 = 35, matching §11.1 item 8. The four rulings copied from §13 item 2. |
| 16 | Tier-1 items "Queue order" and "Shared rate limits" are bare titles (MINOR) | **Fixed without inventing content.** Each now says it is not covered by the wave-1 or wave-2 verified changes, that its spec and current state were not checked here, and that its source is canonical line 809 (Finding C8), which Claude Code reads before the loop. Item 4 also points to B's note that the STPA file lacks an "unauthenticated flood" entry (B-58 refuted). | Canonical 809 and 810 re-read. Register grep for "queue order", "rate limit", "flood": only the B STPA row and the C build-order quote; no change covers either item. |
| 17 | Confidence for A1's unsaved docs not treated like wave 2 (MINOR) | **Fixed.** §0.3 gained: "Medium on quoted current text from the Master Prompt v2, Master Build Plan v1 and Consolidation v1 (A1 ...): not saved to the corpus; whether a verifier re-read them with project_read is not recorded." | §0.2 A1 line and §12.0 confidence line re-read. |
| 18 | "Applied" used in two senses (MINOR) | **Fixed.** Register table columns renamed "Adopted into the plan (not yet applied to the doc)" (8 tables) and the note that names the column; A1-33 status now "Adopted with a carried correction (not yet applied)". The register header records the rename. Plan §0.1 now defines "adopted" and "applied". | `grep -c "Applied changes"`: 8 table headers plus 1 note before; after, the hits are the rename notes and one D register reason ("Applied changes reach it only through overrides and generators", docs/extracted row), left as written because it is group text. Plan grep for "applied": every remaining use means a change made to a source doc (none made) or is quoted text. Older log rows that say "applied" (for example Correction (31 Oct) row 2) are history and were left as written. |
| 19 | Same as row 11 (MINOR) | **Fixed** by row 11 (clause deleted). | As row 11. |

**Unconfirmed (not used as fact):**
- The project copy of the Resource Catalogue matches the local copy read here (not re-read from the project).
- The finding's "all 191 register rows have a verdict and every project doc matches a row except the Catalogue" (script not re-run here).
- Claude's three corrections in the Toolchain doc (E-DOC-01 to 03): no verifier record; the decide items that rest on them are not offered until a fresh verifier checks them.
- Whether the Catalogue's other "Adopted" rows (for example playwright-mcp, osv-scanner) need the same follow-the-Toolchain change.

**Still open:** a fresh whole-document check of all three files by a reviewer who did not write them; then the operator's rulings in Master Plan §13 item 2, starting with the police and ambulance lines (§11.w2 item 26). Until he rules, every crisis-card line is dialled by a person before launch.
