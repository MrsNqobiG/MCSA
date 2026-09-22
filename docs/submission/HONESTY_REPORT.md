# MCSA prototype — honesty report

22 September 2026 · CLAUDE.md §13 · repo `github.com/MrsNqobiG/MCSA` (private) · evidence: `BUILD_LEDGER.md` L1–L32, CI results on the `ci-results` branch.

Every claim below is one of: **REAL** (runs against the real backend, tested), **STUBBED** (mechanism exists, value or piece missing), **FAKED-FOR-DEMO** (the design's seeded demo behaviour, labelled "DEMO DATA" on screen), **NOT BUILT**.

## 1. Read this first — what is weaker than it looks

1. **It is not deployed.** Deployment and any paid/cloud resource are a hard stop (§12.2) that was never lifted. The app runs from a build on a laptop and in CI. There is no public URL. Section 7 lists exactly what deployment needs.
2. **Nothing clinical is signed.** The distress word list, the three GBV categories, the triage tiers, the 120-second Tier-1 timeout, "Heavy" as the mood that reaches a human, and the check-in scale are placeholders in `config/*.v0|v1.json`, each marked `⟦CLINICIAN-UNSIGNED⟧`. The *mechanisms* are proven by tests; their clinical correctness is unknown.
3. **Seven crisis numbers are on the card and none has been dialled by a human** (§12.4). Two of them — the line the mock-up labelled "SADAG Mental Health Line" (relabelled "Cipla Mental Health Helpline (via SADAG)" on the operator's correction, ledger L20; digits unchanged) and LifeLine — appear in **no** project document, and the documents name a different number for the same SADAG service (`docs/gbv/G0-reconcile.md` §3). The card itself says "Numbers checked 4 September 2026" because that is the design's copy; that check cannot be evidenced (the document it cites is missing). The GBV row alone is marked "Not yet checked by phone".
4. **Most screens are still the design's demo.** Of 40 mock-up screens, the flows wired to the real backend are: landing, role fork, POPIA notice, consent switches, (handle + recovery codes — added), avatar builder save, home feed, composer, room, room discovery, room settings (join/leave only), check-in, help, crisis routing, settings (log out), privacy centre. Everything else renders exactly as designed but runs on seeded data.
5. **Nothing legal is signed.** POPIA work is a reasoned engineering reading, not legal advice. The 30-day deletion grace period is the design's own words ("Gone in 30 days"); the design's POPIA notice also says "we keep data for 12 months after your last visit" and "our hosting is in South Africa" — **nothing in the backend deletes anything at 12 months, and hosting is nowhere yet.** The operator chose to leave those words as designed. They must be made true, or changed, before any real man reads them.
6. **Three source documents the constitution relies on never arrived** (Build & Platform Plan, Visual System, Screen Design System). Everything citing them is tagged `⟦NEEDS-SOURCE⟧`; colours come from the mock-up itself as the interim authority. Seven research PDFs are image-only and were never read by the build.
7. **No real-device testing, no TalkBack pass, no large-font pass, no load test, no penetration test, no native-speaker review** of the isiXhosa/isiZulu strings. Automated accessibility checks (axe, contrast recomputed) ran on all 46 screens/pages at 320 px in headless Chromium only — see §9a.
8. **The machine this was built on cannot run the database or the browser tests** (RAM-starved, no PostgreSQL). Every database-backed result in this report comes from CI on GitHub's runners against PostgreSQL 16. That is real evidence, but it means nobody has clicked through the signed-in flows by hand on a phone.

## 2. Per milestone

| Milestone | Status | What is real | What is not |
|---|---|---|---|
| **M0 Scaffold** | **REAL — closed** | SvelteKit + TypeScript; PostgreSQL with one schema + one login role per store; hash-chained append-only audit log; env gate (refuses to start without `AGE_POLICY`); generated tokens; 6 audit scripts; CI | `consent-gate` / `popia-endpoints` exist as test suites, not standalone scripts. `a11y` (axe sweep, added 23 Sep) and `screen-parity` (added 23 Sep) are now REAL |
| **M1 Crisis spine** | **REAL — closed** | Zero-JS help card (5.6 KB of a 50 KB budget), served cache-first, proven to render with the server process killed and with JavaScript disabled; numbers ≤3 taps from all 37 mock-up screens + every native page; Tier-1 ticket → broadcast → atomic first-to-claim → timeout fallback; expert claim view with a logged "why" before any clinical text is decrypted; field-level AES-256-GCM | Broadcast is a database state + a dashboard, **not** a push or a queue worker (§10). On-call roster is demo-seeded. No MFA on the expert role. Reachability (Axis B) is captured but nothing feeds it |
| **M2 Identity & consent** | **Mostly REAL — not closed** | Pseudonymous sign-up (argon2id); 18+ attestation gate; five one-time recovery codes + recovery screen; seven consent records per man with the exact wording he saw, versioned; withdrawal is one tap and shuts the health path immediately; s23 export; s24 deletion (request → 30-day grace → eligibility-checked cascading purge, verified by direct database reads); log-out keeps the help card cached | Optional recovery e-mail NOT BUILT. Professional sign-up path (A2→E1) NOT BUILT. s24 *correction* (e.g. change a handle) NOT BUILT. Rate limiting is per-process |
| **M3 Directory & experts** | **Directory: REAL mechanism, EMPTY** | `/directory` page (plain copy, filters by province/language, JS-off, axe, 320 px) serving only what the human verification loop published; deterministic extraction tool gated on operator approval of the source list; CSV round-trip that refuses a number marked correct without a dial; accuracy audit that fails a published number lacking a named human dial. **Zero records: nothing has been fetched, nothing dialled, so the directory shows its empty state and every accuracy figure is n = 0.** | Four candidate sources await operator approval; E1–E5 onboarding/verification, matching, booking: design demo only |
| **M4 Community core** | **Partly REAL** | Feed (joined rooms first, then newest — nothing else; no engagement data collected); composer → real post; publish-first pipeline with consent-gated pre-sort → human distress queue; rooms with real posts, real message box, explicit join/leave; Respect / Solidarity saved (counted, no downvote); daily check-in (encrypted, consent-gated) | Stickers, replies, map, profile, member profile, search, saved: FAKED-FOR-DEMO. Other men show a stock avatar and no mood ring (both open operator questions). No UI to delete a single post |
| **M5 DMs, rally, learn, mentor** | **FAKED-FOR-DEMO** | — | All design demo. A25 mentorship is additionally a stop point (§12.6) never opened |
| **M6 Moderator** | **Slice only** | `/review`: distress-only queue that *cannot* hide, remove or penalise (no such action exists on it); opening it requires a logged reason; LEGAL-OPEN banner on own-behaviour items | Enforcement queue, D1–D3 screens, and **the report control** ("Report any message with a long press" is the design's text; the long-press does nothing) NOT BUILT |
| **M7 Hardening & pack** | **Partly** | Dependency audit (below); this report; demo script; demo seed scripts exercised in CI; DEMO DATA label on every screen with seeded content | Load-shedding degradation beyond the help card untested. No deployment |
| **GBV addendum (operator, 17–22 Sep)** | **REAL, unsigned** | Three pre-sort categories; publish-first, never-block routing to a distress-only human queue; "Better Man Journey" room behind a membership wall, closed to minors by config; two synthetic demo threads; GBV row on the help card (number copied from the Decision Record by script) | Every word of it is unsigned by a clinician, a GBV-sector reviewer and a lawyer. isiXhosa/isiZulu terms: none (⟦NEEDS-SOURCE⟧). Pinned resources: empty by design — none invented |
| **WhatsApp front door** | **NOT BUILT** | The channel store exists with a test proving it can never hold a foreign key to any other store | Everything else (cut, as the constitution allows) |

## 3. Evidence

CI, last green run on `main`: install · migrate · provision · seed · build · audits · Tier-1 · e2e — all success.
- **Tier-1 (real PostgreSQL 16), test-first:** crisis spine 6 · identity & consent 7 · rights & check-in 6 · GBV 9 · recovery & feed 7 · reactions & membership 5 · monitor 4 · roster inertness 1 (+3 without a database). Unit: directory extraction + verification loop 7.
- **Browser (Playwright, production build):** crisis path from every screen, zero-JS card, JS-off, offline from the service-worker cache, 320 px; onboarding end-to-end; consent-gate; popia-endpoints; GBV as the man sees it; recovery; two-man feed; rooms and the membership wall; reactions; join/leave.
- **Audits:** `store-isolation` (every cross-store read denied, audit log rejects UPDATE/DELETE even from its own role, channel store FK-free) · `secret-scan` · `token-diff` · `no-raw-html` · `log-scan` · `bundle-budget` (all 40 screens + logic ≈ 75 KB gz of JavaScript, against the mock-up's 5 MB).

**What the tests cannot tell you:** whether the words are right, whether a frightened man can find the button, whether it holds up on a R1,500 phone on Edge-speed data, or whether any of it is lawful. Audits catch what they mechanically check — nothing more.

**A bug worth knowing about, because tests found it and eyes had not:** a security header (`Referrer-Policy: no-referrer`) silently broke *every* form sign-in, including the expert sign-in, by making browsers send a null origin. It surfaced only when a test first used the form (ledger L17). There are almost certainly others of this kind in the screens no test touches.

## 4. Decisions the build made that the operator has not confirmed

1. Pre-sorting a post is treated as a data use and is **consent-gated**: a man who switched "Crisis features" off can write GBV or distress wording and no human-review item is created. POPIA-cleaner; safety-weaker. One line to reverse.
2. One placeholder deletion hold: an open crisis ticket pauses deletion. What should really pause it is for the lawyer and clinician.
3. Other men appear with a stock avatar and no mood ring.
4. After a "Heavy" check-in the app does not take him to the help screens (the design doesn't); it quietly puts a content-free item in the human queue.
5. Sign-up is limited to 60 per hour per IP (carrier-grade NAT puts thousands of men behind one address).
6. Directory routing is OFF: nothing is auto-accepted until the operator sets an error budget from a calibration sample (`config/directory.v0.json`). Decryption volume is monitored per actor-hash, not per role (the audit row carries no role).
7. The roster simulation counts only a same-language claim as "reached" — a strict assumption a clinician has not reviewed.

Confirmed by the operator: stack; recovery = five codes (+ optional e-mail); **three palette tokens darkened for AA contrast (23 Sep — MUTED `#6F5340`→`#6C513E`, LINE `#8A6A50`→`#80634A`, ACCENT `#A67C52`→`#846241`; the design file is untouched; record in `docs/extracted/overrides/tokens.override.json`)**; log-out keeps the help card; `AGE_POLICY = 18_PLUS`; HELP badge on the seven screens the design left without a help route; all five GBV answers; dropping "This stays on your phone. Nobody was notified."; explicit join/leave; the Better Man Journey wall.

## 5. Outstanding markers

- `⟦CLINICIAN-UNSIGNED⟧` — `config/lexicon.v1.json` (4 categories), `config/triage.v0.json` (tiers, timeout, check-in escalation), check-in scale.
- `⟦LEGAL-UNSIGNED⟧` / LEGAL-OPEN — `config/retention.v0.json` (grace days, holds; per-type retention deliberately null); duty-to-warn / mandatory reporting (MDR: OPEN); own-behaviour disclosures.
- `⟦NEEDS-SOURCE⟧` — the three missing documents; isiXhosa/isiZulu lexicon terms; GBV pinned resources; rally, map, search, saved, mentorship and WhatsApp data rules (Data-Lifecycle is silent); the exact MDR line for "never say flagged / never show a tier"; operator policy for orphaned-account deletion claims.
- `⟦COPY-UNREVIEWED⟧` — everything the build had to write because the design has no screen for it: handle + recovery-codes step, sign-in, recovery, delete confirmation, reviewer queue and banner, GBV routing card, room description, "Join this room" / JOIN.
- `⟦UNREVIEWED⟧` — isiXhosa/isiZulu strings (5 keys × 2), shown with a visible `*` on every crisis surface; both GBV demo threads.
- **Awaiting the operator** — Setswana and Afrikaans strings (0 of 5 each; the two crisis strings are the minimum useful set); approval of the directory source list; the directory error budget.
- `[OPEN-OPERATOR]` — mood-ring visibility to others; retention durations; expert credential retention.

## 6. Required before any real man uses this (organisational — cannot be coded)

Sourced to `MCSA_Data-Lifecycle.docx`, "Breach response & accountability": Information Officer registered with the Regulator · s22 breach-notification procedure via the eServices portal · mandatory Personal Information Impact Assessment · operator agreements with every processor (the host, at minimum) · independent security audit and penetration test of the recommended-baseline controls. Plus, from the same document's operational-resilience list: quarterly backup-restore drills, a one-page incident runbook, a load-shedding protocol for servers and the on-call roster, and **monthly + pre-release re-verification of every cached crisis number**. And from this build: a real on-call roster; a clinician's signature on every unsigned config; a GBV-sector review; a native-speaker review; a TalkBack pass on the key flows.

## 7. What deployment needs (none of it done — §12.2)

An operator decision on hosting in a South African region (the approved recommendation was Fly.io `jnb`, fallback AWS `af-south-1`); a managed PostgreSQL 16; six secrets (`SESSION_SECRET`, `CLINICAL_FIELD_KEY` from a real key manager, five per-store database URLs + owner); `npm run migrate && npm run provision:db`; HTTPS (the session cookie is `Secure`). Roughly an hour of work once the account and the go-ahead exist.

## 8. Known weakest points, named

1. The help numbers are unverified. This is the single most dangerous fact about the prototype.
2. The human on the other end of a Tier-1 broadcast does not exist yet — the roster is two demo accounts.
3. No reporting mechanism works, in an app whose safety story leans on "an always-visible human report control".
4. The directory — a never-cut item — has its mechanism but **no content**: not one organisation has been fetched or dialled. An empty directory that tells the truth is still an empty directory.
5. Session handling and rate limits are single-process; nothing has been load-tested.
6. `cookie <0.7.0` (low severity) arrives transitively through SvelteKit. Not exploitable here — cookie names are never built from user input — and the offered fix is a breaking downgrade, so it is recorded, not applied. Runtime dependencies (`pg`, `argon2`, `zod`): 0 advisories.
7. Screenshot blocking is not available to a web app (PWA limitation).
8. A new Tier-1 ticket on the expert's claim view is silent to a screen reader (no live region) and its list has no per-ticket structure or action names ("Claim", not "Claim ticket from 14:02") — a blind or switch-using expert would be slower to claim, and the 120-second fallback does not wait for them (addendum H3, H4, H7; after submission).
9. Every icon-only control's accessible name is build-time English (the converter's ARIA seam), not from the i18n table — it does not translate, and a voice-control user must say the English word (addendum A2/E3; after submission).

## 9. Algorithms (operator showcase addendum v2.3) — what each does, what it measurably achieved, what it touched

**No model reads user content, and no model output affects any decision about a person.** None of the three blocks is machine learning; the addendum's boundary is enforced by the database and the build, not by a promise.

| Block | What it is | Measured result (every figure reproducible from the repo; synthetic where it says so) | Data it touched |
|---|---|---|---|
| **M — monitoring** | 10 detectors: threshold rules and EWMA / Shewhart-style control charts. 5 net-health (tuned for recall), 5 investigative (tuned for precision). Runs every 30 s in the server on a sixth, **metadata-only** database credential; `scripts/audit/monitor-boundary.mjs` fails the build if its code names a content column. | `docs/demo/monitoring-report.md` (CI run 35669153174): **6 of 6 injected faults detected** — a count; n = 6 is far too few for a rate. False positives over 48 clean synthetic hourly windows: 0 for nine detectors, **1 of 48** for claim-latency drift. Four investigative detectors have no injected scenario at all. | Ticket status/tier/timestamps, event kinds, roster active flags, content-free beacons, and of the audit log only event type, time, a hash of the actor and a hash of the justification. It **cannot** read ticket text, moods, posts, who raised or claimed a ticket — the credential is denied those columns (`store-isolation` proves it). |
| **R — roster optimisation** | A simulation on **entirely synthetic** input. Greedy marginal-gain + move local search — **a heuristic, no optimality guarantee**; a loose lower bound from the relaxed problem states the gap. Output is a proposal nothing reads. | `docs/demo/roster-optimisation.md`: expected time-to-human 243.7 s naive → 221.0 s proposed; lower bound 130.6 s (gap 90.4 s). On 1,909 identical seeded arrivals: mean 263.9 s → 240.5 s. **Not hidden:** worst case unchanged (420 s), more slots left bare than naive (47 vs 27 of 168), worse in 61 of 168 slots, **worse for English-speaking men** (131.9 s → 148.4 s, n = 537), mandatory backup unfilled in 50 of 168 slots. | Nothing. No database connection; a Tier-1 test asserts `operational.on_call` is byte-identical after a run. |
| **X — directory extraction** | Deterministic parsing only (no model, no service, R0 per run), gated on operator approval of a source list drawn only from `/docs`. Human CSV loop is the only path to publication. **A number is published only after a named human dialled it**; confidence routing is off until a calibration sample and an operator-set error budget exist. | `docs/demo/extraction-accuracy.md` and `extraction-routing.md`: **n = 0.** Nothing fetched, nothing dialled, no accuracy figure of any kind. The unit tests prove the loop's rules on a synthetic page (a dead-but-correctly-extracted number is counted as such). | Public organisation web pages, once approved. No user data. |

Nothing in any block optimises engagement, retention, time-in-app or any behavioural signal. Every rate above carries its denominator; below n = 30 only counts are given.

## 9a. Accessibility — what was checked by machine, and what was found

`tests/e2e/a11y.spec.ts` runs axe on **46 targets** (37 mock-up screens, the check-in and sticker overlays, the DM-locked variant, `/help`, `/signin`, `/recover`, `/expert`, `/directory`, the error page) at 320 px, and checks for horizontal overflow. First run (23 Sep, commit `2e7fc1d`): 46 of 46 fit 320 px; findings on every screen — no landmarks, 28 icon-only buttons with no accessible name, 8 scroll regions unreachable by keyboard, missing titles on two pages, and 16 colour-contrast failures inherited from the design's palette. Fixed the same day: landmarks on every page and the card; the converter now labels every icon-only button (a text-less button with no label fails the build); scroll regions are focusable; three tokens darkened by operator decision (above). Remaining known defects are listed in `config/a11y-known.v0.json` with a reason each — after the fixes: **45 of 46 targets clean, 1 listed** (the demo booking screen's two unavailable time slots, a hard-coded colour on an inert control; CI run 35794305173). **Not checked by any machine here:** large-font rendering, TalkBack, a real phone.

**Scan steps, not taps (accessibility addendum v3.4, E1/E2 — 23 Sep).** The design target is a man who drives the phone with one switch: for him the unit is focus stops, not taps. `tests/e2e/scan-steps.spec.ts` counts, from every screen, the Tab presses until a help control has focus, then requires Enter to show the numbers. **Before** (commit `ba6405d`, CI run 35795947483): on the pre-fix build, **27 of 40 mock-up screens had no help control reachable by keyboard without first leaving the screen**; where one existed it took 1–71 Tabs (home 71, avatar 28, mod 22); every native and staff page: 1. **After** E1 (the help route is now the first focusable element on every screen, invisible until it has focus, then a full-width bar): **1 Tab on all 40 mock-up screens and every native and staff page** (0 on the two that already show the numbers) — CI run 35796379573, commit `38a9962`. Reported as measured; no number was set in advance. The per-screen tables are in ledger L31 (before) and L32 (after). The ≤3-tap rule and its test are unchanged; the hidden link is excluded from that count because a thumb cannot see it.

The staff pages were audited **signed in** for the first time (H1): that immediately found the Tier-1 claim view overflowing a 320 px screen, now fixed, and its justification field had only a placeholder for a label, now a real label (H2). Neither page announces a new ticket to a screen reader yet (H3), and their lists have no per-ticket structure (H7) — both are listed below.

In the addendum's own words, which this report adopts: the build *"conforms to the checks we can run, and was designed against a named access need"* — never "accessible". Nothing here is validated until a man who uses a switch, a screen reader or large text tries it.

## 10. Language coverage (operator language addendum v1.3)

| Language | Strings (of 5 in the design) | Crisis strings (`need`, `help`) | Reviewed by a native speaker | Shown as |
|---|---|---|---|---|
| English | 5 of 5 | 2 of 2 | source language | EN |
| isiZulu | 5 of 5 | 2 of 2 | **no** | ZU, crisis strings marked `*` |
| isiXhosa | 5 of 5 | 2 of 2 | **no** | XH, crisis strings marked `*` |
| Setswana | **0 of 5** | 0 of 2 | — | "Setswana · EN" — visibly incomplete, English shown |
| Afrikaans | **0 of 5** | 0 of 2 | — | "Afrikaans · EN" — visibly incomplete, English shown |

No string was translated, machine-translated or inferred by the build. `scripts/audit/i18n-coverage.mjs` fails on a translation without a recorded source, on an unreviewed crisis string shown without its marker, and on an incomplete language not flagged as such. The help card carries the footnote "Translations not yet checked by a native speaker." Everything beyond these five strings is English only.
