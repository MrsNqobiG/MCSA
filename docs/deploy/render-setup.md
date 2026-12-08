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

The free tier, which the operator chose on 8 Dec, is in §1a.

Things the operator may want, each a cost decision NOT in the totals above (supervisor, 8 Dec: they come here, not
built ahead): a second instance (impossible with a disk: Render allows one instance with a disk, render-facts), Pro for
a 7-day PITR window, high availability or read replicas, a larger database plan.

Connection budget: the app opens at most 46 connections per instance (render-facts); the database allows 100 on rows 4
and the recommended plan alike.

## 1a. The free tier (operator, 8 Dec: "the free one") — what it allows, what breaks

`render.yaml` is now written for the **free** plans (L933). Sources, all read 8 Dec 2026: https://render.com/docs/free
(as free.md), https://render.com/pricing (pricing.md lines 87, 114), https://render.com/docs/deploys (deploys.md line
322), https://render.com/docs/blueprint-spec, https://render.com/docs/regions (line 10: Frankfurt is a region; no page
read limits free plans by region). **Cost: $0 per month**, with the limits below.

| Limit (source) | What it means for MCSA (synthetic demo) |
|---|---|
| Web service sleeps after **15 min** with no inbound traffic; waking "takes about one minute", Render shows a loading page meanwhile (free.md 61-63) | **/help on a phone that has opened the app before:** the service worker serves the cached crisis card first, so the numbers show at once, asleep or not. **A first-ever visit while asleep:** a one-minute loading page and no numbers. That breaks "help needs no server" for a first visit; the fix below is free. While asleep, the monitor, the Tier-1 sweep and the alert outbox do not run; a new ticket wakes the service, and its 120 s timeout and 600 s claim lease (config/triage.v0.json) both end inside the 15-minute window, so the sweep still runs for that ticket. |
| **No pre-deploy command** on free web services (deploys.md 322) | The preflight, migrations and store logins run at every start instead (`dockerCommand`). All three are idempotent; migrate holds a lock. |
| **No persistent disk** (free.md 73, 135) | The AD1 audit-write queue is kept in `/tmp`: audit events buffered while the audit store was unreachable are **lost** on sleep or restart. |
| **No shell** (free.md 138) | `node tools/seed-demo.mjs` cannot be run from the dashboard. Run it once from your own computer against the database's **external** URL, adding your own IP to `ipAllowList` for that step and removing it afterwards. |
| Render "might restart a Free web service at any time" (free.md 132) | Same as a sleep: the queue in `/tmp` is lost; in-flight requests fail and the phone falls back to the cached card. |
| **750 free instance hours** per workspace per month (free.md 81-85) | One service, always awake, is at most 744 h: it fits, as long as nothing else free runs in the workspace. |
| Web: **0.1 CPU**, 512 MB (pricing.md 87) | Sign-up and sign-in hash with argon2id; on 0.1 CPU that is slow (not measured). Load shedding may trigger on event-loop lag; /help and the ticket API are never shed. |
| Postgres free: **one per workspace**, 256 MB, **1 GB**, 100 connections (free.md 151-155; pricing.md 114) | 46 app connections + 3 at start fit. Seven logins and our migrations need only `CREATE ROLE` (same open question as paid: db-preflight answers it at the first start). |
| Postgres free **expires 30 days after creation**; deleted after a further 14 days; **no backups** (free.md 159-169) | Every month the demo database must be re-created (and re-seeded), or upgraded. Synthetic data only, so nothing real is lost. |
| Free web services cannot send on ports 25/465/587 (free.md 142) | No SMTP. The alert outbox does not use these ports today. |

**Does it run us?** Yes, for a synthetic demo, with the losses above. It is not fit for real men (Render's own words:
"Do not use them for production applications", free.md 11) — which matches the s72 gate anyway.

