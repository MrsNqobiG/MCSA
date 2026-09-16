#!/usr/bin/env node
/**
 * store-isolation — proven against a REAL database, not mocks (CLAUDE.md §7 Tier 1):
 *   - each store credential can read its own schema
 *   - every cross-schema read is DENIED (42501 / 3F000)
 *   - audit.log rejects UPDATE and DELETE (append-only)
 *   - the channel schema has ZERO foreign keys to any other schema
 * Connects as each per-store login user in turn. Loudly SKIPs (exit 2) when the
 * database is not configured — a skip is never silently green.
 */
import pg from 'pg';

const STORES = [
  ['operational', 'PG_URL_OPERATIONAL', 'operational.accounts'],
  ['clinical', 'PG_URL_CLINICAL', 'clinical.crisis_tickets'],
  ['analytics', 'PG_URL_ANALYTICS', 'analytics.events'],
  ['audit', 'PG_URL_AUDIT', 'audit.log'],
  ['channel', 'PG_URL_CHANNEL', 'channel.optins']
];

const missing = STORES.filter(([, envName]) => !process.env[envName]);
if (missing.length) {
  console.error(`store-isolation SKIP: not configured (${missing.map((m) => m[1]).join(', ')}) — this audit is NOT green, it did not run`);
  process.exit(2);
}

const failures = [];
const expectDenied = async (client, sql, label) => {
  try {
    await client.query(sql);
    failures.push(`${label}: was ALLOWED (must be denied)`);
  } catch (e) {
    if (!['42501', '3F000', '42P01'].includes(e.code)) failures.push(`${label}: unexpected error ${e.code} ${e.message}`);
  }
};

for (const [store, envName, ownTable] of STORES) {
  const client = new pg.Client({ connectionString: process.env[envName] });
  await client.connect();
  try {
    // own schema readable
    try {
      await client.query(`SELECT 1 FROM ${ownTable} LIMIT 1`);
    } catch (e) {
      failures.push(`${store}: cannot read own table ${ownTable}: ${e.message}`);
    }
    // every OTHER schema denied
    for (const [other, , otherTable] of STORES) {
      if (other === store) continue;
      await expectDenied(client, `SELECT 1 FROM ${otherTable} LIMIT 1`, `${store} -> ${otherTable}`);
    }
    // audit append-only, even for the audit role itself
    if (store === 'audit') {
      await client.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ('store-isolation-audit', 'audit.selftest', '{}')`);
      await expectDenied(client, `UPDATE audit.log SET actor = 'x' WHERE actor = 'store-isolation-audit'`, 'audit UPDATE');
      await expectDenied(client, `DELETE FROM audit.log WHERE actor = 'store-isolation-audit'`, 'audit DELETE');
    }
  } finally {
    await client.end();
  }
}

// FK-absence on channel: no referential constraint may leave the channel schema
{
  const client = new pg.Client({ connectionString: process.env.PG_URL_OWNER ?? process.env.PG_URL_CHANNEL });
  await client.connect();
  try {
    const { rows } = await client.query(`
      SELECT conname FROM pg_constraint c
      JOIN pg_class t ON t.oid = c.conrelid
      JOIN pg_namespace n ON n.oid = t.relnamespace
      JOIN pg_class ft ON ft.oid = c.confrelid
      JOIN pg_namespace fn ON fn.oid = ft.relnamespace
      WHERE c.contype = 'f' AND (n.nspname = 'channel' OR fn.nspname = 'channel') AND n.nspname <> fn.nspname`);
    if (rows.length) failures.push(`channel store has cross-schema FKs: ${rows.map((r) => r.conname).join(', ')}`);
  } catch (e) {
    failures.push(`FK-absence check errored: ${e.message}`);
  } finally {
    await client.end();
  }
}

if (failures.length) {
  console.error('store-isolation FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('store-isolation OK (5 stores, cross-reads denied, audit append-only, channel FK-free)');
