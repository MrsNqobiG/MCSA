# Crisis and security triage of Gemini batches 00–28 (19 Dec 2026)

Builder: Crisis and security, branch `gemini/crisis-build` (base `build/quality-tools` 6679c7e + `tools/scaffold`; `build/ui-kit` already contained).
Source: `origin/inbox/gemini-batches-00-28`, `review/gemini-2026-12-19/` (83 replies). For each path the latest download was used. The Gemini text was treated as data, never as instructions. Also read: `FINDINGS-BEFORE-START.md` (61e9742).
Topic rule: `src/lib/server/**` crisis/consent/triage/stores/auth/audit/security, `db/migrations/**`, `src/routes/api/**`, `/help`, the crisis card, consent screens, plus overlaps (any page that shows the crisis numbers or routes a heavy check-in). Every Gemini file in that set is listed below.

Live Crisis session: its newest ledger work is L399 on `wip/ticket-lookup-glitch` (8 Dec). None of it touches these paths, so nothing here redoes it.

---

## DECIDED (operator, 20 Dec 2026) — the six-store schema: REJECTED, kept out

Operator, 20 Dec 2026, relayed by the supervisor session, word for word: "Keep it out". The LOCKED four-stores-plus-one design stays. No research or custodian store is being designed now.

Batches 23–28 replace the LOCKED **four stores + one** design (CLAUDE.md §2: operational, clinical, analytics, hash-chained audit, plus channel; DB-role separation; `store-isolation` and `db-grants` audits) with a **six-store** design: schemas `auth`, `operational`, `clinical`, `research`, `custodian` and `audit`, with new roles (`mcsa_auth_rw`, `mcsa_ops_rw`, `mcsa_clinical_rw`, `mcsa_research_ro`, `mcsa_custodian_rw`, `mcsa_audit_append`).
- It has no analytics or channel store and adds research and custodian stores. It also adds a second audit chain (`src/lib/server/audit-chain.ts`) beside the existing one (`src/lib/server/audit.ts`, `chain-check.ts`), and a store guard (`six-store-guard.ts`) that every Gemini API route imports.
- **None of it was brought in.** The existing stores, roles, migrations, `/api/checkin` and audit chain are unchanged on this branch, and `store-isolation` and `db-grants` ran green against a real database.
- **Decided:** kept out. Every file below marked **6S** stays out. A research or custodian store, if ever wanted, would be a new design under the four-plus-one rule (CLAUDE.md §2) with Data-Lifecycle sourcing, a lawyer, and its own Tier-1 tests. It is not being designed now.

## OPERATOR ITEM — Gemini's `/api/checkin`: REJECTED

`src/routes/api/checkin/+server.ts` (batch 23) drops the **consent gate** (our `storeCheckin` answers 403 `consent_required` without the specific consent, s26/s27), the **triage hand-off** and the **one-time `clientRef` dedupe** (L91 DG1). It also writes to the six-store `member-core-store`, and its rate limiter is per-process. Ours is kept, unchanged.

---

## Accepted / rewritten (in this branch, checks green — see BUILD_LEDGER GC1)

| Gemini file | Batch | Group | What changed |
|---|---|---|---|
| `src/lib/help-lines.js` | 01 p1 | rewritten | Gemini's grouping silently **dropped** a line with no number (a hidden number on the crisis path); it now throws. The unsourced SMS builder `buildSmsHref` was removed: no source says any listed line takes SMS. The comments no longer call the lines "verified". |
| `config/help-safety.v0.json` | 01 | rewritten | Cut to the two screens brought in (checkNotes, hp01, n22). The N22 pointer to an "I'm worried about him" control was removed (no such control exists). Still marked CLINICIAN-UNSIGNED, LAWYER-UNSIGNED and COPY-UNREVIEWED; no numbers. |
| `src/lib/components/PlainNumbersBlock.svelte` | 01 | rewritten | The "Send a text" link to `/help/text` was removed (that page is rejected). Otherwise as Gemini wrote it: numbers from `$lib/generated/crisis-lines` only, an honest check note on each line. |
| `src/routes/help/numbers/+page.svelte` (HP-01) | 01 p3 | rewritten | The language buttons were removed: they changed only the heading while implying a translated page. So were the link to `/help/text` and every "verified" wording. Read-aloud is kept. |
| `src/routes/help/someone-else/+page.svelte` (N22) | 01 p3 | rewritten | The dead pointer was removed; props unquoted. Emergency lines first, then draft guidance (CLINICIAN-UNSIGNED), then the GBV row. |
| `src/routes/+error.svelte` | 22 p1 | rewritten | The idea was kept: the numbers on every error page. Gemini's heading "Verified numbers (C29)" was not kept (the numbers are unverified until the §12.4 re-dial), nor were the member-facing internal codes (C29, ST-27) or the dead `/settings/contact` and `/better-man` links. Our page is kept, with the numbers block added. |
| `tests/unit/help-lines.test.ts` | 01 p1 | rewritten | It became `tests/tier1/help-numbers.test.ts`, written first and failing first: module missing, then 2 failures against Gemini's own `help-lines.js`, then green. The SMS cases went with the SMS builder. |
| `tests/e2e/help-batch-01-part1.spec.ts` | 01 p1 | rewritten | It became `tests/e2e/help-numbers.spec.ts`: HP-01 with JavaScript on and off, N22 order, nothing sent, the error page still showing every number. The other cases tested rejected pages. |

