# SESSION_STATE — updated 16 Sep 2026 (session 2: Gate 0 passed → M0 + M1 built, verification blocked by the machine)

## What works (with evidence)

- **Gate 0 PASSED** (operator): stack approved; storage approved incl. keep-card-after-logout; recovery revised (5 one-time codes + optional off-by-default email); AGE_POLICY=18_PLUS.
- **M0 scaffold**: SvelteKit+TS app, deps pinned (0 vulnerabilities); 5 migrations (schemas, NOLOGIN group roles, grants, hash-chained append-only audit log with verify_chain()); tools: migrate/provision-db/seed-demo/gen-tokens/gen-crisis-card; env gate refuses to start without AGE_POLICY (verified: it fired during the first build).
- **Audits**: secret-scan / token-diff / no-raw-html / log-scan / bundle-budget all PASS locally (client JS 34.9 KB gz). `store-isolation` SKIPs — no local DB.
- **M1 crisis spine code complete**: crisis card 4,911 B zero-JS at `/help` (generated from extraction, never typed); help button on every screen incl. error pages; `/crisis` A7 verbatim; SW cache-first card; triage/broadcast/claim/fallback with field-level AES-256-GCM; `/expert` claim view with logged justification checkpoint; fail-open ticket API. Tier-1 + e2e tests written.
- **CI** (`.github/workflows/ci.yml`): full pipeline incl. Postgres 16 service — migrate → provision → audits → vitest (Tier-1) → playwright (crisis-path). This is the fastest green path.

## What failed / is blocked (machine, not code)

- Host RAM exhausted: 0.3 GB free, commit 29.8/30.6 GB. `vite build`, `vitest`, `playwright install` all die on memory allocation (three retries + slimmed config attempted). Culprits: many Opera/app processes; nothing safe for the agent to kill.
- No PostgreSQL or Docker installed → store-isolation audit and all Tier-1 DB tests cannot run locally.
- Consequence: **M0 DoD (store-isolation green) and M1 DoD (Tier-1 + crisis-path green) are NOT met yet.** Code is written and committed; verification is the gap. Do not claim these milestones.

## What unblocks it (operator)

1. Free RAM (close Opera windows/WhatsApp or reboot), then: `npm run build && node scripts/audit/run-all.mjs && npx playwright install chromium && npx playwright test`.
2. PostgreSQL: install PG16 or Docker Desktop, OR push to GitHub and let CI run everything against its Postgres service, OR approve download of the official portable PG16 binaries (~350 MB zip, enterprisedb.com) for a no-install local instance.
3. Still outstanding from before: the 3 missing docs; §12.4 human re-dial of the 6 crisis numbers.

## Next build work (after verification or in parallel)

- M2: sign-up + recovery-codes UI, consent screens A2/A2b from extracted copy, consent records + withdrawal propagation, S1/S2 privacy centre, s23/s24 endpoints, real rate limiter, `consent-gate` + `popia-endpoints` audits.
- Manifest icons (installability), axe smoke per screen, screen-parity audit.

## Ledger position

`BUILD_LEDGER.md` through **L8**. L7/L8 carry explicit NOT-VERIFIED flags.
