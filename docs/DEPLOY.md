# Deploying MCSA — operator runbook (Fly.io, Johannesburg)

*CLAUDE.md §12.2: deployment and paid resources are the operator's decision. Approved in session 23 Sep 2026 for one app + one Postgres in a South African region. The build prepared everything below; the operator runs the account-side commands. Nobody but the operator ever sees a secret.*

**What you need:** a Fly.io account with a payment method; the `fly` CLI installed and signed in (`fly auth login`); this repo cloned at the frozen commit; Node 22.

> **Render:** the operator chose Render (Frankfurt) on 6 Dec, as passed on by the supervisor (`operator/OPERATOR_DECISIONS_2026-10-19.md`). `render.yaml` is prepared, and nothing has been created. The steps below are written for Fly; what differs is under "On Render". Neither has been tried. Frankfurt is outside South Africa, so the cross-border question (s72) goes to the lawyer first.

## 1. Create the app (no deploy yet)

```bash
fly launch --no-deploy --copy-config --name mcsa --region jnb
```

Answer **no** to "set up a Postgres database now" — we create it explicitly next so the region is right.

## 2. Create the database (SA region) and a volume for the audit queue

```bash
fly postgres create --name mcsa-db --region jnb --initial-cluster-size 1 --vm-size shared-cpu-1x --volume-size 10
```

Note the connection string it prints (the **owner** credential: host, database, user, password). Then the volume the durable audit-write queue (AD1) lives on:

```bash
fly volumes create mcsa_data --region jnb --size 1
```

Attach the database to the app's private network:

```bash
fly postgres attach mcsa-db --app mcsa
```

(This sets a `DATABASE_URL` secret the app does not use; harmless. The app uses the per-store URLs below.)

## 3. Generate the environment (locally, once)

```bash
node tools/deploy-env.mjs <postgres-host> <database> <owner-user> <owner-password>
```

It prints one `fly secrets set …` command with fresh secrets and six per-store passwords. **Run that command.** Keep `CLINICAL_FIELD_KEY`, and every key in `FIELD_KEYS` if you set a ring, in your password manager — it is the field-encryption key and cannot be regenerated without losing every encrypted record. For a Fly-internal host the URL host is `mcsa-db.flycast` (or `mcsa-db.internal`) and `sslmode=disable` is acceptable on the private network — edit the printed URLs accordingly.

Then set the public origin (SvelteKit rejects every form post if this is wrong):

```bash
fly secrets set ORIGIN=https://mcsa.fly.dev
```

The release refuses an address that can't be right (no `https://`, a path, a slash at the end; `http://` only for `localhost`). It also refuses the example `SESSION_SECRET`, the example field key and the example database password from `.env.example`: anybody can read them on the internet. **It can't know whether it is this app's address.** So after the first deploy, and after every change of it, send one form on the live site, for example a sign-in: "Cross-site POST form submissions are forbidden" means that it is wrong. With a wrong one no form a man sends arrives. Without one, the app takes the address from each request, which is right only while the host passes it on unchanged ⟦not tried on a host⟧; "I'm not safe" does not go through a form.

## 4. Deploy

A demo on synthetic data may deploy with gates open. **Before any real man uses it**, `npm run prelaunch:production` must pass: every blocking gate in `config/prelaunch-gates.v0.json` signed by a named person with evidence (the build never signs one; L713).

```bash
fly deploy
```

The release command first checks the settings, as the server does at its first request (L942): a wrong or missing one stops the deploy and the version that works stays up. A change of secrets alone may not run this check ⟦not confirmed on a host⟧, so open the home page after one. Then it runs every migration in `db/migrations` that this database does not have yet. Next it asks whether the keys open what is stored, and stops if one is missing or wrong, or if it could not ask (`docs/runbooks/field-key-rotation.md`, "Step 3"). Last it provisions the six store roles with the passwords in the settings, before traffic is served. Watch it: `fly logs`.

**Stopping (F42).** On a stop signal the server finishes the alert it is sending, then exits. It needs up to 15 seconds.
Before the first deploy, check how long the host waits before it kills a stopping machine, and set it to at least 20 seconds.
⟦NEEDS-SOURCE: the stop-timeout setting and its default, for Fly and for Render; neither's documentation could be opened from the build⟧ If the host
kills it sooner, no alert is lost: the next server sends it, perhaps a second time.

## 5. Prove the man's path

```bash
node tools/smoke.mjs https://mcsa.fly.dev
```

