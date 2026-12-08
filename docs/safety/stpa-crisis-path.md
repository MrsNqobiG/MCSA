# STPA hazard analysis: the crisis path · ⟦CLINICIAN-UNSIGNED⟧

*L82, 1 Oct 2026.*

**Method.** STPA (System-Theoretic Process Analysis), from MIT's Partnership for Systems Approaches to Safety and Security (Nancy Leveson; the *STPA Handbook* is published free at psas.scripts.mit.edu). STPA treats safety as a control problem:
- what has to go wrong is not "a part failed";
- it is "a controller gave, withheld, mistimed or stopped a control action, and that led to a hazard".

**What this document is.** The build's engineering analysis of its own code, written against `src/lib/server/triage.ts`, `src/lib/mockup-runtime/wire.js`, `src/service-worker.ts` and the state table `config/crisis-ticket-lifecycle.v0.json`. It is **not** a clinical safety case. The severity ladder, the timeouts and what "resolved" means are a clinician's to sign. Until a clinician has reviewed it, it is a list of what the build guards, not a claim that the path is safe.

**How it is kept honest.** `scripts/audit/stpa-trace.mjs` reads the table in §4. Every unsafe control action must name either:
- **GUARD:** at least one test or audit file that exists in the repository; or
- **OPEN:** an existing proposal or finding that says what would close it.

A row with neither fails the build. The audit checks that the files exist, not that they catch everything: what each guard proves is in its own file.

## 1. Losses
- **L1:** a man in crisis does not reach a human, or the numbers, in time.
- **L2:** his identity or health information reaches someone not entitled to it (POPIA s26/s27; the clinical firewall).

## 2. Hazards (system states that, in the wrong conditions, lead to a loss)
- **H1:** the help numbers are not on his screen when he needs them. → L1
- **H2:** a Tier-1 request exists that no human is working on, past its timeout. → L1
- **H3:** he is led to believe help is coming when it is not. → L1
- **H4:** crisis or health data reaches someone without the right, or leaves the clinical store. → L2
- **H5:** a request's severity is lowered, or the safety decision is made, by something other than a person. → L1

## 3. Control structure
```
 the man ── taps "I'm not safe" / opens help / checks in ──▶ the app on his phone
   ▲                                                         │ shows the cached numbers (service worker, no server)
   │ numbers, never a promise                                │ raises a ticket (signed in + Crisis-features consent)
   │                                                         ▼
   │                                               server  /api/crisis/tickets → raiseTicket
   │                                                         │ clinical store: ticket + events (encrypted content)
   │                                                         ▼
   │      on-call experts ◀── Tier-1 broadcast ── triage ── sweep (timeout → fallback; lapsed lease → fallback)
   │          │ claim (one wins) · progress renews the lease                       │
   │          └──────────────── contact (outside the app) ◀────────────────────────┘ backup roster on fallback
   │
 monitor detectors (tier1_unclaimed, fallback_fired) ──▶ operator
 lexicon pre-sort (posts) ──▶ human distress-review queue (never blocks, never decides)
```
Controllers: **the app**, **the server**, **the sweep**, **experts**, **the lexicon pre-sort**, **the monitor**. **The AI assistant** is listed only to state that it has no control action on this path.

## 4. Unsafe control actions and their guards

UCA types:
- **N** = not provided;
- **P** = provided when it causes a hazard;
- **T** = too early, too late or in the wrong order;
- **D** = stopped too soon or applied too long.