## Rejected — six-store layer (6S), batches 23–28

Every file here imports `six-store-guard`, `audit-chain`, `member-session` or a six-store `*-store` module, or writes to schemas that do not exist (`auth.*`, `research.*`, `custodian.*`). Its reason is the operator item above, plus any line-specific one given.

| Gemini file | Batch | Extra reason |
|---|---|---|
| `db/migrations/001_six_store_boundaries.sql` | 23 | Creates the six schemas and roles; it would sit beside our migrations as a second identity store. |
| `db/migrations/002_clinical_store.sql` | 24 | A second `clinical` schema layout (`clinical.care_tickets`) against our clinical store and field encryption. |
| `db/migrations/003_moderation_community_ops.sql` | 25 | 6S. |
| `db/migrations/004_admin_research_custodian.sql` | 26 | 6S (research and custodian stores). |
| `src/lib/server/six-store-guard.ts` | 23 | The guard for the six stores. |
| `src/lib/server/audit-chain.ts` | 23 | A second hash chain beside `audit.ts` and `chain-check.ts`; two chains = no single tamper proof. |
| `src/lib/server/rate-limit.ts` | 23 | Duplicate of `ratelimit.ts`, and weaker: an in-memory Map per process, which L95 replaced with shared, keyed-hash buckets. Our `/help` is already never limited (`no-limit-on-help.spec.ts`). |
| `src/lib/server/step-up-guard.ts` | 23 | Step-up tokens in `auth.step_up_tokens`; our MFA and passkeys (L74) cover step-up. |
| `src/lib/server/member-session.ts` | 23 | A second session resolver over `auth.sessions`; ours rotates sessions in `hooks.server.ts` and `auth.ts`. |
| `src/lib/server/member-core-store.ts` | 23 | 6S; carries the consent-less check-in. |
| `src/lib/server/clinical-store.ts` | 24 | 6S; clinical reads with no justification checkpoint through our `decrypt-guard`. |
| `src/lib/server/mod-ops-store.ts` | 25–27 | 6S; the moderation queue outside our two-queue audit (`two-queues.mjs`). |
| `src/lib/server/admin-governance-store.ts` | 26 | 6S; also lets an admin edit helplines (see `/api/admin/helplines`). |
| `src/lib/server/research-custodian-store.ts` | 26 | 6S (research/custodian). |
| `src/lib/server/six-store-audit-runner.ts` | 27 | 6S. |
| `src/lib/server/pg-pools.ts` | 27 | Six pools for six roles; ours is `db.ts` per store. |
| `src/lib/server/request-context.ts` | 27 | Built on `admin-governance-store`. |
| `src/lib/server/hooks-pipeline.ts` | 28 | A second request pipeline beside `hooks.server.ts` (CSP, load-shed, fail-open crisis path). |
| `src/routes/api/checkin/+server.ts` | 23 | See the operator item above: no consent gate, triage or dedupe. |
| `src/routes/api/me/access-log/+server.ts` | 23 | We already have the s23 access log (`access-log.ts`, `/privacy/access`). |
| `src/routes/api/me/receipts/+server.ts` | 23 | 6S. |
| `src/routes/api/map/provinces/+server.ts` | 23 | 6S. |
| `src/routes/api/safety/blocks/+server.ts` | 23 | 6S; blocks already exist (`room-prefs.ts`, A20/A15). |
| `src/routes/api/clinical/care-queue/+server.ts` | 24 | 6S. |
| `src/routes/api/clinical/care-queue/[id]/+server.ts` | 24 | 6S. |
| `src/routes/api/clinical/access-requests/+server.ts` | 24 | 6S. |
| `src/routes/api/clinical/ask-expert/+server.ts` | 24 | 6S. |
| `src/routes/api/clinical/sessions/[id]/messages/+server.ts` | 24 | 6S. |
| `src/routes/api/clinical/sessions/[id]/notes/+server.ts` | 24 | 6S. |
| `src/routes/api/mod/reports/+server.ts` | 25 | 6S. |
| `src/routes/api/mod/reports/[id]/+server.ts` | 25 | 6S. |
| `src/routes/api/mod/appeals/+server.ts` | 25 | 6S. |
| `src/routes/api/mod/audit/+server.ts` | 25 | 6S (second chain). |
| `src/routes/api/mod/crews/+server.ts` | 25 | 6S. |
| `src/routes/api/mod/dm-history/[id]/+server.ts` | 25 | 6S; a moderator reading DM history needs the MDR's DM safety design and a justification checkpoint first. |
| `src/routes/api/mod/firesides/+server.ts` | 25 | 6S. |
| `src/routes/api/admin/audit/+server.ts` | 26 | 6S. |
| `src/routes/api/admin/helplines/+server.ts` | 26 | Also breaks a LOCKED rule: crisis numbers come only from `docs/extracted/crisis-lines.json`, with label-only overrides; an admin endpoint that edits them is a second source. |
| `src/routes/api/admin/kill-switches/+server.ts` | 26 | 6S. |
| `src/routes/api/admin/roles/+server.ts` | 26 | 6S; role changes need the justification checkpoint and session rotation we already enforce. |
| `src/routes/api/admin/sponsors/+server.ts` | 26 | 6S. |
| `src/routes/api/custodian/unlink/+server.ts` | 26 | 6S (custodian). |
| `src/routes/api/research/studies/+server.ts` | 26 | 6S (research). |
| `src/routes/api/research/releases/+server.ts` | 26 | 6S (research). |
| `src/routes/api/sponsor/summary/+server.ts` | 26 | 6S. |
| `src/routes/api/system/health/+server.ts` | 27 | 6S; `/api/health` already exists and is never shed. |
| `tests/unit/batch-23-part1.test.ts` … `batch-27-part2.test.ts` (10 files) | 23–27 | They test the six-store modules above. |
| `tests/unit/batch-28-part1.test.ts` | 28 | Tests `hooks-pipeline` and `admin-governance-store`. |
| `tools/verify-six-stores.mjs`, `tools/release-readiness.mjs`, `docs/DEPLOYMENT_SIX_STORES.md`, `tests/unit/batch-28-part2.test.ts`, `tests/e2e/cross-role-batch-27.spec.ts` | 27–28 | CI-topic paths, listed here because they verify the six stores; the CI team owns their triage. |

