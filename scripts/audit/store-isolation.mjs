#!/usr/bin/env node
/**
 * store-isolation — proven against a REAL database, not mocks (CLAUDE.md §7 Tier 1):
 *   - each store credential can read its own schema
 *   - every cross-schema read is DENIED (42501 / 3F000)
 *     for every table and view of the other stores, and for any view that reads one of them (L1009)
 *   - audit.log rejects UPDATE and DELETE (append-only)
 *   - the channel schema has ZERO foreign keys to any other schema
 * Connects as each per-store login user in turn. Loudly SKIPs (exit 2) when the
 * database is not configured — a skip is never silently green.
 */
import pg from 'pg';
import { readsThroughViews } from './lib/store-views.mjs';

const STORES = [
  ['operational', 'PG_URL_OPERATIONAL', 'operational.accounts'],
  ['clinical', 'PG_URL_CLINICAL', 'clinical.crisis_tickets'],
  ['analytics', 'PG_URL_ANALYTICS', 'analytics.events'],
  ['audit', 'PG_URL_AUDIT', 'audit.log'],
  ['channel', 'PG_URL_CHANNEL', 'channel.optins']
];

const missing = [...STORES, ['owner', 'PG_URL_OWNER']].filter(([, envName]) => !process.env[envName]); // the owner lists every table; without that list only one per store was asked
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

/** @type {Record<string, string[]>} every table and view, by store */
const RELATIONS = {};
{
  const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  await owner.connect();
  try {
    const names = STORES.map(([s]) => s);
    const { rows } = await owner.query(`SELECT n.nspname AS s, format('%I.%I', n.nspname, c.relname) AS rel FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                                        WHERE n.nspname = ANY($1) AND c.relkind IN ('r', 'p', 'v', 'm', 'f') ORDER BY 1, 2`, [names]);
    for (const { s, rel } of rows) (RELATIONS[s] ??= []).push(rel);
    const logins = STORES.map(([schema, env]) => ({ schema, user: decodeURIComponent(new URL(process.env[env]).username) }));
    for (const v of await readsThroughViews(owner, names, logins)) failures.push(`${v.user} -> ${v.reads}: reached through the view ${v.view} (must be denied)`);
  } finally {
    await owner.end();
  }
}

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
      if (!RELATIONS[other]?.includes(otherTable)) failures.push(`${other}: ${otherTable} is not in the list of its tables`);
      for (const rel of RELATIONS[other] ?? []) await expectDenied(client, `SELECT 1 FROM ${rel} LIMIT 1`, `${store} -> ${rel}`);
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

// Block M: the MONITOR credential is metadata-only — enforced by column-level grants.
if (process.env.PG_URL_MONITOR) {
  const mon = new pg.Client({ connectionString: process.env.PG_URL_MONITOR });
  await mon.connect();
  try {
    const allowed = [
      'SELECT status, severity_tier, created_at, claimed_at, timeout_at FROM clinical.crisis_tickets LIMIT 1',
      'SELECT ticket_id, at, kind FROM clinical.ticket_events LIMIT 1',
      'SELECT is_backup, active FROM operational.on_call LIMIT 1',
      'SELECT id, at, event_type, reason_hash, has_reason, actor_hash FROM monitor.audit_events LIMIT 1',
      'SELECT monitor.audit_chain_broken_at()',
      'SELECT detector FROM monitor.alerts LIMIT 1'
    ];
    for (const sql of allowed) {
      try { await mon.query(sql); } catch (e) { failures.push('monitor credential cannot run its own metadata query: ' + sql + ' — ' + e.message); }
    }
    const denied = [
      ['content_enc', 'SELECT content_enc FROM clinical.crisis_tickets LIMIT 1'],
      ['raised_by', 'SELECT raised_by FROM clinical.crisis_tickets LIMIT 1'],
      ['claimed_by', 'SELECT claimed_by FROM clinical.crisis_tickets LIMIT 1'],
      ['ticket_events.meta', 'SELECT meta FROM clinical.ticket_events LIMIT 1'],
      ['mood_enc', 'SELECT mood_enc FROM clinical.checkins LIMIT 1'],
      ['checkins at all', 'SELECT 1 FROM clinical.checkins LIMIT 1'],
      ['review_items', 'SELECT 1 FROM clinical.review_items LIMIT 1'],
      ['post body', 'SELECT body FROM operational.posts LIMIT 1'],
      ['accounts', 'SELECT handle FROM operational.accounts LIMIT 1'],
      ['on_call.account_id', 'SELECT account_id FROM operational.on_call LIMIT 1'],
      ['audit meta', 'SELECT meta FROM audit.log LIMIT 1'],
      ['audit actor', 'SELECT actor FROM audit.log LIMIT 1'],
      ['WRITE to a ticket', "UPDATE clinical.crisis_tickets SET status = 'closed' WHERE false"],
      ['WRITE to the roster', 'UPDATE operational.on_call SET active = false WHERE false'],
      ['WRITE to the audit log', "INSERT INTO audit.log (actor, event_type) VALUES ('x', 'y')"]
    ];
    for (const [label, sql] of denied) await expectDenied(mon, sql, 'monitor -> ' + label);
  } finally {
    await mon.end();
  }
} else {
  failures.push('PG_URL_MONITOR not configured — the monitor boundary was NOT checked');
}

if (failures.length) {
  console.error('store-isolation FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log(`store-isolation OK (5 stores, ${Object.values(RELATIONS).flat().length} tables and views denied to every other store, audit append-only, channel FK-free)`);
