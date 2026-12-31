import { expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

/** docs/audit/U4-db-grants.md said "0 relations" for every login once: it had been written from an empty database, and the audit passed. */
const file = 'docs/audit/U4-db-grants.md', report = readFileSync(file, 'utf8');
it('the report is of a database with everything in it', () => {
  expect([...report.matchAll(/— (\d+) relations/g)].map((m) => Number(m[1])).filter((n) => n < 1)).toEqual([]); expect(report.match(/— \d+ relations/g)!.length).toBe(6);
  for (const name of ['clinical.alert_outbox', 'clinical.crisis_tickets', 'clinical.ticket_events', 'operational.on_call', 'analytics.events', 'audit_chain_broken_at']) expect(report).toContain(name);
});
/** whatever the script wrote is put back first, so a failing test never leaves a false report behind */
const same = () => { const now = readFileSync(file, 'utf8'); if (now !== report) writeFileSync(file, report); return now === report; };
const env = (o: Record<string, string>) => ({ PATH: process.env.PATH!, ...Object.fromEntries(['OPERATIONAL', 'CLINICAL', 'ANALYTICS', 'AUDIT', 'CHANNEL', 'MONITOR', 'OWNER'].map((s) => [`PG_URL_${s}`, 'postgres://nobody@127.0.0.1:1/none'])), ...o });
it('with one store not set it says that it did not run, and writes nothing', () => {
  const r = spawnSync(process.execPath, ['scripts/audit/db-grants.mjs'], { env: env({ PG_URL_CHANNEL: '' }), encoding: 'utf8' }), untouched = same();
  expect([r.status, r.stderr]).toEqual([2, expect.stringContaining('PG_URL_CHANNEL not set')]); expect(untouched).toBe(true);
});
it.skipIf(!process.env.PG_URL_OWNER)('on a database with nothing in it, it fails and writes nothing', async () => {
  const pg = (await import('pg')).default, name = 'grants_empty_' + randomBytes(4).toString('hex'), admin = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await admin.connect();
  try {
    await admin.query(`CREATE DATABASE ${name}`);
    const at = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('PG_URL_')).map(([k, v]) => { const u = new URL(v!); u.pathname = `/${name}`; return [k, u.href]; }));
    const r = spawnSync(process.execPath, ['scripts/audit/db-grants.mjs'], { env: env(at), encoding: 'utf8' }), untouched = same();
    expect([r.status, r.stderr]).toEqual([1, expect.stringMatching(/not \(fully\) migrated[\s\S]*holds nothing in its own store \(clinical\)[\s\S]*expected, and not there/)]); expect(untouched).toBe(true);
  } finally { await admin.query(`DROP DATABASE IF EXISTS ${name}`); await admin.end(); }
});
