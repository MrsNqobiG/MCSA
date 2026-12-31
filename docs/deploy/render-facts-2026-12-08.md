# Render facts used by `render.yaml` — read 8 Dec 2026

*Copied 26 Dec 2026 from an earlier branch (its L928 to L933). The facts and their sources stand as read on 8 Dec and were not read again. Parts that do not hold on this branch: `docs/deploy/render-setup.md`, `src/lib/server/client-address.ts` and `tests/tier1/graceful-shutdown.test.ts` are not here; `render.yaml` here does NOT set `ADDRESS_HEADER`, uses the free plan and has no disk; line numbers and the connection count are that branch's.*

Every platform fact the deploy files rely on, with the render.com page it came from (fetched 8 Dec 2026). Nothing here
is from memory. If Render changes a page, this file and `render.yaml` are re-checked together.

| Fact | Used for | Source |
| --- | --- | --- |
| Blueprint fields `runtime: docker`, `region: frankfurt`, `plan`, `dockerfilePath`, `healthCheckPath`, `preDeployCommand`, `numInstances`, `disk {name, mountPath, sizeGB}`, envVars `value` / `sync: false` / `fromDatabase {name, property: connectionString}` | `render.yaml` shape | https://render.com/docs/blueprint-spec |
| `preDeployCommand` is "available for paid web services"; it runs after the build and before the start command, and is "recommended for running database migrations" | migrate + provision once per deploy | https://render.com/docs/blueprint-spec (`preDeployCommand`) |
| Pre-deploy and build commands "run on separate compute": they cannot reach the disk | the migration does not need the disk | https://render.com/docs/disks |
| A persistent disk: one instance only; no zero-downtime deploys (the old instance stops before the new one starts; "a few seconds … your service is unavailable"); the shutdown delay cannot be changed; paid services only | the AD1 audit-queue disk and its costs | https://render.com/docs/disks, https://render.com/docs/free |
| SIGTERM, then SIGKILL after the shutdown delay, "default 30 seconds"; "You can't customize the shutdown delay for a service with a persistent disk"; otherwise `maxShutdownDelaySeconds` 1–300 | the stop budget (`tests/tier1/graceful-shutdown.test.ts`) | https://render.com/docs/deploys (Setting a shutdown delay), https://render.com/docs/blueprint-spec (`maxShutdownDelaySeconds`) |
| The service must bind `0.0.0.0`; binding the port in `PORT` is recommended (default expected 10000) | `PORT=8080` in `render.yaml` | https://render.com/docs/web-services (Port binding) |
| The load balancer terminates TLS and "automatically redirects all HTTP requests to HTTPS" | ASVS 4.1.2 / 12.2.1 evidence | https://render.com/docs/tls, https://render.com/docs/web-services |
| Web-service plan ids: `free`, `0.5c-512mb`, `1c-2g`, `2c-4g`, … | `plan` [OPEN-OPERATOR] | https://render.com/docs/blueprint-spec (`plan`) |
| Postgres: `region`, `postgresMajorVersion` (a string; fixed at creation; default 18), `ipAllowList: []` = private network only | `databases:` entry | https://render.com/docs/blueprint-spec (databases) |
| Postgres connection limit: 100 below 8 GB RAM | the connection budget below | https://render.com/docs/postgresql-creating-connecting (Connection limits) |
| Users made with `CREATE USER` are "not managed by Render" (no superuser is offered) | `tools/provision-db.mjs` creates the six store users | https://render.com/docs/postgresql-credentials |
| The internal URL works only from the same account and region | `PG_URL_OWNER` via `fromDatabase` | https://render.com/docs/postgresql-creating-connecting |

| Free plans (L933): web sleeps after 15 min idle and wakes in about a minute; no disk, no shell, no pre-deploy; 750 instance hours/month; one free Postgres per workspace, 1 GB, expires after 30 days, no backups | `render.yaml` on `plan: free`; what breaks: `docs/deploy/render-setup.md` §1a | https://render.com/docs/free, https://render.com/docs/deploys (line 322) |

## Not found (left unset, not guessed)
- **The client-address header.** No Render page read names the header that carries the client's IP (only a Python
  `FORWARDED_ALLOW_IPS` setting appears). Render's DDoS page says traffic passes through Cloudflare
  (https://render.com/docs/ddos-protection, line 5, read 8 Dec 2026); Cloudflare's own header for the client address is
  `CF-Connecting-IP`. L930 therefore SETS `ADDRESS_HEADER=CF-Connecting-IP` in `render.yaml`, marked
  ⟦NEEDS-SOURCE: Render forwards CF-Connecting-IP, client copy overwritten⟧. Two things stay unproven until the first
  deploy (`docs/deploy/render-setup.md` §5 step 3): that the header arrives at all, and that a value the client sends is
  replaced, not passed through. If it is absent, every read gives `'unknown'` (`src/lib/server/client-address.ts`) and is
  counted (`client_address_unknown`, its own monitor detector, L930c); per-IP limits then act as one shared bucket.
- **Whether the Render owner user may `CREATE ROLE`.** The docs say such users are unmanaged, not that creating them is
  allowed. `provision-db.mjs` needs it; unverified until the first pre-deploy runs ⟦NEEDS-SOURCE: Render owner CREATEROLE⟧.
- **TLS on the internal connection.** `tools/deploy-env.mjs` writes `sslmode=require`; whether Render's internal URL
  accepts it is not stated on the pages read. Check at the first deploy.

## Connection budget (one instance)
Per process: six store pools of up to 5 (`src/lib/server/db.ts:43`) = 30, six readiness probe pools of 1
(`db.ts:83`) = 6, five rate-limit lanes of 2 (`src/lib/server/ratelimit.ts:58`, `:98`) = 10: **46**, plus 3 short-lived connections
during a pre-deploy (`tools/migrate.mjs`). A disk means one instance and no overlap during a deploy, so the peak stays well
under the 100 a plan below 8 GB allows. Not load-tested.

## Decisions left to the operator
- Both `plan` values (cost). The smallest web plan is the one named; the database plan is Render's default.
- Keep the disk (AD1 queue survives restarts; one instance; seconds of downtime per deploy; fixed 30 s stop) or drop it.
- Creating the Blueprint at all (CLAUDE.md §12.2), and real data only after a lawyer's sign-off on the transfer to
  Frankfurt (POPIA s72).
