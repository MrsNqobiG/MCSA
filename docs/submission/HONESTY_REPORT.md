# MCSA prototype — honesty report

22 September 2026 · CLAUDE.md §13 · repo `github.com/MrsNqobiG/MCSA` (private) · evidence: `BUILD_LEDGER.md` L1–L19, CI results on the `ci-results` branch.

Every claim below is one of: **REAL** (runs against the real backend, tested), **STUBBED** (mechanism exists, value or piece missing), **FAKED-FOR-DEMO** (the design's seeded demo behaviour, labelled "DEMO DATA" on screen), **NOT BUILT**.

## 1. Read this first — what is weaker than it looks

1. **It is not deployed.** Deployment and any paid/cloud resource are a hard stop (§12.2) that was never lifted. The app runs from a build on a laptop and in CI. There is no public URL. Section 7 lists exactly what deployment needs.
2. **Nothing clinical is signed.** The distress word list, the three GBV categories, the triage tiers, the 120-second Tier-1 timeout, "Heavy" as the mood that reaches a human, and the check-in scale are placeholders in `config/*.v0|v1.json`, each marked `⟦CLINICIAN-UNSIGNED⟧`. The *mechanisms* are proven by tests; their clinical correctness is unknown.
3. **Seven crisis numbers are on the card and none has been dialled by a human** (§12.4). Two of them — SADAG Mental Health Line and LifeLine — appear in **no** project document, and the documents name a different number for the same SADAG service (`docs/gbv/G0-reconcile.md` §3). The card itself says "Numbers checked 4 September 2026" because that is the design's copy; that check cannot be evidenced (the document it cites is missing). The GBV row alone is marked "Not yet checked by phone".
4. **Most screens are still the design's demo.** Of 40 mock-up screens, the flows wired to the real backend are: landing, role fork, POPIA notice, consent switches, (handle + recovery codes — added), avatar builder save, home feed, composer, room, room discovery, room settings (join/leave only), check-in, help, crisis routing, settings (log out), privacy centre. Everything else renders exactly as designed but runs on seeded data.
5. **Nothing legal is signed.** POPIA work is a reasoned engineering reading, not legal advice. The 30-day deletion grace period is the design's own words ("Gone in 30 days"); the design's POPIA notice also says "we keep data for 12 months after your last visit" and "our hosting is in South Africa" — **nothing in the backend deletes anything at 12 months, and hosting is nowhere yet.** The operator chose to leave those words as designed. They must be made true, or changed, before any real man reads them.
6. **Three source documents the constitution relies on never arrived** (Build & Platform Plan, Visual System, Screen Design System). Everything citing them is tagged `⟦NEEDS-SOURCE⟧`; colours come from the mock-up itself as the interim authority. Seven research PDFs are image-only and were never read by the build.
7. **No real-device testing, no TalkBack pass, no load test, no penetration test, no native-speaker review** of the isiXhosa/isiZulu strings. Automated checks ran at 320 px and 402 px in headless Chromium only.
8. **The machine this was built on cannot run the database or the browser tests** (RAM-starved, no PostgreSQL). Every database-backed result in this report comes from CI on GitHub's runners against PostgreSQL 16. That is real evidence, but it means nobody has clicked through the signed-in flows by hand on a phone.

## 2. Per milestone

| Milestone | Status | What is real | What is not |
|---|---|---|---|
| **M0 Scaffold** | **REAL — closed** | SvelteKit + TypeScript; PostgreSQL with one schema + one login role per store; hash-chained append-only audit log; env gate (refuses to start without `AGE_POLICY`); generated tokens; 6 audit scripts; CI | `a11y` and `screen-parity` audit scripts NOT BUILT. `consent-gate` / `popia-endpoints` exist as test suites, not standalone scripts |
| **M1 Crisis spine** | **REAL — closed** | Zero-JS help card (5.6 KB of a 50 KB budget), served cache-first, proven to render with the server process killed and with JavaScript disabled; numbers ≤3 taps from all 37 mock-up screens + every native page; Tier-1 ticket → broadcast → atomic first-to-claim → timeout fallback; expert claim view with a logged "why" before any clinical text is decrypted; field-level AES-256-GCM | Broadcast is a database state + a dashboard, **not** a push or a queue worker (§10). On-call roster is demo-seeded. No MFA on the expert role. Reachability (Axis B) is captured but nothing feeds it |
| **M2 Identity & consent** | **Mostly REAL — not closed** | Pseudonymous sign-up (argon2id); 18+ attestation gate; five one-time recovery codes + recovery screen; seven consent records per man with the exact wording he saw, versioned; withdrawal is one tap and shuts the health path immediately; s23 export; s24 deletion (request → 30-day grace → eligibility-checked cascading purge, verified by direct database reads); log-out keeps the help card cached | Optional recovery e-mail NOT BUILT. Professional sign-up path (A2→E1) NOT BUILT. s24 *correction* (e.g. change a handle) NOT BUILT. Rate limiting is per-process |
| **M3 Directory & experts** | **NOT BUILT** | — | Resource directory, E1–E5 onboarding/verification, matching, booking: design demo only. *The constitution names the directory core as never-cut; it was not reached.* |
| **M4 Community core** | **Partly REAL** | Feed (joined rooms first, then newest — nothing else; no engagement data collected); composer → real post; publish-first pipeline with consent-gated pre-sort → human distress queue; rooms with real posts, real message box, explicit join/leave; Respect / Solidarity saved (counted, no downvote); daily check-in (encrypted, consent-gated) | Stickers, replies, map, profile, member profile, search, saved: FAKED-FOR-DEMO. Other men show a stock avatar and no mood ring (both open operator questions). No UI to delete a single post |
| **M5 DMs, rally, learn, mentor** | **FAKED-FOR-DEMO** | — | All design demo. A25 mentorship is additionally a stop point (§12.6) never opened |
| **M6 Moderator** | **Slice only** | `/review`: distress-only queue that *cannot* hide, remove or penalise (no such action exists on it); opening it requires a logged reason; LEGAL-OPEN banner on own-behaviour items | Enforcement queue, D1–D3 screens, and **the report control** ("Report any message with a long press" is the design's text; the long-press does nothing) NOT BUILT |
| **M7 Hardening & pack** | **Partly** | Dependency audit (below); this report; demo script; demo seed scripts exercised in CI; DEMO DATA label on every screen with seeded content | Load-shedding degradation beyond the help card untested. No deployment |
| **GBV addendum (operator, 17–22 Sep)** | **REAL, unsigned** | Three pre-sort categories; publish-first, never-block routing to a distress-only human queue; "Better Man Journey" room behind a membership wall, closed to minors by config; two synthetic demo threads; GBV row on the help card (number copied from the Decision Record by script) | Every word of it is unsigned by a clinician, a GBV-sector reviewer and a lawyer. isiXhosa/isiZulu terms: none (⟦NEEDS-SOURCE⟧). Pinned resources: empty by design — none invented |
| **WhatsApp front door** | **NOT BUILT** | The channel store exists with a test proving it can never hold a foreign key to any other store | Everything else (cut, as the constitution allows) |

## 3. Evidence

CI, last green run on `main`: install · migrate · provision · seed · build · audits · Tier-1 · e2e — all success.
- **Tier-1 (real PostgreSQL 16), test-first:** crisis spine 6 · identity & consent 7 · rights & check-in 6 · GBV 9 · recovery & feed 7 · reactions & membership 5.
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

Confirmed by the operator: stack; recovery = five codes (+ optional e-mail); log-out keeps the help card; `AGE_POLICY = 18_PLUS`; HELP badge on the seven screens the design left without a help route; all five GBV answers; dropping "This stays on your phone. Nobody was notified."; explicit join/leave; the Better Man Journey wall.

## 5. Outstanding markers

- `⟦CLINICIAN-UNSIGNED⟧` — `config/lexicon.v1.json` (4 categories), `config/triage.v0.json` (tiers, timeout, check-in escalation), check-in scale.
- `⟦LEGAL-UNSIGNED⟧` / LEGAL-OPEN — `config/retention.v0.json` (grace days, holds; per-type retention deliberately null); duty-to-warn / mandatory reporting (MDR: OPEN); own-behaviour disclosures.
- `⟦NEEDS-SOURCE⟧` — the three missing documents; isiXhosa/isiZulu lexicon terms; GBV pinned resources; rally, map, search, saved, mentorship and WhatsApp data rules (Data-Lifecycle is silent); the exact MDR line for "never say flagged / never show a tier"; operator policy for orphaned-account deletion claims.
- `⟦COPY-UNREVIEWED⟧` — everything the build had to write because the design has no screen for it: handle + recovery-codes step, sign-in, recovery, delete confirmation, reviewer queue and banner, GBV routing card, room description, "Join this room" / JOIN.
- `⟦UNREVIEWED⟧` — isiXhosa/isiZulu strings (5 keys × 2); both GBV demo threads.
- `[OPEN-OPERATOR]` — mood-ring visibility to others; retention durations; expert credential retention.

## 6. Required before any real man uses this (organisational — cannot be coded)

Sourced to `MCSA_Data-Lifecycle.docx`, "Breach response & accountability": Information Officer registered with the Regulator · s22 breach-notification procedure via the eServices portal · mandatory Personal Information Impact Assessment · operator agreements with every processor (the host, at minimum) · independent security audit and penetration test of the recommended-baseline controls. Plus, from the same document's operational-resilience list: quarterly backup-restore drills, a one-page incident runbook, a load-shedding protocol for servers and the on-call roster, and **monthly + pre-release re-verification of every cached crisis number**. And from this build: a real on-call roster; a clinician's signature on every unsigned config; a GBV-sector review; a native-speaker review; a TalkBack pass on the key flows.

## 7. What deployment needs (none of it done — §12.2)

An operator decision on hosting in a South African region (the approved recommendation was Fly.io `jnb`, fallback AWS `af-south-1`); a managed PostgreSQL 16; six secrets (`SESSION_SECRET`, `CLINICAL_FIELD_KEY` from a real key manager, five per-store database URLs + owner); `npm run migrate && npm run provision:db`; HTTPS (the session cookie is `Secure`). Roughly an hour of work once the account and the go-ahead exist.

## 8. Known weakest points, named

1. The help numbers are unverified. This is the single most dangerous fact about the prototype.
2. The human on the other end of a Tier-1 broadcast does not exist yet — the roster is two demo accounts.
3. No reporting mechanism works, in an app whose safety story leans on "an always-visible human report control".
4. The directory — a never-cut item — was not built.
5. Session handling and rate limits are single-process; nothing has been load-tested.
6. `cookie <0.7.0` (low severity) arrives transitively through SvelteKit. Not exploitable here — cookie names are never built from user input — and the offered fix is a breaking downgrade, so it is recorded, not applied. Runtime dependencies (`pg`, `argon2`, `zod`): 0 advisories.
7. Screenshot blocking is not available to a web app (PWA limitation).
