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
Controllers: **the app**, **the server**, **the sweep**, **experts**, **the lexicon pre-sort**, **the monitor**, **the release** (it changes the tables these requests are written to). **The AI assistant** is listed only to state that it has no control action on this path.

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
| UCA-3 | Server | Serve help or accept a ticket | N: a rate limiter, consent gate or error stands in the way | H1 | GUARD: tests/e2e/no-limit-on-help.spec.ts, scripts/audit/crisis-override.mjs |
| UCA-4 | App | Raise the ticket | N: the request is lost on a bad link (sent once, no retry) | H2 | GUARD: tests/e2e/crisis-retry.spec.ts, tests/tier1/f009-late-ticket.test.ts (L93: bounded retries + kept encrypted on the phone, one ref) |
| UCA-21 | App | Raise the ticket | P: a retried or re-sent request makes a second ticket and a second broadcast | H2 | GUARD: tests/tier1/dg1-idempotency.test.ts (L91: one ref, one ticket; the check-in and its ticket in one transaction; on a server with no field key the request alone goes in, and the check-in finds it later by the same ref: tests/tier1/no-key-help.test.ts) |
| UCA-22 | Server | Accept a ticket | P: an unauthenticated flood of fake requests buries real ones, or a limiter meant for it refuses a real one | H1, H2 | GUARD: tests/tier1/shared-limits.test.ts, tests/e2e/no-limit-on-help.spec.ts (L95: every help request accepted; a burst is only marked as one group, never refused or re-routed) |
| UCA-23 | Sweep | Fall back, purge or alert | P: the same job runs twice at once (two servers, or a slow run overlapping its next tick): double events, double audit entries, double purges | H2, H4 | GUARD: tests/tier1/run-once.test.ts (L96: every sweep in one transaction holding pg_try_advisory_xact_lock; a second copy skips) |
| UCA-24 | Outbox | Alert a person | N/P: a Tier-1 ticket alerts nobody, alerts the same expert twice, or keeps alerting after a claim | H2 | GUARD: tests/tier1/alert-outbox.test.ts (L101: one alert per expert per step, push → sms → escalate, backup on fallback, cancelled on claim; SG1: reminded every period while it still waits, whatever its age; the monitor pages on undelivered alerts) |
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
| UCA-19 | Server | Write the audit record | N: an audit outage blocks the crisis write. T: a log that hangs holds the request, the alert, his answer, the professional's queue or his claim back (L942: the request and the alert wait for no line; the others for a set time) | H2 | GUARD: tests/tier1/audit-failopen.test.ts, tests/unit/triage-log-hangs.test.ts |
| UCA-20 | Expert | Close the ticket | N: no code path closes or resolves a ticket ('closed' exists in the schema, nothing sets it) | H2 | OPEN: config/crisis-ticket-lifecycle.v0.json knownGap (what "resolved" means is a clinical decision) |
| UCA-25 | Expert | Answer him in the care thread (#44) | P: a reply lands while his claim has lapsed, or another expert answers; or the reply does not count as contact, so the sweep hands him to the backup mid-conversation; N: he presses "Check for a reply" again and the browser asks nothing, so a new reply stays unseen, or a reply lands while he is writing and he is told only "Sent." (tests/e2e/care-thread.spec.ts); or his message is stored, the answer is lost, he sends it again, and nobody tells the professional (tests/tier1/care-conversation.test.ts) | H1, H2 | GUARD: tests/tier1/care-thread.test.ts (live claimed_by only; a reply renews the lease as 'still_with_him' progress ⟦CLINICIAN-UNSIGNED⟧) |
| UCA-26 | Server | Open a care thread | P: a thread opens for a ticket he did not raise about himself (someone else in danger, anonymous), or staff open one first | H2 | GUARD: tests/tier1/care-thread.test.ts (only his own consented Tier-1 not_safe; staff never initiate, F-008) |
| UCA-27 | Server | Tell the on-screen expert a request is waiting (L313) | N: a new or returned ticket is not announced while the page looks live; P: telling leaks when crisis tickets arrive to a non-clinical role, or a signed-out session keeps hearing | H2 | GUARD: tests/tier1/expert-live.test.ts, tests/e2e/expert-live-banner.spec.ts, tests/unit/no-db-notify.test.ts |
| UCA-29 | Operator | Change the key that stored words are sealed under (L942) | P: a missing key, or a wrong one under an id in use (seen only when a staff value is stored under it), takes pages down, or leaves a man's words, a staff phone or a second factor unreadable while he waits; an old key is destroyed while something still needs it. With refused settings the reminders, the fall-back, the alerts and the monitor never start, so a man already waiting is not attended to, while `/help` still answers. With no key at all "I'm not safe" is stored, without any words sent with it, and so is the request of a heavy check-in; but no staff phone rings, a professional with a second factor needs a recovery code to get in, nobody can write in a care thread, and the check-in itself waits on his phone. The monitor's incident calls nobody. Not solved here: the runbook puts a person at the queue before every restart | H1, H2 | GUARD: tests/tier1/no-key-help.test.ts, tests/unit/wrong-settings-help.test.ts, tests/tier1/words-not-readable.test.ts, tests/tier1/every-list-survives.test.ts, tests/tier1/field-reseal.test.ts, tests/tier1/key-missing-told.test.ts, tests/tier1/mfa.test.ts, tests/unit/key-documents.test.ts |
| UCA-45 | Host | Send people to one of several servers whose settings are refused (L942) | P: `/help` answers there, so the host's check keeps it in use, and "I'm not safe" can't be stored on that server while another could take it. That server sends no reminder or alert either; another one does. The phone keeps the request and tries again, and the numbers are shown | H1 | GUARD: none possible — the choice belongs to the host's settings, and one server is assumed today. Pointing the check at `/api/health` would take the numbers away with a single server. The runbook says to look at every server after a change (`docs/runbooks/field-key-rotation.md`) |
| UCA-47 | Release | Change a table that "I'm not safe" writes to (L942) | P: a migration waits for such a table with no limit, and every new request waits behind it until it fails; or an index on the audit log is built for so long that every line waits. The guard knows ALTER, DROP, TRUNCATE, LOCK, a trigger, a reference and an index on the clinical and audit stores and the consent records, the first five on the accounts table too, and DROP INDEX in those stores; also when a statement is broken over lines. The limit is on the wait for the lock (two seconds at most), and for the audit log on the build as well. Not covered: a rule added to a table (a CHECK, for example) that first reads every row there; the guard limits the build of an index only | H2 | GUARD: tests/unit/key-documents.test.ts, tests/tier1/audit-failopen.test.ts |
| UCA-48 | App | Delete a check-in that waits on the phone, when he takes back his yes to keeping feelings (L942) | P: he tapped the heaviest face with no signal, or while our server had no key, so nobody has been told. The phone deletes it unsent, as the law asks, and no request is ever made. The page where he takes it back says that it is deleted, not that nobody will hear of it ⟦CLINICIAN⟧. Where our server had already put his request on the list, it stays there; a request made with "I'm not safe" stays too | H2 | GUARD: tests/e2e/feelings-consent.spec.ts |

## 5. Loss scenarios that the guards do not cover (stated, not hidden)
- **No one on call.** Every guard here assumes a roster exists. The roster is demo-configured (constitution appendix #11). Contact itself happens outside the app.
- **Real packet loss and real phones.** The browser tests use route delays and Chromium throttling. Packet loss needs netem (`tools/netem.md`), and nothing has run on a real low-end phone.
- **A model of the code is not the code.**
  - `tests/tier1/crisis-ticket-model.test.ts` drives the real code against the lifecycle table.
  - The Alloy model (`docs/safety/models/`) checks the table's properties within a bounded scope.
  - Neither proves the SQL is right under every interleaving the database allows. The concurrency test covers two simultaneous claims, not every race.
- **Clinical adequacy.** Whether the timeouts (`config/triage.v0.json`), the tiers or the wording are *right* is not something any test here can know.
