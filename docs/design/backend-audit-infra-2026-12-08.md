# Backend audit — infra, deploy and CI gaps (Integration and CI, 8 Dec 2026)
For Crisis to merge into docs/design/backend-audit-2026-12-08.md (one ranked list). Repo: build/evidence @ f7cfe1b. Read-only survey; two claims spot-checked (health always ok:true; no SIGTERM handler). Severity is for a crisis-referral app.

## Fixed today
- **gameday "help WITHOUT numbers" + pg 'error' crash** — L922 (e0a75ed): a checked-out pg client had no 'error' listener. Now every client gets one, counted once. Tier-1 test; gameday 9/9 locally.
- **OSV advisories (10, dev-only)** — L923 (f7cfe1b). npm audit at 0.

## Gaps, ranked
1. **BLOCKER: no RPO/RTO, host backup/PITR facts unknown.** docs/runbooks/backup-restore.md:45-49 is ⟦NEEDS-SOURCE⟧; no WAL/PITR or scheduled dump; tools/restore-drill.mjs runs by hand only.
2. **MAJOR: health is not readiness.** src/routes/api/health/+server.ts:22 always `ok:true`; `storeConfigured()` checks only that an env var is set (db.ts). A dead store still reports healthy. Need /live and /ready (per-store `SELECT 1` with a budget), /help never behind either.
3. **MAJOR: no graceful shutdown.** No SIGTERM handler in src/ (hooks.server.ts:26 only unref()s timers); pools never `end()`; sweeps and outbox cut mid-transaction; audit queue not flushed; SHUTDOWN_TIMEOUT unset (adapter-node 6).
4. **MAJOR: no server-side statement_timeout / idle_in_transaction_session_timeout** on any role (only a SET LOCAL in chain-check.ts). Client `query_timeout: 8000` doesn't stop the server query.
5. **MAJOR: migrations not multi-instance-safe.** tools/migrate.mjs: no advisory lock, no lock_timeout, no checksum of applied files, no down/rollback (rollback only as SQL comments), no expand-contract rule, no replay test.
6. **MAJOR: deploy target undecided.** Only fly.toml (jnb). No render.yaml. Render Frankfurt is outside South Africa: CLAUDE.md §2 says "Host in a South African region by default" → operator decision + POPIA s72 note before any config. No Render resource without the operator (§12.2).
7. **MAJOR: single instance, no failover** (fly.toml: one shared-cpu-1x/512mb machine). Tier-1 outbox and sweep are in-process setInterval; advisory locks make a second instance safe, so it is a deploy decision, not code.
8. **MAJOR: no circuit breaker** on outbound push/SMS; retry/backoff only in queued-by.ts, checkin.ts, triage.ts.
9. **MAJOR: no Dependabot/Renovate.** Base image `node:22-bookworm-slim` by tag (Dockerfile:3,12), not digest.
10. **MAJOR: CLINICAL_FIELD_KEY has no rotation** (backup-restore.md:39). Crisis/security may own this one.
11. MINOR: connection budget unstated (6 pools × 5 = 30 per instance, + rolling deploy + release_command); no pgbouncer; no retry on transient errors.
12. MINOR: Dockerfile has no HEALTHCHECK (Render doesn't read fly.toml checks).
13. MINOR: load-shed thresholds not measured on production hardware (config/load-shed.v0.json).
14. MINOR: CI `postgres:16` by tag; no container image scan (Trivy/Grype would be a new tool: §12.3); provenance unsigned (SLSA L1).

## Already good
Multi-stage non-root Docker image; per-store roles and pools; event-loop-lag load shedding with never-shed help paths; run-once advisory locks; restore drill checks counts, md5, the audit hash chain and store walls; every action SHA-pinned; read-only token by default; npm audit + OSV (pinned) + CycloneDX SBOM + Semgrep (hashes) + Scorecard in CI.

## What I can build next (no new deps, no cloud resources)
2, 3, 4, 5 (lock, lock_timeout, checksum, replay test), 9 (Dependabot config needs operator OK — it opens PRs), 11 (budget doc), 12. Waiting on the operator: 1 (host facts), 6 (Render vs Fly + residency), 7.
