#!/usr/bin/env node
/**
 * db-preflight.mjs — L930: run FIRST in Render's preDeployCommand, as the owner (PG_URL_OWNER), before migrations.
 * It checks the three things no Render page read promises (docs/deploy/render-facts-2026-12-08.md "Not found") and
 * stops the deploy with a plain message instead of failing half-way through a migration:
 *   1. PostgreSQL 16 or later (CI and the tests run 16);
 *   2. the owner may create roles (migrations 0001/0011 create the six group roles; provision-db creates six logins);
 *   3. the owner's own connection is encrypted (pg_stat_ssl), unless MCSA_ALLOW_PLAINTEXT_DB=1 is set on purpose.
 * Prints facts only: no URL, user name or password.
 */
import pg from 'pg';

const url = process.env.PG_URL_OWNER;
if (!url) { console.error('db-preflight: PG_URL_OWNER not set'); process.exit(1); }
const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 10_000, query_timeout: 10_000 });
const fail = [];
try {
  await client.connect();
  const r = (await client.query(`SELECT current_setting('server_version_num')::int AS v,
      (SELECT rolcreaterole OR rolsuper FROM pg_roles WHERE rolname = current_user) AS can_create_roles,
      coalesce((SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()), false) AS ssl`)).rows[0];
  console.log(`db-preflight: server ${r.v}, can create roles: ${r.can_create_roles}, encrypted: ${r.ssl}`);
  if (r.v < 160000) fail.push('PostgreSQL 16 or later is required (render.yaml postgresMajorVersion "16")');
  if (!r.can_create_roles) fail.push('the owner cannot create roles: the six store roles cannot be made. Stop and ask (docs/deploy/render-setup.md §3)');
  if (!r.ssl && process.env.MCSA_ALLOW_PLAINTEXT_DB !== '1') fail.push('the owner connection is not encrypted. Stop and ask; do not set MCSA_ALLOW_PLAINTEXT_DB without a written decision');
} catch (e) {
  fail.push(`could not check: ${e instanceof Error ? e.message.replace(/postgres(ql)?:\/\/\S+/gi, '<url>') : 'error'}`);
} finally {
  await client.end().catch(() => {});
}
if (fail.length) { for (const f of fail) console.error(`db-preflight: STOP — ${f}`); process.exit(1); }
console.log('db-preflight: ok');
