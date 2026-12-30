#!/usr/bin/env node
/**
 * restore-drill — L65 (gap report §9; Data-Lifecycle: "a backup that has never been restored is a
 * hope, not a control"; benchmark register §9, U18). Dumps the database, restores the dump into a
 * SEPARATE scratch database, and proves the copy is whole:
 *   1. every table in the six store schemas has the same row count AND the same content
 *      fingerprint (md5 over its rows) as the source;
 *   2. the hash-chained audit log still verifies (audit.verify_chain() is NULL);
 *   3. the store walls came back with it: the clinical credential is still refused the
 *      operational store, and the audit log still refuses UPDATE;
 * then drops the scratch database and the dump file, and writes docs/demo/restore-drill.md.
 *
 * It only READS the source (pg_dump). The one database it creates or drops is `<source>_restore_drill`.
 * The clinical columns are restored as the same ciphertext (step 1 proves byte-equality); they are
 * readable only with the field keys (CLINICAL_FIELD_KEY, every key in FIELD_KEYS and any retired key it was made under), which this dump does NOT contain.
 * Back them up separately
 * (docs/runbooks/backup-restore.md). Needs PG_URL_OWNER and PG_URL_CLINICAL; pg_dump/pg_restore 16
 * on PATH or in PG_BIN.
 */
import pg from 'pg';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SCHEMAS = ['operational', 'clinical', 'analytics', 'audit', 'channel', 'monitor'];
const OWNER = process.env.PG_URL_OWNER, CLINICAL = process.env.PG_URL_CLINICAL;
if (!OWNER || !CLINICAL) { console.error('restore-drill SKIP: PG_URL_OWNER and PG_URL_CLINICAL are required'); process.exit(2); }

const winBin = 'C:/Program Files/PostgreSQL/16/bin';
const BIN = process.env.PG_BIN ?? (process.platform === 'win32' && fs.existsSync(winBin) ? winBin : '');
const exe = (n) => (BIN ? path.join(BIN, n + (process.platform === 'win32' ? '.exe' : '')) : n);

const srcUrl = new URL(OWNER);
const srcDb = srcUrl.pathname.slice(1);
const drillDb = `${srcDb}_restore_drill`;
const withDb = (u, db) => { const x = new URL(u); x.pathname = '/' + db; return x.toString(); };
const adminUrl = withDb(OWNER, 'postgres');

async function q(url, sql, params) { const c = new pg.Client({ connectionString: url }); await c.connect(); try { return (await c.query(sql, params)).rows; } finally { await c.end(); } }

async function fingerprint(url) {
  const tables = await q(url, `SELECT table_schema AS s, table_name AS t FROM information_schema.tables
                               WHERE table_type = 'BASE TABLE' AND table_schema = ANY($1) ORDER BY 1, 2`, [SCHEMAS]);
  const out = {};
  for (const { s, t } of tables) {
    const [r] = await q(url, `SELECT count(*)::int AS n, md5(coalesce(string_agg(x::text, '|' ORDER BY x::text), '')) AS h FROM "${s}"."${t}" x`);
    out[`${s}.${t}`] = r;
  }
  return out;
}

const run = (cmd, args) => {
  const r = spawnSync(exe(cmd), args, { encoding: 'utf8', env: { ...process.env, PGPASSWORD: decodeURIComponent(srcUrl.password) } });
  if (r.error || r.status !== 0) throw new Error(`${cmd} failed: ${r.error?.message ?? r.stderr.slice(0, 400)}`);
  return r;
};
const connArgs = (db) => ['-h', srcUrl.hostname, '-p', srcUrl.port || '5432', '-U', decodeURIComponent(srcUrl.username), '-d', db];

