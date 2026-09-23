# Proposal — incremental audit-chain verification (LF3) · CC-DECIDES → APPROVAL

*Status: PROPOSAL, not built. A structural change on a Tier-1 surface (the hash-chained audit log, CLAUDE.md §2 / §7). The existing tamper tests must pass unchanged. Measured cost is in `docs/demo/chain-cost.md` (CI hardware).*

## The problem, measured

`audit.verify_chain()` walks every row from the first. The `audit_chain_broken` net-health detector calls it every 30 s. The cost is linear in the log and the log only grows — so the check itself becomes load, and at some size a tick can no longer finish inside its own interval.

## What is proposed

1. **A checkpoint the monitor owns:** `monitor.chain_checkpoint (last_verified_id bigint, last_verified_hash bytea, verified_at timestamptz)` — one row, in the monitor's own schema (its credential may already write there).
2. **An incremental verifier:** `audit.verify_chain_from(start_id, expected_prev bytea) RETURNS bigint` — the same loop as today's, starting at `start_id` with `expected_prev` seeded from the checkpoint instead of `'\x00'`. Exposed to the monitor through a SECURITY DEFINER wrapper exactly like today's `monitor.audit_chain_broken_at()`, returning only the first broken id or NULL.
3. **The tick:** verify from the checkpoint to the head; on success advance the checkpoint to the head's id and hash. Cost per tick is then proportional to *new rows since the last tick*, not the whole log.
4. **The full walk stays**, as a scheduled deep check (e.g. daily, or whenever the checkpoint is older than N hours), because an incremental walk cannot see a tamper *behind* the checkpoint — that is exactly what the checkpoint's stored hash protects against, and the deep check proves it.
5. **What protects the checkpoint itself:** it is written only by the monitor credential inside its own schema; the audit role cannot touch it, the operational/clinical roles cannot see it (`store-isolation` extended). If an attacker could rewrite both the log and the checkpoint consistently they would need two credentials plus a superuser to bypass the append-only triggers — the same threat the deep walk and the off-box copy (not built) are for.

## Tests that would ship with it (written first)

- Every existing tamper test passes unchanged (`tests/tier1/crisis-spine.test.ts`, the fault-injection tamper scenario).
- Tamper **behind** the checkpoint: the incremental tick says intact; the deep walk says broken; the detector reports broken on the deep walk. (This is the honest limit of incremental verification and the test that keeps it honest.)
- Tamper **after** the checkpoint: the incremental tick catches it on the next tick.
- Checkpoint deleted or corrupted: the tick falls back to a full walk and re-establishes it.
- Cost: `tools/chain-cost.mjs` gains an incremental column; the per-tick cost at 100k rows must be independent of log size.

## What is not proposed

No change to the chain's hash, the triggers, the advisory lock, or what is logged. No pruning, no archiving, no rotation of the log (retention is a lawyer + clinician item, OPEN).

## Decision requested

Operator: approve building it as proposed, or keep the full walk and accept the measured cost until the log is large enough to matter. Either way the numbers in `chain-cost.md` are the basis.
