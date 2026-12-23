# Six-store harvest: what is useful in Gemini's batches 10–28, rebuilt inside our system (20 Dec 2026)

Operator, 20 Dec 2026 (relayed by the supervisor session), word for word: "can we rather, just adapt what is useful about what gemini did to our exisiting system?" The six-store layout stays out. The LOCKED four stores + one stays: operational, clinical, analytics, hash-chained audit, plus channel. Our roles stay `member`, `expert`, `moderator` and `admin` (authz.ts `StaffRole`; `accounts.role` CHECK in migration 0003).

Rule used here: take ideas and copy from Gemini, never its store wiring. Build only what needs **no new store, DB role, staff role, migration or dependency**. Everything else is listed for the operator.

Facts checked before writing (paths in this repo):
- Gemini's staff pages (`/mod`, `/admin`, `/research`, `/sponsor`, `/pro`) are phone-side only. They read made-up rows from `$lib/*-workspace.js`, with no server load and no role check, so a "rebuild" is a new server-authorised page on our data.
- Batches 17–19 contain **no migrations**: they are staff pages only. The four Gemini migrations are batches 23–26.
- Nothing in our code writes `analytics.events` (migration 0005), so a research view over analytics would be empty today.

Legend for **needs**: — = nothing new; **S** = a new store; **R** = a new DB role; **SR** = a new staff role; **M** = a migration; **D** = a dependency.

## Built on gemini/crisis-build (test-first; see BUILD_LEDGER GH1–GH2)

| Gemini idea | Our build | Store / role used |
|---|---|---|
| N34 / ST-19 consent receipts (`/settings/receipts`, `api/me/receipts`, `member-core-store.recordConsentReceipt`) | `/privacy/receipts`: his own consent history, newest first, each row with the purpose, on or off, the time, the wording version and the exact words he saw. The session decides whose list; nothing in the address can name another account. | operational `consent_records` + `consent_wordings` (migration 0006, append-only), read by the operational role; member |
| MD-15 moderation decision log (`/mod/audit`, `api/mod/audit`) | `/moderate/decisions`: decided reports (who decided, when, the decision and the note), paged, server-authorised for `moderator` and `admin` with MFA through `requireStaff`. Reports only: the distress queue (`/review`) never appears in it. | operational `reports` (decided_by, decided_at, decision_note, migration 0013); moderator, admin |

## Already have it (no build)

