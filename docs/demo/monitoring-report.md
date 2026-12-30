# Monitoring — fault-injection report

**All traffic in this report is synthetic. No real user data exists anywhere in this project.**

Measured 2026-12-30 · on a developer machine, not in CI, on top of commit `e2896be` · method: `node tools/fault-inject.mjs` (seeded, synthetic clock, 30-second monitoring tick) against a disposable PostgreSQL database, running the same detector code as the server (`src/lib/server/monitor-core.js`) on the **metadata-only monitor credential**. Reproduce it from the repo; the CI job does. The code and settings it measured: `a2f346172759d9a5` (a test compares this with the files as they are now).

**None of these detectors is machine learning.** They are threshold rules and statistical process control (EWMA / Shewhart-style control charts). No model reads user content, and no model output affects any decision about a person.

## What was detected

10 of 10 injected faults were detected. *(n = 10: a count, not a rate — far too few to state a detection percentage.)*

| Injected fault | Detector expected | Class | Detected | Time to detect | Other detectors that also fired |
|---|---|---|---|---|---|
| empty roster | `roster_empty` | net-health | yes | 30 s | — |
| stalled claim (Tier-1 broadcast, nobody claims) | `tier1_unclaimed` | net-health | yes | 150 s | — |
| fallback fired (what the sweeper does to that stalled ticket) | `fallback_fired` | net-health | yes | 30 s | `tier1_unclaimed` |
| help-card cache-install failure reported by a phone | `help_path_client_failure` | net-health | yes | 30 s | — |
| a help request kept on a phone and not going out | `help_queue_stuck` | net-health | yes | 30 s | — |
| bulk-decryption burst (40 decryptions in minutes, one reused excuse) | `decrypt_volume` | investigative | yes | 30 s | `justification_clustering`, `off_hours_privileged` |
| tampered audit row (privileged bypass of the append-only trigger) | `audit_chain_broken` | net-health | yes | 30 s | — |
| audit store write failure (simulated counter: 1 lost entry) | `audit_write_failures` | net-health | yes | 30 s | `audit_chain_broken` |
| audit queue stalled (simulated: 3 events queued, oldest 600 s, none lost) | `audit_queue_stalled` | net-health | yes | 30 s | `audit_chain_broken` |
| waiting list unreadable for an on-call expert (simulated counter: 1) | `expert_queue_unreadable` | net-health | yes | 30 s | `audit_chain_broken` |

Time-to-detect is bounded below by the 30-second tick. The stalled-claim figure includes the (clinician-unsigned) 120-second Tier-1 timeout itself: the detector can only fire once the timeout has passed. The 30 seconds for a help request kept on a phone are counted from the end of the quarter of an hour in which the phone reported it: for a real report add up to 15 minutes, on top of the time it had already waited.

## False positives over the clean baseline

48 hourly windows of clean synthetic traffic (1–3 Tier-1 tickets an hour, each claimed in 20–59 s; 0–2 justified decryptions an hour in working hours, each with a different reason; a staffed roster; 40–59 ticket-endpoint requests an hour with at most one error). Every alert in this phase is a false positive.

| Detector | Class | Method | Spurious alerts |
|---|---|---|---|
| `tier1_unclaimed` | net-health | threshold rule | 0 of 48 windows |
| `alerts_undelivered` | net-health | threshold rule | 0 of 48 windows |
| `fallback_fired` | net-health | event-count rule | 0 of 48 windows |
| `roster_empty` | net-health | threshold rule | 0 of 48 windows |
| `audit_write_failures` | net-health | threshold rule | 0 of 48 windows |
| `audit_queue_stalled` | net-health | threshold rule | 0 of 48 windows |
| `background_failures` | investigative | threshold rule | 0 of 48 windows |
| `expert_queue_unreadable` | net-health | threshold rule | 0 of 48 windows |
| `load_shedding` | investigative | threshold rule | 0 of 48 windows |
| `app_shed` | net-health | threshold rule | 0 of 48 windows |
| `help_path_client_failure` | net-health | count > 0 in window | 0 of 48 windows |
| `help_card_not_refreshed` | investigative | count >= threshold in window | 0 of 48 windows |
| `help_queue_stuck` | net-health | count > 0 in window | 0 of 48 windows |
| `help_waited_a_day` | net-health | threshold rule | 0 of 48 windows |
| `audit_chain_broken` | net-health | hash-chain verification | 0 of 48 windows |
| `claim_latency_drift` | investigative | EWMA control chart + absolute ceiling | 1 of 48 windows |
| `ticket_api_errors` | investigative | Shewhart-style chart on an error rate + absolute ceiling | 0 of 48 windows |
| `decrypt_volume` | investigative | EWMA control chart with an absolute floor + absolute ceiling | 0 of 48 windows |
| `justification_clustering` | investigative | distinct-reason ratio per window | 0 of 48 windows |
| `off_hours_privileged` | investigative | config-hours rule | 0 of 48 windows |