Then on a phone: open the app once, put it in flight mode, open `/help` — the numbers must still be there (service-worker cache). Only after that, seed demo data if you want the demo state:

```bash
fly ssh console -C "/nodejs/bin/node tools/seed-demo.mjs"
```

## 6. What deployment does NOT change

- The seven crisis numbers stay **unverified** until a person dials them (§12.4).
- The store separation is enforced by the database roles the release command creates; `scripts/audit/store-isolation.mjs` can be pointed at the live database with the same `PG_URL_*` values to prove it there.
- Everything the honesty report lists as unsigned, unreviewed or not built stays so.
- **AI is off in this deployment (`AI_MODE = "off"`, L75).** To show the moderator assistant on demo content: `fly secrets set ANTHROPIC_API_KEY=…` (you type it; never commit it), then set `AI_MODE = "synthetic"`. `live` refuses to start until a lawyer's sign-off is recorded in `config/ai-governance.v0.json` (operator/OPERATOR_AI_v1.md).
- **The clinical rules are unsigned, so this is a demo deployment.** `fly.toml` sets `CLINICAL_RULES_MODE = "demo"`. Without that line a production start refuses (staff-trust addendum ST3) until a clinician has signed every rule set — `node tools/sign-clinical.mjs --check` shows each file's state.

## An index that takes too long

A migration that builds an index on `audit.log` holds back every new line in it while it runs. All of a file's statements count, because the log stays shut until the last one is done. So each file gets under two seconds in all: `0196` builds three, with half a second for each, and waits half a second at most for its turn. Past a limit the release stops, nothing of that file is kept and the version that works stays up. Then, as the owner and in a quiet hour, build the same indexes by hand, one at a time, with `CREATE INDEX CONCURRENTLY` and the names and columns in that file, and release again: the migration sees that they are there. If one was cut off, remove it first with `DROP INDEX CONCURRENTLY` (`\d audit.log` calls it INVALID).

## Rollback

`fly releases` lists versions; `fly deploy --image <previous image>` or `fly releases rollback`. Rolling the app back never needs a database rollback. No migration takes away stored data that anything reads, with one exception, made on purpose: `0225` removes the readable mood word from the events of check-in requests, for good. `0224` stops every version from writing it, also an older one after a rollback, so leave it in place. The way to put the word back stands in the file, with the reason not to; taking it away was the build's own choice, for the operator to confirm.

**One limit (L942): once `FIELD_WRITE_FORMAT=mcs2` is set, do not roll back to a version from before the sealed field format (MCS2).** An older version can't read what was written since: on-call professionals could not read new requests, get alerts or sign in. Until then (the setting is not set, or is `v1`; an empty value is refused) going back is safe, with one exception: if the server ran without a key for a while, a heavy check-in that waited on a phone meanwhile can put a second request on the queue after going back to a version from before L942. Tell the on-call professionals to expect it. So for a server that already holds real words, set it only some days after the first release with L942 (`docs/runbooks/field-key-rotation.md`, Step 0). `tools/deploy-env.mjs` sets it for a new server, which has no older version to go back to. Going back to any version that has L942 is safe, as long as the server keeps the same `FIELD_KEYS`, `FIELD_ACTIVE_KEY_ID` and `FIELD_WRITE_FORMAT`.

## On Render ⟦not tried; no Render file is in this repository⟧

**Until a lawyer signs off the cross-border question (s72), only synthetic or demo data goes here, and creating anything on Render needs the operator's yes** (`operator/OPERATOR_DECISIONS_2026-10-19.md`, 6 Dec).

Set by hand on the service, and check each against Render's own pages first:
- **Health check path: `/help`, never `/api/health`.** `/help` answers with the numbers also when the settings are wrong.
- **Pre-deploy command: `/nodejs/bin/node tools/release.mjs`.** It does what `release_command` does in `fly.toml`: checks the settings, runs the migrations, provisions the roles. Without it a release with wrong settings goes live.
- **Every setting that `node tools/deploy-env.mjs` prints, one by one.** One that is easy to miss is `FIELD_WRITE_FORMAT=mcs2`: without it the server starts and nothing looks wrong, but new values are written in the old form, which is not tied to its row. The release says so in one line.
- **The key tool** (`docs/runbooks/field-key-rotation.md`) runs inside the service with its own settings. The image has no shell, so it runs as a one-off job there: the command is in that runbook, "The tool".