**The free fix for a first visit while asleep** (PROPOSED, not built): publish the plain crisis card (the same file the
service worker caches, under 50 KB, no JavaScript) as a Render **static site**. Static sites are free (free.md 190-192)
and the sleep rule is written for web services only. The app's /help would stay as it is; the static card would be a
second, always-awake address for the numbers. Not verified that static sites never sleep.

**The cheapest paid option that removes the sleep, the start-time migration and the lost queue:** web `0.5c-512mb` $7
(pricing.md 88) + a 1 GB disk $0.25 + the free database = **$7.25 / month**, still with the 30-day database expiry; with
a paid database (row 4 below) it is the $13.55 in §1.

## 2. The lawyer gate (POPIA s72): synthetic data only

Frankfurt is in Germany. Sending South African men's personal information there is a cross-border transfer under
POPIA s72, which needs a lawyer's sign-off ⟦LAWYER-UNSIGNED: POPIA s72 transfer to Render, Frankfurt⟧. Until that
sign-off is recorded:
- the Render deployment runs **synthetic data only**: the demo seeds (`tools/seed-demo.mjs`), never a real person's
  account, check-in, ticket or number;
- it is not shown to, or opened for, real members;
- `CLINICAL_RULES_MODE=demo` and `AI_MODE=off` stay as `render.yaml` sets them.

**The gate in code:** `render.yaml` sets `DATA_MODE=synthetic` (operator, 8 Dec: "Add it"), which closes sign-up while
it is set and never touches `/help`, the crisis card or the numbers. Until that code is merged (Integration and CI,
reviewed by Crisis), keeping the URL unshared is the only control.

## 3. The database roles (run as the owner: at every start on the free plan, by the pre-deploy command on a paid one)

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

## 4. Decisions (operator, 8 Dec, relayed by the supervisor)

- **Health check: "Basic 'alive' check".** `render.yaml` uses `/api/health` (liveness). Render stops routing to an
  instance whose check fails for 15 s and restarts it after 60 s (`health-checks.md` lines 128-130); on
  `/api/health/ready`, one store down would take `/help` off the server. `/api/health/ready` stays for monitors.
- **Frankfurt: "Confirm Frankfurt".** Still to be WRITTEN into `operator/OPERATOR_DECISIONS_2026-10-19.md` (CLAUDE.md
  §2 is [LOCKED]); until then `render.yaml` stays PROPOSED.
- **Plan: "the free one".** §1a. Creating anything still waits for the operator's yes to this list.
- **DATA_MODE=synthetic: "Add it".** Built separately (sign-up closed, /help never closed); Crisis reviews the sign-up path.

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
   - all three `known: true`, **buckets differ** between the forged values: the client's own header passes through.
     Each forged value is its own bucket, so anyone can **evade** the per-IP sign-up and beacon limits and split a
     burst into many unmarked tickets (STPA UCA-22b) by rotating the header. Run it once more to be sure. Unsetting
     `ADDRESS_HEADER` stops the forgery, but the app then keys on the connection's peer, probably Render's proxy (not
     verified), so everyone shares one bucket and the limits act globally, as on Fly today. Report both consequences;
     the operator chooses.
   - the no-header call `known: true` but the forged calls `known: false`: the edge **adds** the client's value to the
     header instead of replacing it (a list is not an address). A client can push himself into the shared 'unknown'
     bucket. Report it.
   - `known: false` on all three: the header never arrives. Every sign-up, beacon and ticket reads 'unknown', so
     everyone shares one bucket and the limits act globally. Unsetting `ADDRESS_HEADER` would not help (the proxy peer
     is one address too). Report it.
   The monitor's `client_address_unknown` detector raises a **review** on the first unknown read, then one an hour
   while it continues. A review is only a row in `monitor.alerts` and a warn line in the log: no screen shows it, it
   pages nobody. Read the log after the probe.
   Record the date and result here; until then the ⟦NEEDS-SOURCE⟧ mark stays.
4. Logs show `db-preflight: ok` and no message body, check-in value or token.