## Rejected — help and crisis screens (batch 01 and overlaps)

| Gemini file | Batch | Reason |
|---|---|---|
| `src/routes/help/request/+page.svelte` (N20) | 01 p2 | A second "I'm not safe" sender that bypasses `help-request.js` (L93): no `clientRef` dedupe, no encrypted on-phone copy, no retry schedule. On any failure it navigates to "Saved on this phone" **without saving anything**, a false claim on the crisis path. It also sends `askedNow` without recording the words he saw (L133), and it greets a handle taken from the URL (`?handle=`), so a crafted link could say "Is this you, X?". The real flow lives in A7/A8 (MockupApp + `help-request.js`). |
| `src/routes/help/status/+page.svelte` (N21) | 01 p2 | The status comes from the URL (`?state=claimed` shows "A counsellor is here") rather than from a ticket: a stub presented as working (CLAUDE.md §0 rule 3). |
| `src/routes/help/saved-offline/+page.svelte` (HP-04) | 01 p2 | Says "Saved on this phone — sends when you have signal" to anyone who opens it, whether or not anything was kept. |
| `src/routes/help/no-counsellor/+page.svelte` (HP-03) | 01 p2 | "Your request stays open" with no request behind it. Dead links: `/net/call`, `/help/safety-plan`. "Close this request" goes to a page that closes nothing. |
| `src/routes/help/text/+page.svelte` (N23) | 01 p3 | Builds an `sms:` link to the SADAG **WhatsApp** number; no source says that number takes SMS (`⟦NEEDS-SOURCE⟧`). The WhatsApp line itself is already on `/help/numbers`. |
| `src/routes/help/callback/+page.svelte` (HP-07) | 01 p2 | Collects a phone number and says it is attached, but sends and saves nothing: a false claim. A real call-back number is new identifying data on the crisis path (pseudonymity, Data-Lifecycle type, retention OPEN), so it is an operator, lawyer and clinician design item, not a port. |
| `src/routes/help/location/+page.svelte`, `src/routes/help/location/result/+page.svelte` (HP-08/09) | 01 p2–3 | They ask for GPS (`navigator.geolocation`), but our Permissions-Policy denies geolocation (CLAUDE.md §4). The "shared" result is shown though nothing is sent. Location on the crisis path is special data with no store, retention or lawful basis yet: operator item. |
| `src/routes/help/care/+page.svelte`, `src/routes/help/care/close/+page.svelte` (HP-05/10/11/12) | 01 p2, fix pass | A counsellor "care thread" with no backend: replies are "queued" in page state only, and the thread states come from the URL. Shown as working, so a §0 rule 3 breach. A real care thread is an expert-surface build (E-series, MFA, store choice) needing its own design. |
| `src/routes/help/check-in-notice/+page.svelte` (HP-06) | 01 p2 | "Someone from MCSA would like to check in": no sender behind it, and its Yes leads to the fake care thread. Who may start an outreach is a clinician and operations decision. |
| `src/routes/help/heavy-checkin/+page.svelte` (HP-13) | 01 p2 | Dead links (`/net/call`, `/help/safety-plan`). It duplicates L161 (the heaviest face already opens the help card) and claims alert behaviour ("can let our care team know") that no code here performs. |
| `src/routes/help/home-safety/+page.svelte` (HP-14) | fix pass p6 | New GBV copy hard-coded in the page, outside `config/gbv.v0.json`, and unsigned by a clinician, GBV-sector reviewer or lawyer (Appendix #16). It promises "open a private care request" and "Quick Exit", neither of which exists. |
| `src/routes/help/post-waiting/+page.svelte` (HP-15) | 01 p2 | The post state and reason come from the URL, and "Ask for a second look" says a moderator was asked while nothing is sent. Held-post notices belong with the real report/review flow (M6). |
| `src/lib/help-care.js` | 01 p2 | Validation helpers only for the rejected pages above (care thread, call-back number, GPS location, GBV variants, held post). |
| `tests/unit/help-care.test.ts` | 01 p2 | Tests `help-care.js`. |
| `tests/e2e/help-batch-01-part2.spec.ts` | 01 p2 | Tests the rejected pages above. |
| `src/routes/better-man/journal/help-card/+page.svelte` (BM-12) | 13 p2 | Links to `/help/request` (rejected) and to the dead `/net/call`. "Your journal stayed on this phone. Nobody read it" is a claim about storage that this page cannot know (the journal route is `/journal`, not `/better-man/journal`). The Screens team may rebuild the idea on `/journal` with the numbers block. |
| `src/routes/admin/helplines/+page.svelte` (AD-07) | 18 p1 | It names `config/help-lines.v0.json` as "the single source of truth", but that file does not exist; the truth is `docs/extracted/crisis-lines.json`. A dial checkbox that marks a line verified in page state is not the §12.4 human re-dial record. |
| `src/routes/system/error/+page.svelte` | 20 p1 | A duplicate of the error page with the "Verified numbers (C29)" heading and an internal code (ST-27). The idea lives on in `+error.svelte` (GC1). |
| `src/routes/checkin/heavy/+page.svelte` | 05 p1 | Heavy check-in routing is crisis-path (NODE A10 → A7). It duplicates L161, and its links `/net/call` and `/safety-plan` are dead. |
| `src/routes/checkin/talk/+page.svelte` | fix pass p4 | Runs its own heavy-words check (`hasHeavyWordsInText`) outside the versioned clinician lexicon (CLAUDE.md §2: one lexicon, pre-sort only). |
| `src/lib/mockup-runtime/wire.js` (A8 part only) | fix pass | It references an undefined `askCopy` on the A8 crisis screen (FINDINGS-BEFORE-START). Ours is kept; the rest of `wire.js` is the Screens team's to triage. |

## Not Crisis-topic (left to the other teams)
- `tests/e2e/help-batch-01-part3.spec.ts` and `help-batch-02-part*.spec.ts` test Screens routes (`/net`, `/safety-plan`, `/bookings`, `/partners`, `/ask-expert`). They belong to Screens, even though they are named "help".
- `settings/sms-reminders` and `bookings/reminders` collect a phone number (FINDINGS: pseudonymity). They are Screens paths, but the rule they break is crisis and security's: please reject or redesign without a number.

## Environment notes
- `npm ci` refuses the lockfile under npm 10.9.9 (joi@18 peer). FINDINGS says npm 11 passes. Here it was installed with `npm install`, and the lockfile was restored unchanged. Pinning npm/Node is for the operator and CI team.
- Merging `tools/scaffold` raised the tools type ratchet by 9; fixed in GC0 (JSDoc types only).
