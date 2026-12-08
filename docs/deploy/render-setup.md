# Render setup — prepared, NOTHING created (8 Dec 2026)

Operator, 8 Dec (relayed by the supervisor): "Prepare the setup first". This file is that preparation. **Creating any
Render resource is the operator's act (CLAUDE.md §12.2).** Frankfurt is outside South Africa: CLAUDE.md §2 ("Host in a
South African region by default") is [LOCKED], so `render.yaml` stays marked PROPOSED until the operator's written
§12.5 decision is in `operator/OPERATOR_DECISIONS_2026-10-19.md`.

## 1. What would be created (priced)

Prices from Render's own pricing page, https://render.com/pricing (read as https://render.com/pricing.md on
8 Dec 2026). USD per month, before tax. Line numbers are in that file as read.

| # | Resource | Setting | Plan | Price | Source line |
|---|---|---|---|---|---|
| 1 | Workspace | Hobby | — | $0 + compute | 15 |
| 2 | Web service `mcsa` | Docker (this repo's `Dockerfile`), Frankfurt, 1 instance, always on | `0.5c-512mb` (0.5 CPU, 512 MB) | $7 | 88 |
| 3 | Disk `mcsa-data` on the web service | 1 GB at `/data` (the durable audit-write queue) | — | $0.25 (1 GB × $0.25/GB) | 83 |
| 4 | Postgres `mcsa-db` | Frankfurt, PostgreSQL 16, private network only (`ipAllowList: []`) | `0.1c-256mb` (Render's Blueprint default; 256 MB, 100 connections) | $6 | 115 |
| 5 | Postgres storage | 1 GB | — | $0.30 (1 GB × $0.30/GB) | 108 |
| | **Total (smallest)** | | | **$13.55 / month** | |

Recommended instead of row 4: `0.5c-1g` (1 GB RAM, 100 connections) at **$19** (line 116), total **$26.55 / month**. With
256 MB RAM, a database serving six stores plus the monitor's chain walk is tight; this is a judgement, not measured.

Included and not extra on Hobby (lines 20-28, 236-247): 5 GB bandwidth/month, custom domains, "Firewall & DDoS
mitigation", Postgres point-in-time recovery with a **3-day** window (Pro: 7 days, $25/month workspace, line 16).
**Not read:** the price of bandwidth over 5 GB; whether PITR needs a paid database plan.

Not possible on Free (docs `free.md` lines 69-75, 145-159): a Free web service spins down and loses its disk; a Free
Postgres database **expires after 30 days**. Disks and the pre-deploy command need a paid service.

Things the operator may want, each a cost decision NOT in the totals above (supervisor, 8 Dec: they come here, not
built ahead): a second instance (impossible with a disk: Render allows one instance with a disk, render-facts), Pro for
a 7-day PITR window, high availability or read replicas, a larger database plan.

Connection budget: the app opens at most 46 connections per instance (render-facts); the database allows 100 on rows 4
and the recommended plan alike.

## 2. The lawyer gate (POPIA s72): synthetic data only

Frankfurt is in Germany. Sending South African men's personal information there is a cross-border transfer under
POPIA s72, which needs a lawyer's sign-off ⟦LAWYER-UNSIGNED: POPIA s72 transfer to Render, Frankfurt⟧. Until that
sign-off is recorded:
- the Render deployment runs **synthetic data only**: the demo seeds (`tools/seed-demo.mjs`), never a real person's
  account, check-in, ticket or number;
- it is not shown to, or opened for, real members;
- `CLINICAL_RULES_MODE=demo` and `AI_MODE=off` stay as `render.yaml` sets them.

**This gate is words, not code.** Nothing in the app today refuses a real sign-up on this deployment: the open sign-up
page would accept anyone who finds the URL. The build PROPOSES a `DATA_MODE=synthetic` setting that closes sign-up (never
`/help`, never the crisis card or the numbers) while it is set; it touches the sign-up copy and the consent path, so it
waits for Crisis and the operator [OPEN-OPERATOR]. Until then, keeping the URL unshared is the only control.

## 3. The database roles (run as the owner, by the pre-deploy command)

There are seven database users: the **owner** (the default user Render creates with the database; its URL reaches the
service through `fromDatabase`, never typed) and **six store logins** (`mcsa_op`, `mcsa_cl`, `mcsa_an`, `mcsa_au`,
`mcsa_ch`, `mcsa_mon`), one per store, each holding exactly one group role.

Each deploy runs, as the owner: `db-preflight` → `migrate` (creates the schemas and the six group roles,
`db/migrations/0001_stores.sql`, `0011_monitor.sql`) → `provision-db` (creates or updates the six logins from the
`PG_URL_*` values and sets their server-side timeouts). All three are idempotent; running them again changes nothing.

Steps for the operator (after the yes):
1. Create the Blueprint from `render.yaml`. Render creates the database and the service.
2. On your own computer: `node tools/deploy-env.mjs --render <internal-db-host> <database>` (no owner credential: Render fills `PG_URL_OWNER` itself)
   (values from the database's page). It prints `KEY=value` lines with fresh secrets and the six store logins; paste
   them into the service's Environment ("Add from .env"). Keep `CLINICAL_FIELD_KEY` in a password manager. Never commit
   any of it.
3. Deploy. `db-preflight` stops the deploy, before any migration, if the owner cannot create roles (no Render page read
   says it can) or if its connection is not encrypted (not promised either). If it stops: **stop and ask**; do not
   work around it.

## 4. Decisions to bring back (the build did not take them)

- **Health check on `/ready` (asked) vs liveness (built).** Render stops routing to an instance whose check fails for
  15 s and restarts it after 60 s (`health-checks.md` lines 128-130). With `/api/health/ready`, one store down would
  take `/help` off the server. The crisis path must fail open (CLAUDE.md §4-5), so `render.yaml` uses
  `/api/health` (liveness) and `/api/health/ready` stays for operators and monitors. Changing that is the operator's call.
- **Frankfurt** itself: the written §12.5 decision.
- **Plans** in §1.

## 5. First-deploy checks (synthetic data only)

1. `/help` loads; in flight mode the numbers still show.
2. `/api/health` is 200; `/api/health/ready` lists each store.
3. **Client address is not spoofable** ⟦NEEDS-SOURCE: Render forwards CF-Connecting-IP, client copy overwritten⟧.
   Use the write-free probe `GET /api/staff/address-probe` (L930c/d): signed in as an MFA-enrolled admin, it answers
   `{known, bucket}`. `bucket` is a keyed hash of the address the limiter would use (the key comes from
   `SESSION_SECRET`, so it is the same across instances and restarts), never the address. It writes nothing and counts
   nothing: no store, no monitor alert, no limiter count. (Do NOT use the beacon `/api/telemetry/net` for this: each
   accepted beacon records a help-card failure and pages on-call.) In the admin's browser console on the deployed site:
   ```js
   const p = (h) => fetch('/api/staff/address-probe', { headers: h }).then((r) => r.json());
   [await p({}), await p({ 'CF-Connecting-IP': '203.0.113.7' }), await p({ 'CF-Connecting-IP': '198.51.100.9' })]
   ```
   - all three `known: true` with the **same** `bucket`: the edge sets the header and replaces the client's copy. Pass.
   - `bucket` **differs** between the forged values: the client's own header passes through, so it is spoofable.
     Run it once more to be sure, then report it.
   - `known: false`: the header never arrives. Every sign-up, beacon and ticket then reads 'unknown' and the monitor's
     `client_address_unknown` detector raises a review on the first one (threshold 1). Report it.
   In both failing cases, every request already shares one limiter bucket (that is what 'unknown' means), so per-IP
   limits act globally, as on Fly today. Unsetting `ADDRESS_HEADER` does NOT fix that: the app would then key on the
   connection's peer, which behind Render's proxy is probably the proxy (not verified), and the detector would go
   quiet while the shared bucket stayed. Leave the setting and report; the operator decides.
   Record the date and result here; until then the ⟦NEEDS-SOURCE⟧ mark stays.
4. Logs show `db-preflight: ok` and no message body, check-in value or token.