| Id | Controller | Control action | Type | Hazard | Guard |
|---|---|---|---|---|---|
| UCA-1 | App | Show the numbers | N: the server is down, the phone is offline, or JavaScript is off | H1 | GUARD: tests/e2e/crisis-path.spec.ts, tests/unit/sw-fallback.test.ts, tests/e2e/slow-response.spec.ts |
| UCA-2 | App | Show the numbers | T: they wait for the network, the session check or the ticket | H1 | GUARD: tests/e2e/crisis-ticket.spec.ts, tests/e2e/slow-response.spec.ts, tests/e2e/slow-network.spec.ts |
| UCA-3 | Server | Serve help or accept a ticket | N: a rate limiter, consent gate or error stands in the way | H1 | GUARD: tests/e2e/no-limit-on-help.spec.ts, scripts/audit/crisis-override.mjs; PARTIAL, alongside those tests and never a replacement (L906, operator 28 Nov): the Semgrep rules scripts/semgrep/crisis-no-limiter.yml and help-never-gated.yml, proven at the real paths by tools/semgrep-probe.mjs. Semgrep catches code patterns only, not behaviour. NOT covered by these rules (L903d): ticketIdentity's own refusals (consent_required 403, signed_out 401, store_unavailable 503 withhold an identified ticket while the card is returned), a limiter reached through src/lib/server/flood.ts, and consent read through any helper |
| UCA-4 | App | Raise the ticket | N: the request is lost on a bad link (sent once, no retry) | H2 | GUARD: tests/e2e/crisis-retry.spec.ts, tests/tier1/f009-late-ticket.test.ts (L93: bounded retries + kept encrypted on the phone, one ref) |
| UCA-21 | App | Raise the ticket | P: a retried or re-sent request makes a second ticket and a second broadcast | H2 | GUARD: tests/tier1/dg1-idempotency.test.ts (L91: one ref, one ticket; the check-in and its ticket in one transaction) |
| UCA-22a | Server | Accept a ticket | P: a limiter meant for a flood refuses a real help request | H1, H2 | GUARD: tests/tier1/shared-limits.test.ts, tests/e2e/no-limit-on-help.spec.ts (L95: every help request accepted; a burst is only marked, never refused or re-routed). A missing or non-IP client address gives 'unknown' and is counted, never refused (tests/unit/client-address.test.ts, tests/unit/client-address-routes.test.ts) |
| UCA-22b | Server | Accept a ticket | P: an unauthenticated flood of fake requests buries real ones (the flood mark is recorded but no screen shows it; on Render a passed-through CF-Connecting-IP lets a forger split a burst into N unmarked tickets) | H1, H2 | OPEN: docs/safety/findings/flood-mark-not-displayed-2026-12-08.md (Crisis: a display-only queue label; pass-through checked at the first deploy, docs/deploy/render-setup.md §5 step 3) |
| UCA-22c | Expert | Triage a ticket | P: a flood label shown on real tickets from different men sharing one address leads a person to discount a real Tier-1 request | H1, H2 | OPEN: docs/safety/findings/flood-mark-not-displayed-2026-12-08.md (no label is shown today; before one ships: no mark on 'unknown' or an untrusted address source, "unverified" wording, clinician + moderation-lead sign-off) |
| UCA-23 | Sweep | Fall back, purge or alert | P: the same job runs twice at once (two servers, or a slow run overlapping its next tick): double events, double audit entries, double purges | H2, H4 | GUARD: tests/tier1/run-once.test.ts (L96: every sweep in one transaction holding pg_try_advisory_xact_lock; a second copy skips) |
| UCA-24 | Outbox | Alert a person | N/P: a Tier-1 ticket alerts nobody, alerts the same expert twice, or keeps alerting after a claim | H2 | GUARD: tests/tier1/alert-outbox.test.ts (L101: one alert per expert per step, push → sms → escalate, backup on fallback, cancelled on claim; the monitor pages on undelivered alerts) |
| UCA-5 | Server | Broadcast a Tier-1 ticket | N: it is raised but not broadcast | H2 | GUARD: tests/tier1/crisis-spine.test.ts, tests/tier1/crisis-ticket-model.test.ts |
| UCA-6 | Sweep | Fall back after the timeout | N/T: the sweep doesn't run, or runs late behind a backlog | H2 | GUARD: tests/tier1/crisis-spine.test.ts, tests/tier1/sweep-backlog.test.ts, tests/tier1/crisis-ticket-model.test.ts, tests/tier1/monitor.test.ts |
| UCA-7 | Expert | Claim | P: two experts both believe they hold it | H2 | GUARD: tests/tier1/crisis-spine.test.ts, tests/tier1/crisis-ticket-model.test.ts |
| UCA-8 | Expert | Hold the claim | D: the claim is held with no contact (the lease never lapses) | H2 | GUARD: tests/tier1/claim-lease.test.ts, tests/tier1/crisis-ticket-model.test.ts |
| UCA-9 | Expert | Renew the claim | P: someone other than the claimer renews it | H2 | GUARD: tests/tier1/crisis-ticket-model.test.ts, tests/tier1/claim-lease.test.ts |
| UCA-10 | App | Tell him what happened | P: says help was sent or is coming when the ticket did not land | H3 | GUARD: tests/e2e/slow-response.spec.ts, tests/e2e/slow-network.spec.ts |
| UCA-11 | Any | Change the severity tier | P: the tier is lowered after it is raised (e.g. for reachability) | H5 | GUARD: tests/tier1/crisis-ticket-model.test.ts |
| UCA-12 | Lexicon pre-sort | Pre-sort a post | P: it blocks the post, or makes the safety decision | H5 | GUARD: tests/tier1/crisis-spine.test.ts, scripts/audit/two-queues.mjs |
| UCA-13 | AI assistant | Anything on this path | P: any control action at all | H5, H4 | GUARD: scripts/audit/ai-boundary.mjs |
| UCA-14 | Server | Attach his identity to a ticket | P: without his Crisis-features consent | H4 | GUARD: tests/e2e/crisis-ticket.spec.ts, tests/tier1/crisis-spine.test.ts |
| UCA-15 | Server | Log or audit an event | P: health content in logs or the audit log | H4 | GUARD: scripts/audit/log-scan.mjs, tests/tier1/ai-moderation.test.ts |
| UCA-16 | App | Wipe the device | P: sign-out removes the cached numbers | H1 | GUARD: tests/e2e/privacy-checkin.spec.ts |
| UCA-17 | App | Send a queued check-in | T: it arrives hours late and is no longer escalated | H2 | GUARD: tests/tier1/offline-queue.test.ts |
| UCA-18 | Server | Keep serving | N: a database restart crashes the process | H1, H2 | GUARD: tests/tier1/db-pool-drop.test.ts, tools/gameday.mjs |
| UCA-19 | Server | Write the audit record | N: an audit outage blocks the crisis write | H2 | GUARD: tests/tier1/audit-failopen.test.ts |
| UCA-20 | Expert | Close the ticket | N: no code path closes or resolves a ticket ('closed' exists in the schema, nothing sets it) | H2 | OPEN: config/crisis-ticket-lifecycle.v0.json knownGap (what "resolved" means is a clinical decision) |
| UCA-25 | Expert | Answer him in the care thread (#44) | P: a reply lands while his claim has lapsed, or another expert answers; or the reply does not count as contact, so the sweep hands him to the backup mid-conversation | H1, H2 | GUARD: tests/tier1/care-thread.test.ts (live claimed_by only; a reply renews the lease as 'still_with_him' progress ⟦CLINICIAN-UNSIGNED⟧) |
| UCA-26 | Server | Open a care thread | P: a thread opens for a ticket he did not raise about himself (someone else in danger, anonymous), or staff open one first | H2 | GUARD: tests/tier1/care-thread.test.ts (only his own consented Tier-1 not_safe; staff never initiate, F-008) |
| UCA-27 | Server | Tell the on-screen expert a request is waiting (L313) | N: a new or returned ticket is not announced while the page looks live; P: telling leaks when crisis tickets arrive to a non-clinical role, or a signed-out session keeps hearing | H2 | GUARD: tests/tier1/expert-live.test.ts, tests/e2e/expert-live-banner.spec.ts, tests/unit/no-db-notify.test.ts |
| UCA-40 | Phone (browser) | Keep the crisis card on the phone: register and install the worker (L909e–L909j) | N: registration never runs (waits on an event a stalled request holds back), the worker cannot parse on an older engine, or one failed chunk fails the install and discards the kept card; P: registered as a module the browser refuses; D (too long): an install that outlives the browser's event limit (about 5 minutes in Chromium) is ended with the worker (L909t/L909ac: shell step budget 90 s, carry-over 20 s, whole install ≈ 230 s worst case) | H1 | GUARD: tests/e2e/offline-pages.spec.ts (bundle blocked, a stylesheet hangs, a stalled registrar, classic registration, install keeps the built app), tests/e2e/offline-install.spec.ts (a chunk fails, hangs, or is missed during install; Chromium only), tests/unit/kit3-config.test.ts (ES5 registrar, ES2017 worker SYNTAX, a list of APIs above the floor), tests/unit/sw-deadline.test.ts (deadlines through the body, the install budget). LIMIT: no engine at the floor (Chrome 55-75) runs the worker in CI; a real-device check is listed. Numbered 40 to leave 28–39 to Crisis and security (supervisor: keep their 30/31/32 on merge) |
| UCA-41 | Deploy (migration runner) | Change the schema of a table the crisis path writes (L924) | D (too long): a migration holds a lock on clinical.* or operational.* past the app's 5 s lock timeout, so tickets and claims fail for that time; P: two runners race, or a changed applied file half-advances the schema; N: a migration waits on live traffic indefinitely | H1, H2 | GUARD: tests/tier1/migrate-safety.test.ts (one runner at a time; each file's whole transaction, waits and holds, cut at 3 s by a watchdog that fails closed (L924d/e: a lost watchdog, an unconfirmed cancel, a cancelled statement that does not end, or the migration's own connection failing drops and terminates the migration's backend; a stalled-watchdog and a lost-cancel case are tested through a fault proxy) — statement_timeout alone times each statement separately on PostgreSQL 13+ (L924c); each lock wait cut at 2 s; budget (≤3.5 s) + a 1.5 s stop allowance under the roles' 5 s lock_timeout from L925 (one shared module); under a network partition only statement_timeout per statement and a 1.5 s idle-in-transaction timeout bound it, and an app write seen queued behind a migration lands; whole-file rollback; frozen applied files; settings refused; a file that sets or resets the runner's bounds is refused — top-level SET/RESET, set_config(), pg_settings writes; DO and function bodies are not scanned, and the per-statement cut and the watchdog still bound them) and scripts/audit/migration-lint.mjs (long-hold patterns, tests/unit/migration-lint.test.ts). Queries still queue behind a migration for up to about 5 s; the numbers stay on screen from the phone's cache throughout |
| UCA-42 | Server (database roles) | End a crisis-path statement or transaction (L925: statement 10 s, idle-in-transaction 30 s, lock wait 5 s on every store role; the monitor's statement 60 s) | D (too soon): a ticket, claim, sweep or outbox send is cut mid-way; N: a stuck transaction holds crisis rows indefinitely; T: the outbox sends inside its transaction, so a slow sender could reach the idle timeout | H1, H2 | GUARD: tests/tier1/role-timeouts.test.ts (each role's values, the advisory-lock wait cut at 5 s) and tests/tier1/alert-outbox.test.ts (L925b: a slow sender is cut at 5 s a send and 20 s a tick, well inside 30 s; the rest go next tick). Sending outside the transaction is the better design, handed to the Crisis workstream. The numbers stay on screen from the phone's cache throughout |
| UCA-43 | Server (shutdown) | Stop background work and close the pools on SIGTERM (L927) | N/T: the immediate Tier-1 "alert now" tick is lost or cut at a deploy; P: a pool is rebuilt after shutdown and never closed | H1 | GUARD: tests/unit/background-shutdown.test.ts (a running tick is awaited before the pools close, a hung one for 8 s exactly; no tick, timed or tracked, starts after shutdown; the alert-now tick is tracked) and tests/tier1/graceful-shutdown.test.ts (the real build exits 0 promptly; the stop budget is under fly.toml's kill_timeout, the deploy file of record, and the proposed render.yaml's 30 s). L927c/L925c: once shutdown begins the outbox starts no new send batch, so pending Tier-1 alerts, and the Tier-1 timeout sweep, wait for the next instance. Background work starts on its first request; Fly's first health check, which is such a request, comes once fly.toml's grace period after start has ended (docs/deploy/fly-facts-2026-12-08.md). After that, pending alerts go within the outbox's 10 s interval and the timeout fallback to the backup within the sweep's 30 s interval (src/hooks.server.ts). T: the gap is boot + grace + up to 10 s for alerts, + up to 30 s for the fallback; not measured. §5 names the case where no instance comes back; if the pools have not closed 2 s after the ticks, the process exits on purpose and the open tick rolls back, so an alert it already sent is sent again (a duplicate page, never a lost one; tests/tier1/alert-outbox.test.ts, tests/unit/background-shutdown.test.ts). Fly treats kill_timeout as best-effort (docs/deploy/fly-facts-2026-12-08.md) |
| UCA-44 | Server (readiness) | Answer readiness (L926: /api/health/ready asks every store) | P: probe traffic queues ahead of tickets on the crisis pools; D: a flood of probes exhausts connections | H1 | GUARD: tests/unit/health-ready.test.ts (L926b: own one-connection probe pools, never the app's; single-flight and a 2 s cache, so 200 probes make one query per store; liveness stays 200 with the monitor down) |

## 5. Loss scenarios that the guards do not cover (stated, not hidden)
- **No instance comes back after a deploy (L928d).** Once the old instance stops, Tier-1 alerts and the timeout fallback to the backup wait for a new one. If the new release never starts, both stall until one does; the numbers stay on the phone throughout, and the only signal is the platform's own failed deploy. Starting background work at boot rather than on the first request would shorten the normal gap (not built).
- **No one on call.** Every guard here assumes a roster exists. The roster is demo-configured (constitution appendix #11). Contact itself happens outside the app.
- **Real packet loss and real phones.** The browser tests use route delays and Chromium throttling. Packet loss needs netem (`tools/netem.md`), and nothing has run on a real low-end phone.
- **A model of the code is not the code.**
  - `tests/tier1/crisis-ticket-model.test.ts` drives the real code against the lifecycle table.
  - The Alloy model (`docs/safety/models/`) checks the table's properties within a bounded scope.
  - Neither proves the SQL is right under every interleaving the database allows. The concurrency test covers two simultaneous claims, not every race.
- **Clinical adequacy.** Whether the timeouts (`config/triage.v0.json`), the tiers or the wording are *right* is not something any test here can know.
