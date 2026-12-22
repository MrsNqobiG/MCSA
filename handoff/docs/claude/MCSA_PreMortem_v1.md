# MCSA pre-mortem v1 (7 Nov 2026)

**The exercise:** it's six months after launch and MCSA has failed, or worse, a man was let down when it counted. Working backwards: what went wrong, how would we have seen it coming, and what stops it?

**Status:** PROPOSAL. The operator asked for it on 7 Nov. Mitigations marked "decided" or "built" cite their source; everything else is a proposal.

## Limits (read first)
- **No list catches everything.** This one covers the failures I could trace from the project's records and this week's reviews. It is a starting register, to be extended by the clinician, the lawyer, a pen tester and real men in the hallway test.
- **The build status comes from the Master Plan v1** (state at commit b467b27, 20 Oct) and the reviews of 6–7 Nov. I didn't re-read the code for this document.
- **Earlier registers are folded in, not repeated in full:** Weaknesses and Threats v1 (W-ids), the Master Plan (MP §), the repo's STPA crisis-path hazard file (`docs/safety/stpa-crisis-path.md`), the emergency targets (T-ids) and the data self-defence spec (D-ids).
- **Severity:**
  - **S1:** could harm a man, put a life at risk, or expose sensitive data.
  - **S2:** serious loss of function or trust.
  - **S3:** cost or annoyance.

**Sources cited:** MP = `MCSA_Master_Plan_v1.md`; W = `MCSA_Weaknesses_Threats_v1.md`; canon = `MCSA_CANONICAL_DECISIONS.md`; T = `MCSA_Emergency_Targets_Research_v1.md`; DSD = `MCSA_Data_Self_Defence_Spec_v1.md`; START = `00_START_HERE.md`.

---

## A. System safety: the help and crisis path

