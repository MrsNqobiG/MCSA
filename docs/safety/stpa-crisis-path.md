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
   │ numbers, never a promise                                │ raises a ticket: signed in, with his yes to Crisis
   │                                                         │ features or to this one request; nobody signed in, or
   │                                                         │ "I'm not him": at once, without a name (UCA-46)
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
| UCA-19 | Server | Write the audit record | N: an audit outage blocks the crisis write | H2 | GUARD: tests/tier1/audit-failopen.test.ts |
| UCA-20 | Expert | Close the ticket | N: no code path closes or resolves a ticket ('closed' exists in the schema, nothing sets it) | H2 | OPEN: config/crisis-ticket-lifecycle.v0.json knownGap (what "resolved" means is a clinical decision) |
| UCA-25 | Expert | Answer him in the care thread (#44) | P: a reply lands while his claim has lapsed, or another expert answers; or the reply does not count as contact, so the sweep hands him to the backup mid-conversation | H1, H2 | GUARD: tests/tier1/care-thread.test.ts (live claimed_by only; a reply renews the lease as 'still_with_him' progress ⟦CLINICIAN-UNSIGNED⟧) |
| UCA-26 | Server | Open a care thread | P: a thread opens for a ticket he did not raise about himself (someone else in danger, anonymous), or staff open one first | H2 | GUARD: tests/tier1/care-thread.test.ts (only his own consented Tier-1 not_safe; staff never initiate, F-008) |
| UCA-27 | Server | Tell the on-screen expert a request is waiting (L313) | N: a new or returned ticket is not announced while the page looks live; P: telling leaks when crisis tickets arrive to a non-clinical role, or a signed-out session keeps hearing | H2 | GUARD: tests/tier1/expert-live.test.ts, tests/e2e/expert-live-banner.spec.ts, tests/unit/no-db-notify.test.ts |
| UCA-28 | App → staff | Tell the monitor a help request is stuck on a phone (help_queue_stuck beacon) | N: a kept request that will not go is never reported, so nobody looks. Limits: a phone with no signal, or not on the app's own page (the app closed, or /help/write or another MCSA page open), cannot report or try again; the incident opens up to 15 minutes after the report, so that its time does not give away when he pressed, is on the monitor only and calls nobody; anyone can send this line, since it carries no name to check, so false ones can hide a real one: read every alert since the incident opened, not only the first; its time is rounded to a quarter of an hour; it also counts requests that only wait for his own answer (UCA-40); where the phone's own store does not open or answer, the page looks again five times and then reports nothing (UCA-44); whoever can read that table, the app's own counting and monitoring accounts too, can still see in which order lines were written, and by watching it work out about when a report came | H2 | GUARD: tests/tier1/help-queue-stuck.test.ts, tests/e2e/help-queue-stuck.spec.ts, tests/unit/help-stuck.test.ts |
| UCA-29 | App | Show the kept help card | P: a number was corrected and his phone still shows the old one: once more at the next open, longer if it cannot reach us | H1 | GUARD: tests/tier1/sw-stall.test.ts, tests/e2e/help-card-current.spec.ts (asked for afresh at every open; a phone that could not check says so, content-free) |
| UCA-30 | Server | Show the on-call expert who is waiting | N: the list cannot be read and the page looks as if nobody waits, or the page is gone with the men he holds | H2, H3 | GUARD: tests/tier1/expert-queue-fails.test.ts, tests/unit/background-failures.test.ts (the page says which part failed; the monitor pages on the list) |
| UCA-40 | App | Send a kept help request whose yes is missing (L946) | N: it is held until he answers or turns Crisis features on (which sends it as his, however old, with no question), and nobody is told while he does neither, however long; sent at once it would go under his name without his yes, or without a name hours later. He is taken to the numbers and asked there (operator, 28 Nov: "Take him to help"); once a visit, and with no time limit, are for the operator and the clinician | H2 | GUARD: tests/unit/kept-ask.test.ts, tests/unit/kept-request-asked.test.ts, tests/e2e/kept-help-consent-order.spec.ts |
| UCA-41 | App | Take a press as a new request, or as one made before | W: a later press is taken as an answer about an earlier one, so the team reads yesterday's time, or a "No" deletes the wrong one; or, within ten minutes on a phone that keeps nothing, a second danger is taken for the first; or the team has the first press and the second reaches nobody: it is written on that request (`pressed_again`), but nobody is alerted again, for the clinician; or the phone's last word about a second press gets no answer: its line stays "sent", and the professional may not read that he pressed twice; or a press from before the app ran is followed by one that went: nobody is told of the first | H2 | GUARD: tests/tier1/signed-out-help.test.ts, tests/tier1/expert-queue-fails.test.ts, tests/unit/kept-ask.test.ts, tests/unit/help-request-answers.test.ts, tests/e2e/kept-help-consent-order.spec.ts |
| UCA-42 | App | Stop a request without a name when he leaves HELP after his log-out (L946) | S: he has just said yes, MCSA has ended his sign-in, and leaving the page clears the phone and stops the request without a word. He is brought back to the numbers once and told that leaving stops it; the second time it stops. Closed there instead, the next open clears the phone and the request is gone | H2 | GUARD: tests/e2e/log-out-help-closed.spec.ts |
| UCA-43 | App | Tell the professional how old a request is (L948) | P: the age comes from his phone's clock, so one that was put forward between the press and the send makes a request of this minute read as hours old, and another man may be taken first. The line says whose clock it is; nothing can tell that it is wrong. The tier and the place in the queue do not depend on it | H2 | GUARD: tests/tier1/expert-queue-fails.test.ts |
| UCA-44 | App | Send, keep or delete a help request when the phone's own store does not open, fails or never answers | N: the request he presses now waits for a copy that is never written, or one whose tries are over is left to a queue that can't be read, and nobody is told that he pressed. So the press waits at most one second for its copy, every step of the store has a limit, and when the store fails the page sends what it knows of itself. W: "No, delete it" is not carried out, and the request goes later as his: his no is written down on the phone (the request's own random number, nothing else), so this page and the next ones hold it back and try again to delete it. A copy counts as kept only once the phone has finished writing it, and when a later look finds it gone the page sends the request itself. Limits: on a phone that keeps no settings either, and for an old copy without a number, that he said no is lost when the app is closed, and he reads that it may still go; a copy that only the store has, unknown to this page, waits until the store works again; a store that is slow at every step can hold a round of the queue for a minute or more | H1, H2 | GUARD: tests/unit/store-never-answers.test.ts, tests/unit/kept-send.test.ts, tests/unit/kept-ask.test.ts, tests/unit/said-no.test.ts, tests/unit/help-request-turns.test.ts, tests/e2e/kept-help-consent-order.spec.ts |
| UCA-45 | Server | Say who is signed in when the sign-in store cannot be read (L941) | W: the failed look-up is answered as "signed out" or as another man, so his phone forgets him or deletes the request it keeps. Every answer says "not known" instead, and the phone changes nothing. While that store is down, a request he presses now goes at once without his name, at the top tier, and his name follows when it can be checked (operator, 30 Nov: "do both", F336). Limit: one kept on the phone from an earlier visit waits until we can check, and he reads that we could not take it | H2, H3 | GUARD: tests/unit/not-known-is-not-signed-out.test.ts, tests/unit/every-api-not-known.test.ts, tests/tier1/me-doors.test.ts, tests/e2e/session-lookup.spec.ts |
| UCA-46 | App → server | Send a request without a name (operator, 23 Dec: every press with nobody signed in) | P: the team gets a top-tier request from somebody who only looked around, or from a man it cannot reply to, and spends its time there; many at once are UCA-22. N: he presses before the app is running on a phone that knows nobody, so nothing goes and nobody asks him; he has only the numbers. W: somebody has signed in on this phone since the page heard that nobody is, and his request goes without the name it could have had: the phone is looked at again at each such press. N: he presses on a phone that remembers a sign-in while nobody can say who is here: he is asked, and until he answers or the check works within 30 seconds nobody is told; the question stays. N: the app runs, the phone knows nobody, and MCSA has not answered who is here: his press waits for that answer. It is asked for again at once at every press and three more times by itself, then only when signal returns, he comes back to the app or presses again; until then nobody is told, he reads that nothing has been sent and to call a number now, and later than 30 seconds he is asked before anything goes: for the operator, who could let it go without a name instead. W: the answer names a man who may not have pressed: it never goes as his (`src/lib/press-answer.js`); named at the press, the other man sees nothing of it, he can press for himself and that is a request of its own, and a press that was waiting then reaches nobody, unless an earlier request of the man who pressed can carry it: for the clinician. An earlier request goes on by itself, unseen; a log-out gives it one last try, and after that it is gone; and where the phone knew nobody he is asked, without being told who pressed. For the operator and the clinician (sheet, 3.2) | H1, H2 | GUARD: tests/e2e/first-press-signed-out.spec.ts, tests/e2e/press-while-checking.spec.ts, tests/unit/not-safe-press.test.ts, tests/unit/press-answer.test.ts, tests/unit/early-press-note.test.ts |

## 5. Loss scenarios that the guards do not cover (stated, not hidden)
- **No one on call.** Every guard here assumes a roster exists. The roster is demo-configured (constitution appendix #11). Contact itself happens outside the app.
- **Real packet loss and real phones.** The browser tests use route delays and Chromium throttling. Packet loss needs netem (`tools/netem.md`), and nothing has run on a real low-end phone.
- **A model of the code is not the code.**
  - `tests/tier1/crisis-ticket-model.test.ts` drives the real code against the lifecycle table.
  - The Alloy model (`docs/safety/models/`) checks the table's properties within a bounded scope.
  - Neither proves the SQL is right under every interleaving the database allows. The concurrency test covers two simultaneous claims, not every race.
- **Clinical adequacy.** Whether the timeouts (`config/triage.v0.json`), the tiers or the wording are *right* is not something any test here can know.
