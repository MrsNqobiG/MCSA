# Load — measured on CI hardware, not production (LD3)

**One line that governs everything below: this is a shared GitHub Actions runner (2 vCPU) running the server AND the load generator AND PostgreSQL; production capacity is unknown until hosting exists (§12.2).** Numbers are lower bounds on what this build can do, never a claim. Measured by `node tools/load.mjs` (zero-dependency, Node `worker_threads` + `fetch`, closed-loop virtual users) on 2027-01-01 against the production build on a disposable database. Every request and user is synthetic. Nothing was tuned.

| Scenario | Virtual users | Seconds | Requests | req/s | p50 ms | p95 ms | max ms | Errors (5xx / timeout / unexpected) | Monitor alerts during it |
|---|---|---|---|---|---|---|---|---|---|
| sign-up rush (argon2, 8 concurrent) | 8 | 13 | 40 | 3 | 2099 | 2742 | 2842 | 0 | — |
| browse (feed + room reads, signed in) | 20 | 30 | 22850 | 748.3 | 27 | 40 | 387 | 0 | `audit_chain_broken` ×1, `background_failures` ×1, `fallback_fired` ×1, `tier1_unclaimed` ×1 |
| Tier-1 burst (help → not_safe tickets) | 20 | 30 | 15004 | 492.2 | 25 | 100 | 2916 | 0 | `audit_chain_broken` ×2, `background_failures` ×2, `fallback_fired` ×2, `tier1_unclaimed` ×2 |
| audit-heavy burst (posts + reactions, every write audited under one advisory lock) | 20 | 30 | 12779 | 417.6 | 35 | 130 | 425 | 0 | `audit_chain_broken` ×1, `fallback_fired` ×1, `tier1_unclaimed` ×1 |
| crisis day (help page + tickets, 4× the burst) | 40 | 30 | 34434 | 1104.1 | 7 | 137 | 795 | 0 | `audit_chain_broken` ×1, `background_failures` ×1, `fallback_fired` ×1, `tier1_unclaimed` ×1 |
| strain (AD2: 60 users on the app page + art + feed; help and tickets mixed in) | 60 | 30 | 7451 | 231.7 | 140 | 780 | 1551 | 0 | `audit_chain_broken` ×1, `background_failures` ×1, `fallback_fired` ×1, `tier1_unclaimed` ×1 |

- `audit_write_failed` / queue alerts across the whole run (LF1/AD1): **2**.
- **Where it first degraded:** sign-up rush (argon2, 8 concurrent) (errors 0, p95 2742 ms).
- The sign-up rush is the known ceiling by design: argon2id hashing is deliberately expensive.
- The audit-heavy burst is bounded by the chain's advisory lock (`0002_audit_chain.sql`): every audited write in the process queues behind it — the first ceiling the addendum expected, and the reason AD1 buffers instead of dropping.
- Requests refused with 429 by the per-account write limit (30 posts per 10 minutes — by design, not an error): none.
- Not measured: anything with a real network, a real phone, a real database host, or more than one server process.

## Load shedding (AD2) — what the strain scenario measured

- The order is fixed in config/load-shed.v0.json (decorative above 150 ms, feed_reactions above 400 ms, everything_else above 1000 ms); the help card, the ticket API, the service worker and health are never shed — hard-coded, proven at any lag by tests/unit/load-shed.test.ts. The trigger is the measured event-loop delay.
- Event-loop lag: max **33 ms** over the whole run (this scenario and the ones before it).
- Requests shed during the strain scenario, by tier: decorative **0**, feed/reactions **0**, everything else **0** (of 7451 requests).
- The man's path during the strain: **2938 of 2938** help-card and Tier-1 ticket requests answered 200.
- **Shedding did NOT fire at this size on CI hardware** — the thresholds were never crossed. The order and the exemptions are proven by the unit test, not by load; AD2 is therefore NOT described as proven under load, and the thresholds remain unvalidated values set by the build.
