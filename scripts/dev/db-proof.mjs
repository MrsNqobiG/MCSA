#!/usr/bin/env node
/**
 * Read-only proofs on the demo database for DEMO_SCRIPT.md section 1d (operator, 9 Nov: "show off some security";
 * synthetic data only). Run from the app folder that holds the env file:
 *   node scripts/dev/db-proof.mjs checkin [n] [--env .env.demo-cloud]   the newest n check-in rows, as ciphertext only
 *   node scripts/dev/db-proof.mjs monitor [--env .env.demo-cloud]       the monitoring login tries to read a post and a mood
 * It prints no secret, no connection string and no plaintext: the first 16 bytes as hex, and whether any mood id appears
 * in it as text. It does NOT print the length: today the mood is stored unpadded, so the length alone would tell which
 * mood it is (review, 10 Nov; recorded as a defect, fix after the demo). Every session is read-only, and the database must
 * pass the same name rule as tools/demo-db.mjs, checked again with current_database() after connecting.
 */
import fs from 'node:fs';
import pg from 'pg';
import { assertDemoName } from '../../tools/demo-db.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const envFile = arg('--env', '.env.demo-cloud');
const env = Object.fromEntries(fs.readFileSync(envFile, 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
// the mood ids, from the app's own list (src/lib/mockup/logic.js MOODS), never typed here
const logic = fs.readFileSync(new URL('../../src/lib/mockup/logic.js', import.meta.url), 'utf8');
const MOOD_IDS = [...logic.slice(logic.indexOf('const MOODS = ['), logic.indexOf('];', logic.indexOf('const MOODS = ['))).matchAll(/id:\s*'([a-z]+)'/g)].map((m) => m[1]);
if (!MOOD_IDS.length) throw new Error('could not read the mood ids from logic.js');
const what = process.argv[2];

async function connect(key) {
  const raw = env[key];
  if (!raw) throw new Error(`${key} is missing from ${envFile}`);
  let name;
  try { name = new URL(raw).pathname.slice(1); } catch { throw new Error(`${key} in ${envFile} is not a valid address (not shown)`); }
  assertDemoName(name);
  const c = new pg.Client({ connectionString: raw, options: '-c default_transaction_read_only=on' });
  try { await c.connect(); } catch (e) { throw new Error(`could not connect with ${key} (${e.code ?? 'error'})`); }
  const { db, u } = (await c.query('select current_database() db, current_user u')).rows[0];
  assertDemoName(db);
  console.log(`database ${db}, login ${u}, read-only, ${new Date().toISOString()}`);
  return c;
}

if (what === 'monitor') {
  const c = await connect('PG_URL_MONITOR');
  try {
    for (const sql of ['SELECT body FROM operational.posts LIMIT 1', 'SELECT mood_enc FROM clinical.checkins LIMIT 1', 'SELECT count(*) FROM monitor.alerts']) {
      try { const r = await c.query(sql); console.log(`ALLOWED  ${sql}  -> ${r.rowCount} row(s)`); }
      catch (e) { console.log(`REFUSED  ${sql}  -> ${e.code} ${e.message}`); }
    }
  } finally { await c.end(); }
} else if (what === 'checkin') {
  const c = await connect('PG_URL_CLINICAL');
  try {
    const n = Number(process.argv[3]) || 1;
    const r = await c.query(`SELECT id, at, encode(substring(mood_enc from 1 for 16), 'hex') head, mood_enc
                               FROM clinical.checkins ORDER BY at DESC LIMIT $1`, [n]);
    if (!r.rows.length) console.log('no check-in rows yet');
    for (const row of r.rows) {
      const asText = Buffer.from(row.mood_enc).toString('latin1');
      console.log(`row at ${new Date(row.at).toISOString()}: starts ${row.head}…; a mood id as text in it: ${MOOD_IDS.filter((m) => asText.includes(m)).join(',') || 'none'} (checked: ${MOOD_IDS.join(', ')})`);
    }
  } finally { await c.end(); }
} else {
  console.log('usage: node scripts/dev/db-proof.mjs checkin [n] | monitor [--env .env.demo-cloud]');
  process.exit(2);
}