## The slow boil (AD4): learning is an attack surface, so every adaptive detector has a ceiling learning cannot move

Identical synthetic data fed twice across 36 hourly windows — one actor's decryptions rising 2 → 40 per hour, mean claim latency 30 → 180 s, ticket-API error rate 2% → 50% — first with the config's human-set absolute ceilings (`hardCeilingPerActor` 20 / `hardCeiling` 30 decryptions, `hardCeilingSeconds` 90, `hardCeilingRate` 0.25), then with the ceilings removed.

| Detector | With its ceiling | Without (chart only) |
|---|---|---|
| `decrypt_volume` | window 18 of 36 (20 decryptions/h by one actor) — by the ceiling | **not caught in 36 windows** |
| `claim_latency_drift` | window 15 of 36 (mean claim 90 s) — by the ceiling | **not caught in 36 windows** |
| `ticket_api_errors` | window 18 of 36 (error rate 25%) — by the ceiling | **not caught in 36 windows** |

A chart that has been taught the boil sees nothing unusual; the ceiling is the line a human drew. The ceiling values are the build's initial settings (23 Sep 2026), changeable only by a human editing `config/monitor.v0.json` — never by the monitor.

## How the two classes are tuned — and the trade-off, not hidden

- **Net-health detectors are tuned for recall.** A miss is a man not reached. Their thresholds sit at the lowest meaningful value (one unclaimed ticket past timeout; one fallback; fewer than one active primary; one client failure; any chain break). Their false positives are **counted above and would be handled by alert routing — never by raising a threshold until the noise stops.** Net-health faults missed in this run: **0**.
- **Investigative detectors are tuned for precision**, against the stated budget: at most 1 spurious alert per detector over the clean synthetic baseline run. Each of their alerts spends a person's investigation time; a miss there is a delayed review, not an unreached man. Control charts need 12 windows of history before they will fire at all — during warm-up they are blind, by design.

## What the monitor touched, and what it cannot

It read: ticket status/tier/timestamps, ticket-event kinds and times, roster active flags, de-identified beacon events, and — of the audit log — event type, time, a hash of the actor and a **hash** of the typed justification. It **cannot** read ticket text, moods, posts, who raised or claimed a ticket, or the justification itself: the database denies those columns to its credential (`db/migrations/0011_monitor.sql`; proven by `scripts/audit/store-isolation.mjs`), and `scripts/audit/monitor-boundary.mjs` fails the build if its code even names them. It wrote only to its own `monitor` schema. Tickets left untouched by the monitor in this run: **yes**.

## Limits

- Synthetic traffic is tidy; real traffic is not. These false-positive counts say nothing about production.
- Decryption volume is measured overall and per actor-hash, **not per role** as the addendum asked: the audit row carries an actor, not a role, and adding it means editing `/expert`, which this block may not touch.
- `directory_decay` is evaluated by the extraction tool (Block X), not here. `alerts_undelivered`, `background_failures`, `load_shedding`, `app_shed`, `help_card_not_refreshed`, `help_waited_a_day`, `claim_latency_drift`, `ticket_api_errors`, `justification_clustering`, `off_hours_privileged` have no injected fault of their own in this run. For `alerts_undelivered`, `background_failures`, `load_shedding`, `app_shed`, `help_card_not_refreshed`, `help_waited_a_day` the false-positive count is the only evidence here; the others also appear in the slow boil, or fired beside another fault above. `detector_blind` is not measured here at all.
- The service-worker beacon has not been exercised on a real phone.
