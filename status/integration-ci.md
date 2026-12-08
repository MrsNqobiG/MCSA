# Integration and CI: status (8 Dec 2026)
- **On origin build/evidence:** 937dc0d. Pushed: L922–L929 and gate fixes L924b–f, L925b–c, L927b–c, L928b–e (gates 5 rounds; last FIX MINORS, all fixed). CI result on 937dc0d not yet read.
- **Backend (infra/deploy/CI part):** migration runner bounded (advisory lock, lock/statement budget, watchdog, refuses timeout resets); per-role server timeouts; /api/health/ready probes; graceful SIGTERM (drain → ticks 8 s → pools 2 s → forced exit 1); outbox no starvation, batched, stops at shutdown; Dependabot config (L929, digest-pinned base image).
- **Found and fixed:** Fly's default kill_timeout is 5 s (sourced from superfly/docs), so the 20 s stop budget was being cut; fly.toml now sets 30 and a test checks it.
- **Render Frankfurt = PROPOSAL only** (render.yaml marked NOT IN FORCE): CLAUDE.md §2 "SA region by default" is LOCKED; needs the operator's WRITTEN §12.5 decision in OPERATOR_DECISIONS. fly.toml (jnb) stays the deploy file of record. Nothing created anywhere (§12.2).
- **Render unknowns:** client-IP header (ADDRESS_HEADER unset), owner CREATEROLE, internal-URL TLS; plans = cost decision; a disk means downtime per deploy + one instance.
- **For other workstreams:** Crisis — the outbox sends inside its DB transaction; background work starts on the first request, not at boot (STPA §5).
- **For the operator:** write down Frankfurt (or not); enable Dependabot in repo settings; OSV dev-dep upgrades (§12.3) still open.
- **Merges:** none — no branch reports gated.
