# MCSA — Offline + Demo Readiness Plan v1 (17 Oct 2026)

Status: PLAN. Nothing in this document has been built yet. Findings come from reading the code on `build/st5` (last change 2 Oct, ledger L87). None of them has been run in this session.

## Operator direction (17 Oct)
- "we need this thing demo'ed and flawless"; "I want the entire app flawless".
- Offline scope: cold open of the full app, crisis ticket queued offline, room posts queued offline, installable app icon, "literally everything".
- Stage 2 and Stage 3 dates and format: unknown. Demo phone: the operator's own phone. Icon: "MCSA + logo, plainly".

## Limits, stated first
1. **"Flawless" can't be proven.** The bar here is that every demo step passes an automated offline test on 5 browser engines and a rehearsal on the operator's phone.
2. **Some things can't work offline at all:** anything that needs the server or another person. That means:
   - sign-up, sign-in and passkeys (the server issues the challenge);
   - MFA and recovery;
   - a message or ticket reaching anyone;
   - staff claiming a ticket;
   - confirming a booking;
   - a live rally.

   Offline, each of these either **queues** (kept encrypted on the phone and labelled "not sent yet") or says **"needs signal"**. It never pretends to have been sent.
3. **A test on a real phone needs HTTPS.** Service workers run only on HTTPS or localhost, and the phone can't reach the PC's localhost. So rehearsing on the operator's phone needs a hosted demo instance (CLAUDE.md §12.2, operator approval) or an HTTPS tunnel.
4. **The shell on the operator's computer is down** (17 Oct). Building and testing will happen in the cloud workspace on a copy of the code, without `.env`. Changed files get written back for the operator to commit.

## Findings from the code (read, not run)
| # | Finding | Evidence | Confidence |
|---|---|---|---|
| F1 | `/help` crisis card is cached at install and always served cache-first | `src/service-worker.ts` | High (code + earlier CI offline leg) |
| F2 | If the app is already open, it keeps working offline; consent switches and check-ins queue encrypted and send on reconnect | `tests/e2e/offline-queue.spec.ts` | High (test passed in CI) |
| F3 | **CONFIRMED 17 Oct by test: a cold open with no signal shows the crisis card, not the app, on 29 of 29 member screens.** `/` is server-rendered (`+page.server.ts`) and is not in `build`/`files`; the navigate handler never caches responses, so `caches.match('/')` misses and it falls back to `/help` | `src/service-worker.ts`, `src/routes/+page.server.ts` | High (reconstructed: `tests/e2e/offline-cold-open.spec.ts`, Chromium, true offline) |
| F4 | The offline queue covers only `/api/consent` and `/api/checkin`; posts are not queued | Feature Walkthrough v1 (story 7) + spec | High |
| F5 | A crisis ticket has no retry or offline queue (F-009, a STOP) | SESSION_STATE; `docs/proposals/crisis-ticket-retry.md` (not yet read) | High |
| F6 | `manifest.webmanifest` has `"icons": []`, so Android Chrome won't offer install | `static/manifest.webmanifest` | High on the file; medium on the Chrome rule (not checked for the current Chrome) |
| F7 | Data GETs (`/api/feed`, `/api/me`, room posts …) are not cached, so offline screens show the mock-up's seeded state, not his last-seen data | `src/service-worker.ts` (no `/api/` branch) | Medium-high |

Claim check: the Invention Disclosure answers claim offline capability **only for the help path** ("needs no account, no data and no server"). That matches F1. The submitted SATIC application text has not been seen. Any slide that says "the app works offline" must match whatever this plan actually delivers.

## Phase 0 — Diagnostic
- **D1 Ground truth.** Checkable:
  - each of the 40 screens opens from cold with no signal;
  - each write either queues as ciphertext with "not sent yet" or shows "needs signal";
  - the server holds nothing until reconnect, then holds it exactly once;
  - `/help` is still served first;
  - the manifest is installable;
  - the suites are green on 5 engines.

  Judgment: demo flow and the wording of the offline messages.
- **D2 Grain.** One service-worker change, or one write endpoint, or one screen group per unit.
- **D3 Global.**
  - No screen ever shows a queued thing as sent.
  - The crisis card stays first.
  - The on-phone cache stays small (prepaid data).
  - Log-out wipes everything stored on the phone.