| Gemini file(s) | What it does | Ours |
|---|---|---|
| `api/me/access-log`, `settings/access-log` (N33), `audit-chain.listAuditForMember` | His list of staff reads of his record | `/privacy/access` + `access-log.ts` (L350) |
| `settings/delete-account`, `settings/delete-account/pending` (N36, ST-23), `settings-account.js` | Delete my account; the grace-period state | `/api/me/delete` (s24, grace period, cancel) + MockupApp `confirmDelete` with `wipeDevice` (in-app privacy screen). A second, native deletion page would be a second s24 path to keep in step: not built. |
| `audit-chain.ts`, `api/admin/audit` (AD-15), `admin/audit` | A hash-chained log and an admin walk | `audit.ts`, `chain-check.ts`, `/admin/chain` |
| `rate-limit.ts` | Limits, with /help exempt | `ratelimit.ts` (shared buckets, L95–L106); `/help` never limited |
| `step-up-guard.ts` | Re-verify before a high-impact act | MFA codes + passkeys (L74), sessions rotate on privilege change (`auth.ts`). A per-action step-up token does not exist: see the operator list. |
| `member-session.ts` | Resolve the signed-in actor | `hooks.server.ts` + `auth.ts` (`locals.session`) |
| `request-context.ts` CSRF origin check + security headers | Refuse cross-site writes; strict headers | `hooks.server.ts` (`cross_origin` 403, CSP, Permissions-Policy denying geolocation) |
| `hooks-pipeline.ts` | One request pipeline | `hooks.server.ts` (load-shed, fail-open crisis path) |
| `pg-pools.ts`, `six-store-guard.ts`, `six-store-audit-runner.ts` | Per-store pools and a store matrix | `db.ts` (one pool per store), `store-isolation` and `db-grants` audits |
| `api/safety/blocks` (N10, N37) | Block a member | `room-prefs.ts` blocks (A15/A20, L-U11). Gemini's "everywhere, both directions" block is wider; see the operator list. |
| `api/mod/reports`, `api/mod/reports/[id]`, `mod/reports`, `mod/reports/[id]` (MD-02, MD-03) | The report queue and a decision | `/moderate` + `reports.ts` (two queues kept apart, `two-queues.mjs`). Gemini's paging idea is the tester's F-02 (oldest 50 only), for the correctors. |
| `api/mod/firesides`, `mod/rooms` (MD-08) | Approve Fireside requests | `/moderate` Fireside requests (`fireside-community.ts`, migration 0043) |
| `api/clinical/care-queue`, `care-queue/[id]`, `pro/care-queue` (PR-09, PR-10) | The on-call queue and ticket view | `/expert` claim view + `triage.ts` + care messages (`clinical.care_messages`, migration 0044) |
| `api/clinical/sessions/[id]/messages` (E5) | A text thread inside a booked session | care thread (0044) + `bookings.ts`. A per-session thread is not separate: see below. |
| `admin/+page` (AD-01), `pro/+page` (PR-01), `mod/+page` (MD-01) | Staff home | `/admin`, `/expert`, `/moderate` |
| `api/system/health` | Health for status | `/api/health` (never shed) |
| `admin/verifiers` (AD-03) | Who verifies experts | `/verify` (a logged human decision, migration 0015) |
| `pro/apply`, `pro/profile`, `pro/availability`, `pro/bookings` (PR-02–05) | Expert onboarding, profile, hours, bookings | `/api/expert/credentials`, `/api/expert/profile`, `/api/experts/[handle]/availability`, `/api/expert/bookings` |
| `api/checkin` (Gemini's rewrite) | Check-in | Ours is kept: consent gate, triage, `clientRef` dedupe |

## Needs the operator before any build (not built)

| Gemini file(s) | What it does for a member or staff | Fits our four stores? | Needs |
|---|---|---|---|
| `db/migrations/001_six_store_boundaries.sql`, `002`, `003`, `004` | The six schemas and roles | No: decided out (operator 20 Dec, "Keep it out") | S, R |
| `research-custodian-store.ts`, `api/research/studies`, `api/research/releases`, `api/custodian/unlink`, `api/sponsor/summary`; pages `/research/*` (RS-01–12), `/sponsor/*` (SP-01–04) | Studies, k≥10 releases, a custodian holding the research-ID link, a sponsor's aggregate view | The aggregate idea fits analytics (de-identified at capture). The custodian link does not: a re-identification key is a store of its own. Analytics capture is not wired today, so any view would be empty. | SR (researcher, custodian, sponsor); for the custodian: S + R + M; analytics capture first (Data-Lifecycle type 10) |
| `api/admin/roles`, `admin/roles` (AD-02) | An admin changes a staff role, with step-up and target MFA | Yes (operational `accounts.role`) | Fits with no new store. But a role change is a Tier-1 auth surface (justification checkpoint, session rotation, MFA, alert other admins), and Gemini's step-up token needs a table (M). Operator: build role changes in-app, or keep them a logged CLI task? |
| `api/admin/kill-switches`, `admin/kill-switches` (AD-16), the maintenance mode in `request-context.ts` | Switch features off in an emergency; read-only mode, with help never switched off | Yes (operational) | M (a flags table) + a written list of what may be switched off (help never) |
| `api/admin/sponsors`, `admin/sponsors`, `admin/brothers-fund`, `sponsor/brothers-fund`, `sponsor/pool` (AD-05, AD-06) | Sponsor-paid session pools and a hardship fund | Operational, but payments/ledger | SR (sponsor) + M + money handling (a lawyer, the operator) |
| `api/admin/helplines`, `admin/helplines` (AD-07) | A two-person dial-check record for each helpline | A dial-check record fits operational, but editing numbers never does (numbers live only in `docs/extracted/crisis-lines.json`) | M (check records only, numbers untouched) — and the §12.4 re-dial itself is a person's task |
| `api/mod/appeals`, `mod/appeals`, `mod/appeals/[id]` (MD-05, MD-06, MS-20/21) | A member asks for a second look at a decision; a different moderator decides | Yes (operational `reports`) | M (an appeals table or columns) |
| `api/mod/dm-history/[id]`, `mod/dm-history/[id]` (MD-10) | A moderator reads the edit history of a REPORTED DM, with step-up and a reason | Operational; whether DM edit history is kept today is not checked here | M + the MDR's DM safety design + the justification checkpoint |
| `api/mod/crews`, `mod/crews` (MD-09, N88) | Members propose crews; moderators approve | No crews concept in our data | M + a product decision on "crews" |
| `mod/held` (MD-04), `help/post-waiting` (HP-15) | Posts held for a person before showing | `posts.visibility` exists (0042), but no "held" state | M + a clinician/operator call: the lexicon must never block a post (CLAUDE.md §2) |
| `mod/timeouts` (MD-07), `mod/scams` (MD-11), `mod/words` (MD-12), `mod/rituals` (MD-13), `mod/wellbeing` (MD-14), `mod/pro-concerns` (MD-17) | Timeouts, scam flags, a word list, rituals, moderator wellbeing, concerns about an expert | Operational | M for each; the word list touches the clinician lexicon (one lexicon only) |
| `api/clinical/ask-expert`, `pro/ask-expert` (HP-20–23, PR-08) | Members ask experts a question (max 3 open) | Clinical | M + clinician sign-off (an answer to a health question is clinical content) |
| `api/clinical/access-requests`, `pro/access-requests` (PR-11, ST-18) | An expert asks a member to see his check-ins; silence means no | Clinical + a consent purpose | M + a new consent purpose and wording (lawyer) |
| `api/clinical/sessions/[id]/notes`, `pro/sessions/[id]/notes` (PR-07), `pro/supervision` (PR-14) | Private process notes; clinical supervision | Clinical, field-encrypted | M + SR (clinical lead) + retention (OPEN, clinician + lawyer) |
| `pro/trends/[handle]` (PR-52), `pro/tasks/new`, `pro/authoring`, `pro/payouts` (PR-12–15) | Mood trends for an expert, homework tasks, articles, payouts | Clinical / operational | Trends need the access-request consent above; payouts need money handling; tasks and authoring need M |
| `api/map/provinces` (A13) | Province totals, k≥10, after his own check-in | Province is not captured today | M + a consent purpose (location is special data) |
| `member-core-store` everywhere-block (both directions, DMs stay closed) | Block across rooms, DMs and search | Operational | M (or a widening of `room-prefs.ts` blocks) + the DM safety design |
| `admin/directory`, `admin/partners`, `admin/events`, `admin/content`, `admin/contact`, `admin/grootman-vetting`, `admin/languages`, `admin/legal-gates` (AD-04, AD-08–AD-14) | Admin editing of the directory, partners, events, content, contact, mentor vetting, languages and pre-launch gates | Operational / config | Each needs M or a config-write path. The directory has provenance rules (verified-on dates). Mentor vetting touches NODE A14 (§12.6). Languages and legal gates are read-only views of config. Low value, Screens-team pages. |
| `step-up-guard.ts` | A single-use, short-lived re-check before a high-impact act | Operational | M (a token table) + which acts need it (operator) |
