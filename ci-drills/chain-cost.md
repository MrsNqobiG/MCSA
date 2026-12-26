# Audit-chain verifier cost (LF3) — measured on CI hardware

**CI hardware (a shared GitHub Actions runner, PostgreSQL 16 in a container), not production. Production capacity is unknown until hosting exists (§12.2).** Measured by `node tools/chain-cost.mjs` on a disposable database, 2026-12-25; synthetic rows inserted through the audit role so the chain trigger and its advisory lock ran as in production; `verify_chain()` timed through the monitor's wrapper, median of 3.

| Rows in `audit.log` | `verify_chain()` (ms) | per row (µs) | insert rate under the chain lock (rows/s) |
|---|---|---|---|
| 10 000 | 21 | 2.1 | 47619 |
| 100 000 | 175 | 1.8 | 52234 |

1M rows not measured in this run (set CHAIN_COST_ROWS=1000000; it is slow on CI).

## What it means

The walk is linear in the log: every 30-second tick the `audit_chain_broken` detector re-verifies every row from the first. At 100 000 rows that is 175 ms per tick on this hardware; it grows with every audit event the app ever writes and never shrinks. Extrapolation is not measurement — see the proposal in `docs/proposals/chain-incremental-verify.md` (CC-DECIDES → APPROVAL, a Tier-1 surface; not built).