| # | What went wrong | Early warning | Mitigation | Status | Sev |
|---|---|---|---|---|---|
| A1 | A new or restyled screen lost the Help route | the help-first test fails or is skipped | Help-first e2e on every route; part of every screen's definition of done | built (`help-first.spec`); extend to every new screen | S1 |
| A2 | The help card stopped working offline or with JavaScript off after the restyle (as in Manus's prototype, measured 7 Nov) | the card's size grows; JS-off render is empty | A guard test before any restyle: numbers render with JS off, offline, under 50 KB | repo card built; guard test planned (START 2b) | S1 |
| A3 | A wrong or out-of-date number was shown | "checked on" dates go stale; a line changes on the provider's site | Numbers only through the generator; human dial before launch (police and ambulance checked against their official source, 31 Oct); "not yet checked" labels; provenance fields; a fixed re-check schedule (proposal: every 3 months, by a named person) | partly decided; GBV provenance and the WhatsApp relabel open (MP §2.2 #14–15) | S1 |
| A4 | Tapping the heaviest face didn't show the help card | the e2e heavy-tap test | Card first, numbers first, straight after the tap; Tier-1 test | decided 20 Oct; not built (START 2a) | S1 |
| A5 | "I'm not safe" made a ticket, but no person was alerted | tickets age with no claim | The notification outbox, with alerting as its first job (push, then SMS if unclaimed, then escalation); one ticket gives exactly one alert per on-call expert | **missing** (MP §2.2 #7; sender is a §12.3 stop) | S1 |
| A6 | A counsellor claimed a ticket and then went silent | claim age with no message | The lease returns the ticket; the backup roster is alerted (gameday "claimed, then silent") | planned (MP §5) | S1 |
| A7 | At 2am nobody was free, and the app had implied someone would answer | copy promises a person | Honest copy everywhere; "no counsellor free → numbers"; the tour never promises a person | decided (W E1; MP §5) | S1 |
| A8 | A flaky line created duplicate check-ins and tickets | duplicate rows | One-time `client_ref` (DG1) | **not built** (MP §2.2 #1) | S2 |
| A9 | An offline crisis request was lost | queue items vanish on reload | F-009 A+B: in-app retry, encrypted on the phone until signal, crisis first | **not built** (MP §2.2 #3) | S1 |
| A10 | Check-ins were sent before a crisis request | queue order in tests | Queue order: crisis, then consent, then check-in | **not built** (MP §2.2 #2) | S1 |
| A11 | Under load, the server shed the ticket check | load-test results | `/expert` and `GET /api/me` are never shed (exact path match) | planned (MP §2.2 #8) | S1 |
| A12 | Fake-distress floods buried real requests | sudden velocity spikes | Shared rate limits with flood protection; grouped floods for humans; never block the numbers | **not built** (MP §2.2 #4; W P4–P5) | S1 |
| A13 | A background job ran twice (double alerts or purges) | duplicate audit entries | One transaction-level advisory lock per sweep | planned (MP §2.2 #5) | S2 |
| A14 | Distress items reached the wrong roles | an access-log review | The rota decided 31 Oct (on-call plus staff moderators with exposure limits, plus logged admin break-glass); code narrowed test-first | code doesn't match yet (MP §2.2 #10) | S1 |
| A15 | An anger or harm-at-home post went public before a person saw it | the moderation-queue age | Held until a human looks; jumps the queue; risk to others goes to on-call (19 and 25 Oct) | decided; not all built | S1 |
| A16 | A disclosure in isiZulu or isiXhosa was missed by the English word list | missed-item reviews | Human-sourced word lists per language; never claim coverage we don't have; Help always visible | English only today (MP §5) | S1 |
| A17 | Someone with access to his phone saw his help history or care thread | — | PIN and quick exit; the merged "Is this you?" screen; neutral notifications | decided; partly built | S1 |
| A18 | AI crept onto the crisis path | the ai-boundary audit fails | LOCKED rule; `ai-boundary` audit in CI; AI off | built | S1 |
| A19 | PHQ-9 item 9 above zero didn't route to a human | — | One clinician-signed rule: any non-zero answer goes to the human crisis path; Tier-1 test | for when the PHQ-9 is built (MP §2.2 #16) | S1 |
| A20 | Launch happened with no named clinician or on-call rota | — | **A launch gate:** no live crisis features without a named clinician, a staffed rota and ethics approval (hallway test is synthetic only, 19 Oct) | decided for the hallway test; launch gate is a proposal | S1 |

## B. Functionality

| # | What went wrong | Early warning | Mitigation | Status | Sev |
|---|---|---|---|---|---|
| B1 | First-time men got lost | hallway test drop-offs | R17: complete every top task with no help text or tour; watch first-time users | decided 27 Oct | S2 |
| B2 | A message showed as sent but wasn't | sent counts don't match the server's | The WhatsApp tick model; "sent" only after the server confirms (7 Nov) | decided; not built | S2 |
| B3 | A queued item landed in another account | — | Bind queue items to the account; wipe on account change | proposed (W R2) | S1 |
| B4 | Logging out with no signal left the session alive | — | "Finish when signal returns" | decided (W R3) | S1 |
| B5 | Safari or low storage deleted the card and queue | missing-card reports | `navigator.storage.persist()`, an install prompt, and the card re-cached on every visit | proposed (W R4) | S2 |
| B6 | The first install failed on a flaky line | install errors | Card first, then the shell in parts | proposed (W R5) | S2 |
| B7 | Offline didn't work on iPhones | no WebKit proof | A WebKit proof path plus a real iPhone run | open (W R6) | S2 |
| B8 | Lock-screen notifications revealed private content | — | Neutral text only; quiet hours (C38) | decided | S1 |
| B9 | Wrong or machine translations in help copy | native-review gaps | Native reviewers; no machine translation; incomplete strings marked "· EN" | decided | S1 on help screens, S2 elsewhere |
| B10 | OPEN or UNSIGNED items were built as if decided | the report lists none | Build them as labelled placeholders and list them in every report | decided (UI build prompt) | S2 |
| B11 | Booking times were wrong (time zones, double booking) | clashes | Server time is the authority; a double-booking guard; tests | not built (MP §2.2 #6) | S2 |
| B12 | Deletion or download removed too much or too little | — | Re-confirm, one tap, an undo window (value set by the lawyer); per-store deletion tests | partly decided (31 Oct) | S2 |
| B13 | Room auto-rules removed legitimate posts | appeal rate | Auto-rules can only shape or hold, never remove (24 Oct); "Ask for a second look" | decided | S2 |
| B14 | Grootman features were built before their design was decided | — | §12.6 stop: placeholders only | decided | S2 |
| B15 | Dead-end empty states and vague errors | support questions | The 7 Nov "no doubt" rules (C17, C48) | decided 7 Nov | S3 |
| B16 | An empty sponsor pool blocked men from help | waitlist growth | Crisis help is never limited; waitlist plus the free directory | decided 19 Oct | S2 |
| B17 | Challenge scoring felt unfair to new Firesides | new Firesides always lose | Watch it in the pilot (lifetime totals favour the old; flagged 29 Oct) | known trade-off | S3 |

## C. Performance and reliability

| # | What went wrong | Early warning | Mitigation | Status | Sev |
|---|---|---|---|---|---|
| C1 | Slow on cheap phones and slow networks | page weight and timing budgets fail | Targets T2/T4; a per-route JavaScript and font budget checked in CI (proposal) | proposed | S2 |
| C2 | Men's data costs went up | image bytes per screen | Photos only in Best experience; 0 KB images in Battery saver; a size budget | decided 6 Nov | S2 |
| C3 | Battery drain or lag | — | Reduced motion respected; little or no blur; calm screen | decided | S3 |
| C4 | A spike (podcast launch, news event) overloaded the server | load-test headroom | `tools/load.mjs` at a set spike size (OPEN); load-shedding never drops help (A11) | spike size OPEN | S1 |
| C5 | The database stalled rather than failed | gameday stall test | A "database stalls" scenario: `/help` still loads; the ticket API answers with a help pointer within its timeout | planned (MP §2.2 #9) | S1 |
| C6 | One region, one database, no failover | — | Backups plus a restore drill; a written recovery time | partly built (W R9) | S2 |
| C7 | The free hosting plan ended and data was erased | the plan's end date | Never the only copy; an export routine; a reminder before the end (AWS free plan: 6 months, erased 90 days after it ends) | proposed | S2 |
| C8 | CI minutes ran out | a minutes alert | GitHub's budget stop on; full browser matrix nightly; Chromium on every push | proposed (W R10) | S3 |
| C9 | Push or SMS alerts arrived late | alert-to-claim time | Escalation timers (H1); measure delivery times | proposed | S1 |
| C10 | **A stale service-worker cache showed old crisis numbers** | the card's version differs from the server's | A versioned card cache; refresh whenever there's signal; the card shows its checked date; a test that a new card replaces the old one | proposal (new) | S1 |
| C11 | Phone clocks were wrong | odd timestamps | Server time is the authority for queues, tickets and bookings | proposal | S3 |
| C12 | Phone storage ran out | storage-write errors | Store small; the card first; clear old caches; show an honest error | proposal | S2 |

## D. Cybersecurity and privacy

| # | What went wrong | Early warning | Mitigation | Status | Sev |
|---|---|---|---|---|---|
| D1 | A staff account was taken over | unusual logins | Passkeys for staff; least privilege; typed reasons; alerts on bulk views | partly built (W P6; MP §2.4) | S1 |
| D2 | A leaked recovery code opened a staff account | recovery events | The operator chose to keep H5 (31 Oct). Reduce the risk: single-use codes, an alert to the other admins on every recovery, a logged reason | decided; mitigations proposed | S1 |
| D3 | A database copy or backup was stolen | — | MCS2 encryption with keys outside the database; per-man keys; lockdown (DSD D1–D3, D6) | **not built** (MP §2.4) | S1 |
| D4 | Logs could be traced back to men | — | Keyed hashes instead of raw ids and md5 (DSD D4) | **not built** (MP §2.4) | S1 |
| D5 | An insider browsed men's records | access-log patterns | Typed reasons; every open logged; his own access log; tripwires (DSD D5) | partly built | S1 |
| D6 | Research outputs re-identified men | — | k ≥ 10, rounding, secondary suppression, dominance and zero checks, an overlapping-query guard, all logged | decided; partly built (MP §5) | S1 |
| D7 | A malicious package, skill file or hook got in | audit and scanner alerts | Pinned dependencies; npm audit; SBOM; gitleaks; read every skill file first; no third-party hooks (tools prompt) | partly built | S1 |
| D8 | Text in a repo or document steered Claude Code (prompt injection) | unexpected actions | Third-party text is data only (the precedence rule); a fresh agent reads skills first | decided | S2 |
| D9 | Cross-site scripting through posts | the no-raw-html audit | No raw HTML; CSP; fix the cached-page nonce reuse (W P10) | partly built | S1 |
| D10 | Known web weaknesses remained (32 open ASVS items) | — | Fix the top ASVS items; an independent pen test before launch | open (W P1) | S1 |
| D11 | A secret was committed | gitleaks or secret-scan finding | gitleaks (history, redacted) plus secret-scan; `.env` never read or staged | approved 31 Oct; gitleaks not yet in CI | S1 |
| D12 | Voice input sent audio offshore | — | A first-use notice; production refuses cloud recognition; typing always works | proposed (MP §5) | S2 |
| D13 | Someone used his unlocked phone | — | PIN; quick exit; be honest about the limit | decided (W P7) | S1 |
| D14 | Public endpoints were flooded | request rates | Rate limits; the help card is static and needs no server | partly built | S2 |
| D15 | His emergency location share was kept or misused | — | One-time, used only to contact emergency services, deleted, logged (19 Oct); write its lifecycle | decided; lifecycle missing (MP §5) | S1 |
| D16 | Logs held personal data | the log-scan audit | log-scan in CI | built | S2 |
| D17 | "Record now, decrypt later" | — | TLS with post-quantum key exchange on the host; check before launch | planned | S3 |

## E. Governance, legal and people

| # | What went wrong | Early warning | Mitigation | Status | Sev |
|---|---|---|---|---|---|
| E1 | Unsigned clinical copy shipped as signed | — | UNSIGNED labels; `CLINICAL_RULES_MODE=enforce` in production | built (config) | S1 |
| E2 | The app was treated as a medical device because of its claims | wording reviews | Wellbeing wording; the intended-use statement; a regulatory adviser before condition programmes | decided 24–25 Oct | S2 |
| E3 | Special-information consent was missing (goal picks reveal health or faith) | — | Explicit, separate consent (20 Oct); the lawyer confirms | decided; not built | S2 |
| E4 | Moderators or pros burned out and left | missed items; turnover | Caps and pauses; reflective rounds; a confidential support line (26 Oct) | decided; caps OPEN | S2 |
| E5 | No money for paid staff at launch | — | "All paid" stays; who does the safety work must be named before live (19 Oct) | OPEN (funding) | S1 |
| E6 | One person held everything: keys, admin, knowledge | — | Two-person key recovery (DSD); a runbook; a second admin | proposal | S2 |
| E7 | Lawyer items were unresolved at launch | — | A launch checklist of every ⟦LAWYER⟧ item (deletion window, reporting duties, terms, consent wording) | proposal | S2 |

## F. The build itself

| # | What went wrong | Early warning | Mitigation | Status | Sev |
|---|---|---|---|---|---|
| F1 | Work happened in the wrong place (it already did: Manus's separate project) | — | START Step 0a checks the folder, branch and commit before any work | added 7 Nov | S2 |
| F2 | The frozen original was changed | the freeze-record comparison fails | Never write to `Projects/MCSA`; compare against the freeze record | added 7 Nov | S2 |
| F3 | Generated files were hand-edited (Manus did) | generator diffs | Change generators and overrides only; regenerate | decided | S2 |
| F4 | Tests passed for the wrong reason | mutation survivors | Stryker plus `mutation-check.mjs` weekly; fix weak specs (W R7) | partly built | S2 |
| F5 | Documents contradicted each other | — | The precedence rule; the canonical file wins; superseded lines marked in place | decided | S3 |
| F6 | The type-error backlog hid new errors | — | A recorded baseline (489) and a ratchet before the CI type check | planned | S3 |
| F7 | Wrong commit identity or AI co-author lines | the commit log | MrsNqobiG only, no co-author lines; commit only when asked | decided | S3 |

## The ten to do first (Claude's ranking, judgement)
1. **A5:** alert a person for every "I'm not safe".
2. **A9:** no lost offline crisis requests (F-009).
3. **A10:** the queue order.
4. **A8:** no duplicates (DG1).
5. **A11:** load-shedding never drops the ticket check.
6. **A2 and A1:** guard the help card and Help route before any restyle.
7. **A4:** the heavy-tap card.
8. **C10:** a stale cache must never show old numbers.
9. **D3:** MCS2 plus keys outside the database, settled before any v2 row is written.
10. **A20 and E5:** the launch gate (named clinician, staffed rota, ethics approval).

Items 1–5 are the Master Plan's crisis-path order already. Items 6–10 add what this week's reviews found.

## What would make this register better
- The clinician's review of section A.
- The lawyer's review of D15 and E2–E7.
- A pen tester's findings on section D.
- Results from the hallway test.
- A real spike load test.
- A real iPhone offline run.
