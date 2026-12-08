# Deploying MCSA on Render, Frankfurt — PROPOSED runbook, not in force

> L930: the priced list, the database roles, the lawyer gate and the first-deploy checks are in `docs/deploy/render-setup.md`; where the two differ, that file is newer.

> **[OPEN-OPERATOR] STOP §12.5.** Hosting outside South Africa departs from CLAUDE.md §2 ("Host in a South African region by default", [LOCKED]). The supervisor relayed the operator's choice on 6 Dec 2026, but no written decision is recorded in `operator/OPERATOR_DECISIONS_2026-10-19.md`. Until it is, `docs/DEPLOY.md` (Fly.io, Johannesburg) is the runbook of record and this one is prepared only.

*CLAUDE.md §12.2: deployment and paid resources are the operator's decision. Relayed by the supervisor, 6 Dec 2026: Render, Frankfurt, to replace the Fly.io/`jnb` plan (23 Sep), once written down. The build prepared everything below; the operator does every account-side step. Nobody but the operator ever sees a secret. Platform facts and their sources: `docs/deploy/render-facts-2026-12-08.md`.*

**Before anything:** Frankfurt is outside South Africa. **Synthetic data only** until a lawyer has signed off the cross-border transfer ⟦LAWYER-UNSIGNED: POPIA s72 transfer of personal information to Frankfurt (Render)⟧. Both plans in `render.yaml` are a cost choice for you ([OPEN-OPERATOR]): the disk and the pre-deploy command need a paid web service.

**What you need:** a Render account with a payment method; this repo on GitHub at the frozen commit; Node 22 locally (for step 2).

## 1. Create from the Blueprint
In the Render dashboard: **New → Blueprint**, pick this repository and branch. Render reads `render.yaml` and shows what it will create: the web service `mcsa` (Docker, Frankfurt, one instance, a 1 GB disk at `/data` for the durable audit queue) and the Postgres `mcsa-db` (Frankfurt, PostgreSQL 16, private network only). It then asks for every value marked `sync: false`. **Do not fill them yet if you have not done step 2** — the values come from there.

## 2. Generate the environment (locally, once)
From the database's **Info** page, take the internal host, database name, user and password (the owner credential). Then:

```bash
node tools/deploy-env.mjs --render <internal-host> <database>
```

It prints one `KEY=value` per line: fresh secrets and six per-store passwords (with `--render` it needs no owner credential: Render fills `PG_URL_OWNER` itself). Type each into the matching field (`SESSION_SECRET`, `CLINICAL_FIELD_KEY`, `PG_URL_OPERATIONAL` … `PG_URL_MONITOR`). `PG_URL_OWNER` is filled by Render from the database itself. Keep `CLINICAL_FIELD_KEY`, and every key in `FIELD_KEYS` if you set a ring, in your password manager — it is the field-encryption key and cannot be regenerated without losing every encrypted record. The URLs carry `sslmode=require`; if the first deploy's log shows the internal connection refusing TLS, that is the one setting to revisit (not verified from Render's docs).

`ORIGIN` is the service's public URL exactly (for example `https://mcsa.onrender.com`, or your domain): SvelteKit rejects every form post if it is wrong.

## 3. Deploy
Apply the Blueprint. Each deploy runs the **pre-deploy command** (`node tools/db-preflight.mjs && node tools/migrate.mjs && node tools/provision-db.mjs`) before the new version starts: a check of the database (PostgreSQL 16+, the owner may create roles, the connection is encrypted), migrations, then the six store users. Watch the deploy log. If the preflight or provisioning stops on a permission error, the Render owner user cannot create roles: stop and report it (not yet verified, see the facts file).

## 4. Prove the man's path
```bash
node tools/smoke.mjs https://<your-service-url>
```
Then on a phone: open the app once, put it in flight mode, open `/help` — the numbers must still be there (service-worker cache). Only after that, seed demo data if you want the demo state, from the service's **Shell** tab:
```bash
node tools/seed-demo.mjs
```

## 5. What deployment does NOT change
- The crisis numbers stay **unverified** until a person dials them (§12.4).
- The store separation is enforced by the database roles the pre-deploy creates; `scripts/audit/store-isolation.mjs` can be pointed at the live database with the same `PG_URL_*` values to prove it there.
- Everything the honesty report lists as unsigned, unreviewed or not built stays so.
- **AI is off (`AI_MODE = "off"`, L75).** To show the moderator assistant on demo content: add `ANTHROPIC_API_KEY` in the dashboard (you type it; never commit it), then set `AI_MODE` to `synthetic`. `live` refuses to start until a lawyer's sign-off is recorded in `config/ai-governance.v0.json` (operator/OPERATOR_AI_v1.md).
- **The clinical rules are unsigned, so this is a demo deployment.** `render.yaml` sets `CLINICAL_RULES_MODE = "demo"`. Without it a production start refuses (staff-trust addendum ST3) until a clinician has signed every rule set — `node tools/sign-clinical.mjs --check` shows each file's state.
- **Per-IP rate limits read `CF-Connecting-IP`** (`ADDRESS_HEADER` in `render.yaml`, L930). No Render page names that header, so it is unproven until the first-deploy check in `render-setup.md` §5 step 3; a request without it counts as `'unknown'` and is counted, never refused (ASVS 15.3.4, 4.1.3).
- **The disk's costs:** one instance only, a few seconds unavailable on every deploy (the old instance stops first), and a fixed 30 s stop window (the app's stop budget is checked against it in CI).

## Rollback
In the service's **Events** page, roll back to an earlier deploy. Migrations are additive (no destructive migration exists), so rolling the app back never needs a database rollback.
