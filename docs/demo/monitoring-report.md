<!-- Copied verbatim from the ci-results branch: run https://github.com/MrsNqobiG/MCSA/actions/runs/35669153174 · commit 7291c7d · CI clock 2026-09-21 23:48 UTC. This machine has no database; the report is produced only in CI. -->
# Monitoring — fault-injection report

**All traffic in this report is synthetic. No real user data exists anywhere in this project.**

Measured 2026-09-21 · commit `7291c7d` · method: `node tools/fault-inject.mjs` (seeded, synthetic clock, 30-second monitoring tick) against a disposable PostgreSQL database, running the same detector code as the server (`src/lib/server/monitor-core.js`) on the **metadata-only monitor credential**. Reproduce it from the repo; the CI job does.

**None of these detectors is machine learning.** They are threshold rules and statistical process control (EWMA / Shewhart-style control charts). No model reads user content, and no model output affects any decision about a person.

## What was detected

6 of 6 injected faults were detected. *(n = 6: a count, not a rate — far too few to state a detection percentage.)*

| Injected fault | Detector expected | Class | Detected | Time to detect | Other detectors that also fired |
|---|---|---|---|---|---|
| empty roster | `roster_empty` | net-health | yes | 30 s | — |
| stalled claim (Tier-1 broadcast, nobody claims) | `tier1_unclaimed` | net-health | yes | 150 s | — |
| fallback fired (what the sweeper does to that stalled ticket) | `fallback_fired` | net-health | yes | 30 s | `tier1_unclaimed` |
| help-card cache-install failure reported by a phone | `help_path_client_failure` | net-health | yes | 30 s | — |
| bulk-decryption burst (40 decryptions in minutes, one reused excuse) | `decrypt_volume` | investigative | yes | 30 s | `justification_clustering`, `off_hours_privileged` |
| tampered audit row (privileged bypass of the append-only trigger) | `audit_chain_broken` | net-health | yes | 30 s | — |

Time-to-detect is bounded below by the 30-second tick. The stalled-claim figure includes the (clinician-unsigned) 120-second Tier-1 timeout itself: the detector can only fire once the timeout has passed.

## False positives over the clean baseline

48 hourly windows of clean synthetic traffic (1–3 Tier-1 tickets an hour, each claimed in 20–59 s; 0–2 justified decryptions an hour in working hours, each with a different reason; a staffed roster; 40–59 ticket-endpoint requests an hour with at most one error). Every alert in this phase is a false positive.

| Detector | Class | Method | Spurious alerts |
|---|---|---|---|
| `tier1_unclaimed` | net-health | threshold rule | 0 of 48 windows |
| `fallback_fired` | net-health | event-count rule | 0 of 48 windows |
| `roster_empty` | net-health | threshold rule | 0 of 48 windows |
| `help_path_client_failure` | net-health | count > 0 in window | 0 of 48 windows |
| `audit_chain_broken` | net-health | hash-chain verification | 0 of 48 windows |
| `claim_latency_drift` | investigative | EWMA control chart | 1 of 48 windows |
| `ticket_api_errors` | investigative | Shewhart-style chart on an error rate | 0 of 48 windows |
| `decrypt_volume` | investigative | EWMA control chart with an absolute floor | 0 of 48 windows |
| `justification_clustering` | investigative | distinct-reason ratio per window | 0 of 48 windows |
| `off_hours_privileged` | investigative | config-hours rule | 0 of 48 windows |

## How the two classes are tuned — and the trade-off, not hidden

- **Net-health detectors are tuned for recall.** A miss is a man not reached. Their thresholds sit at the lowest meaningful value (one unclaimed ticket past timeout; one fallback; fewer than one active primary; one client failure; any chain break). Their false positives are **counted above and would be handled by alert routing — never by raising a threshold until the noise stops.** Net-health faults missed in this run: **0**.
- **Investigative detectors are tuned for precision**, against the stated budget: at most 1 spurious alert per detector over the clean synthetic baseline run. Each of their alerts spends a person's investigation time; a miss there is a delayed review, not an unreached man. Control charts need 12 windows of history before they will fire at all — during warm-up they are blind, by design.

## What the monitor touched, and what it cannot

It read: ticket status/tier/timestamps, ticket-event kinds and times, roster active flags, de-identified beacon events, and — of the audit log — event type, time, a hash of the actor and a **hash** of the typed justification. It **cannot** read ticket text, moods, posts, who raised or claimed a ticket, or the justification itself: the database denies those columns to its credential (`db/migrations/0011_monitor.sql`; proven by `scripts/audit/store-isolation.mjs`), and `scripts/audit/monitor-boundary.mjs` fails the build if its code even names them. It wrote only to its own `monitor` schema. Tickets left untouched by the monitor in this run: **yes**.

## Limits

- Synthetic traffic is tidy; real traffic is not. These false-positive counts say nothing about production.
- Decryption volume is measured overall and per actor-hash, **not per role** as the addendum asked: the audit row carries an actor, not a role, and adding it means editing `/expert`, which this block may not touch.
- `directory_decay` is evaluated by the extraction tool (Block X), not here. `ticket_api_errors`, `claim_latency_drift`, `justification_clustering` and `off_hours_privileged` have no injected scenario in this run — their only evidence here is their false-positive count.
- The service-worker beacon has not been exercised on a real phone.