- **D4 Silent failures.**
  - (a) Playwright's `setOffline` isn't the same as airplane mode on Android Chrome. **Blind-risk** → external anchor: a rehearsal on the operator's phone.
  - (b) "Lie-fi" (connected, but no data comes through) hangs where true offline wouldn't. **Blind-risk** → test with aborted and stalled routes.
  - (c) A cached old page survives a new release. **Blind-risk** → a test asserts the new version replaces the old one.
  - (d) A queued crisis ticket reads as if a human was alerted → an e2e test asserts both the wording and that the server holds nothing.
  - (e) Personal data cached unencrypted on a shared phone → a test asserts ciphertext only and a wipe on log-out.
- **D5 Anchor.** The existing `offline-queue.spec.ts` pattern: kept, encrypted, told, sent on return, never pretended.
- **Class C.**
  - A-treatment: offline behaviour, queues, manifest, tests.
  - B-treatment: demo story and copy.

## Phase 1 — Units (in order)
| Unit | Job | Gate |
|---|---|---|
| U0 | Copy the code to the cloud workspace (no `.env`, no `node_modules`); `npm ci`; Postgres 16; reproduce baseline green (Tier-1 + e2e Chromium) | none (`npm ci` installs only locked deps) |
| U1 | **Red test first:** cold open with no signal for every screen via `?screen=` must show the app, not the card. Confirms or refutes F3 | none |
| U2 | Service worker: keep the app page from each successful navigation; offline order is cached app page, then crisis card; `/help` unchanged. **Structural: travels alone** | must not weaken §2 (help first) |
| U3 | Inventory of every write endpoint → queue / needs-signal / not reachable offline. Table only, no code | none |
| U4 | Room posts and replies queued offline (on-phone lexicon per the 5 Oct decision) | none |
| U5 | Remaining queueable writes from U3 (reactions, DMs, reports …), one per block | per item |
| U6 | "Needs signal" state for the writes that can't queue (sign-in, passkeys …): no endless spinner | none |
| U7 | Last-seen data readable offline (feed, rooms, me), stored encrypted, wiped on log-out | operator: approve storing last-seen posts on the phone |
| U8 | Crisis ticket offline (F-009): read the brief, then build only what it and the operator approve | **STOP: crisis path (§12)** |
| U9 | Manifest: "Men's Conference SA" / "MCSA", 192 + 512 + maskable icons from the MCSA logo | operator: logo source file |
| U10 | Offline e2e sweep across Chromium, Firefox, WebKit, Pixel 7, iPhone 15 | none |
| U11 | Demo instance + rehearsal on the operator's phone (airplane mode, cold open) + backup video | **§12.2 deploy approval** |
| U12 | Demo script v2 + reconciliation of every offline claim on slides and documents | none |

## Rubric (mechanical, by reconstruction)
- M1: cold offline open shows the app for every member screen (the current test covers 29 member screens; "40" counted every mock-up screen, including non-member ones).
- M2: `/help` still opens offline, cache-first, before anything else.
- M3: every queued write is ciphertext in storage, shown "not sent yet", and absent on the server until reconnect.
- M4: on reconnect, each queued write lands exactly once.
- M5: log-out wipes the queue, the cache and the keys.
- M6: no "sent" or "someone is on it" wording appears while anything is still queued.
- M7: the manifest passes the installability check.
- M8: all prior suites still green (no regression).

Judgment lens J1: a man on a dead balance understands, without being told, what was saved and what didn't go.

## Calibration probes
- **Probe G.** All tests pass, but the cached app page is from an old release, so stale code runs offline. Patch: M9, a new release replaces the cached page on the next online open.
- **Probe F.** A good build fails M1 because a staff-only screen (`/review`, `/moderate`) can't open offline. Patch: M1 scopes to the 40 member screens; staff routes are marked "needs signal".

## Progress log
- **17 Oct, U0 done.** The repo was rebuilt in the cloud from the device's `.git`: HEAD `01677ab` (`build/st5`). It runs on Postgres 16 with the CI's synthetic env (no `.env`).
  - Baseline: Tier-1 + unit 150/150; 31/31 audits pass; e2e crisis-path + offline-queue 47/47 on Chromium.
  - Caveat: Playwright 1.63 is running on the pre-installed Chromium headless shell build 1194, not the 1243 it expects.
- **17 Oct, U1 done (RED).** New spec `tests/e2e/offline-cold-open.spec.ts`: 29/29 screens show the card on a cold open; `/help` passes.
- **New finding F8.** In Chromium, `context.setOffline(true)` alone did not stop the service worker's own fetches. The first version of the test wrongly "passed" 28/29 screens. The spec now also aborts every request at the context.
  - Every existing offline test should be re-checked under true offline: added as unit U1b.
