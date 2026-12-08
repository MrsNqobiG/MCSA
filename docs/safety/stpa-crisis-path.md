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
| UCA-3 | Server | Serve help or accept a ticket | N: a rate limiter, consent gate or error stands in the way | H1 | GUARD: tests/e2e/no-limit-on-help.spec.ts, scripts/audit/crisis-override.mjs |
| UCA-4 | App | Raise the ticket | N: the request is lost on a bad link (sent once, no retry) | H2 | GUARD: tests/e2e/crisis-retry.spec.ts, tests/tier1/f009-late-ticket.test.ts (L93: bounded retries + kept encrypted on the phone, one ref) |
| UCA-21 | App | Raise the ticket | P: a retried or re-sent request makes a second ticket and a second broadcast | H2 | GUARD: tests/tier1/dg1-idempotency.test.ts (L91: one ref, one ticket; the check-in and its ticket in one transaction) |
| UCA-22 | Server | Accept a ticket | P: an unauthenticated flood of fake requests buries real ones, or a limiter meant for it refuses a real one | H1, H2 | GUARD: tests/tier1/shared-limits.test.ts, tests/e2e/no-limit-on-help.spec.ts (L95: every help request accepted; a burst is only marked as one group, never refused or re-routed) |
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
| UCA-20 | Expert; Admin (L402) | Close the ticket | N: no code path closed a ticket (until L391); N: a ticket that names no account could never be closed (until L402: an admin closes it as not reachable, with a typed reason); N: a HELD expert who reached him cannot close (it goes back to the queue: handBackHeld); P: a ticket closed on a man nobody reached, by someone not holding the claim, or by a wrong tap; P: an admin closes a ticket that names an account, or one an expert is working on now; P: a hold placed in the moment between the hold read and the close is not seen (stated, L402) | H2 | GUARD: tests/tier1/ticket-close.test.ts (only the claimer, only after first contact on THIS claim, never while held, a repeat close by him is fine; admin close only for no account and no live Tier-1 lease, reason kept in the clinical store, audit id only), tests/tier1/crisis-ticket-model.test.ts (random sequences incl. contact, close and the admin close), tests/unit/close-outcomes.test.ts (the buttons and confirmation come from config), tests/unit/security-anomaly.test.ts (bursts of closes flagged), docs/safety/models/crisis-ticket-gen.als (closedOnlyAfterContact, reachableNeedsContact, closedIsFinal; checked by tools/alloy-check.mjs). The Alloy assertions are MODEL-CONSISTENCY checks (the close guard is written into the template), not guards of the code: the model test is what holds the code to the table. What 'closed' means clinically, the outcome words and when an unreachable ticket may be closed are ⟦CLINICIAN-UNSIGNED⟧ (config/triage.v0.json) |
| UCA-30 | Server (hook) | Admit an on-call expert's claim, progress note or view (POST /expert) | P: the staff-area gate (L377) answers before the route and refuses a verified, enrolled expert, or cannot check his sign-in | H2 | GUARD: tests/unit/staff-gate.test.ts (his role always passes; a failed sign-in check is an honest 503 whose one step is the same page again), tests/e2e/claim-repeat.spec.ts and tests/e2e/expert-refresh.spec.ts (a verified expert claims through the real hook). A refused claim leaves the ticket open: the timeout sweep and the backup still run (UCA rows above) |
| UCA-31 | App (his tap on Log out / Delete my data) and Server (the purge) | Leave (sign-out + wipe, or delete + wipe) while his "I'm not safe" request is sending or kept | P: (1) leave while it is unsent without his own choice, so the wipe cancels it; (2) withhold leaving too long or draw over the numbers; (3) say "sent" when it was not; (4) trap him because the queue cannot be read; (6) the sign-out call fails after "Try once more, then log out" and he is told he is out; and on the server, the purge erases the raised ticket. (5) is a known limitation, not a control: the ticket lives on (sign-out: still linked; deletion: unlinked, his own help requests only, L402) and reaches an expert, but no reply can reach him in the app afterwards; the delete screen tells him the request stays with the on-call team without his name (L402, COPY-UNREVIEWED, LAWYER, CLINICIAN; tests/e2e/privacy-checkin.spec.ts) | H2 | GUARD: tests/tier1/rights-checkin.test.ts (the purge erases his identity and keeps his own open help request, unlinked and still claimable; his check-in item goes; a cancellation before the purge marks the account wins, after it is refused as started), tests/e2e/privacy-checkin.spec.ts. The client side (bounded wait of 13 s sending / 3 s kept then one flush; "sent" only on ok:true or a settled queue; an unreadable queue never traps him; "Try once more, then log out" only by his choice; deletion has no "anyway": it waits, operator 30 Nov; a request started while the sign-out or delete call runs goes without his name, operator 1 Dec, L402 gate 8, tests/e2e/help-not-safe.spec.ts "#0/#11") came in with wip/privacy-wipe-together (L651-L656), combined into this unit (operator 8 Dec, "Combine them, one gate"), guarded by tests/e2e/help-not-safe.spec.ts. Not covered: a request from another tab is seen only through the kept copy; closing the app mid-wait behaves as before |
| UCA-32 | Server (the purge) | Delete a ticket an expert holds (claimed) that is not his own help request: a check-in item, a composer pre-sort, a DM flag | P: the expert's claimed list loses it mid-care with no line saying why (operator 6 Dec, "Only his own help requests": every other ticket goes with him, whatever its status). Composer items come from the lexicon pre-sort, so a distress post's item can be among them | H2 | GUARD: tests/tier1/rights-checkin.test.ts "UCA-32" (the held item goes at the purge; nothing is left to close). Not covered, [OPEN-OPERATOR] / ⟦CLINICIAN⟧: whether the expert who held it is told it was removed, and in what words; nothing is built for that until it is answered (L402 gate 8, #15) |
| UCA-25 | Expert | Answer him in the care thread (#44) | P: a reply lands while his claim has lapsed, or another expert answers; or the reply does not count as contact, so the sweep hands him to the backup mid-conversation | H1, H2 | GUARD: tests/tier1/care-thread.test.ts (live claimed_by only; a reply renews the lease as 'still_with_him' progress ⟦CLINICIAN-UNSIGNED⟧) |
| UCA-26 | Server | Open a care thread | P: a thread opens for a ticket he did not raise about himself (someone else in danger, anonymous), or staff open one first | H2 | GUARD: tests/tier1/care-thread.test.ts (only his own consented Tier-1 not_safe; staff never initiate, F-008) |
| UCA-27 | Server | Tell the on-screen expert a request is waiting (L313) | N: a new or returned ticket is not announced while the page looks live; P: telling leaks when crisis tickets arrive to a non-clinical role, or a signed-out session keeps hearing | H2 | GUARD: tests/tier1/expert-live.test.ts, tests/e2e/expert-live-banner.spec.ts, tests/unit/no-db-notify.test.ts |

## 5. Loss scenarios that the guards do not cover (stated, not hidden)
- **No one on call.** Every guard here assumes a roster exists. The roster is demo-configured (constitution appendix #11). Contact itself happens outside the app.
- **Real packet loss and real phones.** The browser tests use route delays and Chromium throttling. Packet loss needs netem (`tools/netem.md`), and nothing has run on a real low-end phone.
- **A model of the code is not the code.**
  - `tests/tier1/crisis-ticket-model.test.ts` drives the real code against the lifecycle table.
  - The Alloy model (`docs/safety/models/`) checks the table's properties within a bounded scope.
  - Neither proves the SQL is right under every interleaving the database allows. The concurrency test covers two simultaneous claims, not every race.
- **Clinical adequacy.** Whether the timeouts (`config/triage.v0.json`), the tiers or the wording are *right* is not something any test here can know.