const dump = path.join(os.tmpdir(), `mcsa-restore-drill-${process.pid}.dump`);
const fails = [];
let report = '';
try {
  const t0 = Date.now();
  const before = await fingerprint(OWNER);
  run('pg_dump', [...connArgs(srcDb), '-Fc', '-f', dump]);
  const dumpMs = Date.now() - t0, dumpBytes = fs.statSync(dump).size;

  await q(adminUrl, `DROP DATABASE IF EXISTS "${drillDb}" WITH (FORCE)`);
  await q(adminUrl, `CREATE DATABASE "${drillDb}" OWNER "${decodeURIComponent(srcUrl.username)}"`);
  const t1 = Date.now();
  run('pg_restore', [...connArgs(drillDb), '--exit-on-error', dump]);
  const restoreMs = Date.now() - t1;

  const drillOwner = withDb(OWNER, drillDb);
  const after = await fingerprint(drillOwner);
  const tables = Object.keys(before);
  const tableFails = [];
  for (const t of tables) {
    if (!after[t]) tableFails.push(`${t}: missing after restore`);
    else if (after[t].n !== before[t].n || after[t].h !== before[t].h) tableFails.push(`${t}: differs (rows ${before[t].n} → ${after[t].n})`);
  }
  for (const t of Object.keys(after)) if (!before[t]) tableFails.push(`${t}: appeared only after restore`);
  fails.push(...tableFails);
  const rows = tables.reduce((a, t) => a + before[t].n, 0);

  const [{ broken }] = await q(drillOwner, 'SELECT audit.verify_chain() AS broken');
  if (broken !== null) fails.push(`audit chain broken at id ${broken} after restore`);

  let wallHeld = false;
  try { await q(withDb(CLINICAL, drillDb), 'SELECT 1 FROM operational.accounts LIMIT 1'); } catch (e) { wallHeld = /permission denied/i.test(String(e.message)); }
  if (!wallHeld) fails.push('store wall missing after restore: the clinical credential could read operational.accounts');
  // append-only: the three protective triggers must exist and be enabled in the copy; and when the
  // log has rows, a real UPDATE must be refused (an UPDATE of zero rows fires no row trigger)
  const trig = (await q(drillOwner, `SELECT tgname FROM pg_trigger WHERE tgrelid = 'audit.log'::regclass AND NOT tgisinternal AND tgenabled <> 'D'`)).map((r) => r.tgname);
  const missingTrig = ['audit_chain', 'audit_no_update', 'audit_no_truncate'].filter((n) => !trig.includes(n));
  const [{ n: auditRows }] = await q(drillOwner, 'SELECT count(*)::int AS n FROM audit.log');
  let updateRefused = null;
  if (auditRows > 0) { updateRefused = false; try { await q(drillOwner, `UPDATE audit.log SET actor = actor WHERE id = (SELECT min(id) FROM audit.log)`); } catch { updateRefused = true; } }
  const appendOnly = missingTrig.length === 0 && updateRefused !== false;
  if (missingTrig.length) fails.push(`audit log protective trigger(s) missing or disabled after restore: ${missingTrig.join(', ')}`);
  if (updateRefused === false) fails.push('audit log accepted an UPDATE after restore');

  report = `# Restore drill — ${new Date().toISOString().slice(0, 10)}

*Generated by \`tools/restore-drill.mjs\` (L65). Synthetic data only. Timings are from the machine that ran it — not a capacity claim.*

| | |
|---|---|
| Source database | \`${srcDb}\` (PostgreSQL ${(await q(OWNER, 'SHOW server_version'))[0].server_version}) |
| Tables compared | ${tables.length} across ${SCHEMAS.length} schemas |
| Rows compared | ${rows} |
| Dump (custom format) | ${(dumpBytes / 1024).toFixed(0)} KB in ${dumpMs} ms |
| Restore into a separate database | ${restoreMs} ms |
| Every table: same row count and content fingerprint | ${tableFails.length ? '**NO**' : 'yes'} |
| Audit hash chain verifies after restore | ${broken === null ? 'yes' : '**NO**'} |
| Clinical credential still refused the operational store | ${wallHeld ? 'yes' : '**NO**'} |
| Audit log still append-only (3 protective triggers present and enabled${auditRows > 0 ? '; a real UPDATE refused' : '; log empty, so no UPDATE tried'}) | ${appendOnly ? 'yes' : '**NO**'} |
| Audit log rows | ${auditRows} |

**Result: ${fails.length ? 'FAIL' : 'PASS'}.**${fails.length ? '\n\n' + fails.map((f) => '- ' + f).join('\n') : ''}

**What this does not show.** It proves a dump of this database restores whole on the same PostgreSQL major version. It does not test the production host's own backups, point-in-time recovery or how long they are kept — see \`docs/runbooks/backup-restore.md\`. The clinical fields restore as the same ciphertext; they are readable only with the field keys: \`CLINICAL_FIELD_KEY\`, every key in \`FIELD_KEYS\`, and any retired key while a backup made under it is kept. None is in the dump, and each must be backed up separately.
`;
} catch (e) {
  fails.push(String(e.message ?? e));
} finally {
  try { fs.rmSync(dump, { force: true }); } catch { /* nothing to remove */ }
  try { await q(adminUrl, `DROP DATABASE IF EXISTS "${drillDb}" WITH (FORCE)`); } catch { /* reported below if it matters */ }
}
if (report) fs.writeFileSync(path.join(ROOT, 'docs', 'demo', 'restore-drill.md'), report);
if (fails.length) { console.error('restore-drill FAIL\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('restore-drill PASS — see docs/demo/restore-drill.md');
