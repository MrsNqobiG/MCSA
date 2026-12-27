#!/usr/bin/env node
/**
 * security-proof.mjs — L186. Read-only proofs for the demo's "Security" moment (operator, 9 Nov: "Prove each of these by
 * running it on the demo database or the latest logs, and keep only what passes"). Synthetic data only; it writes nothing.
 *   (1) his newest check-in row (by his handle, in the last few minutes) is ciphertext, shown beside the word he tapped
 *   (2) the monitoring login, proven to be the monitoring role, is refused a post and a check-in, yet may read ticket status
 *   (3pre) Mod_demo has a second factor, so the staff-delay test cannot lock him out (run before security-link.spec.ts)
 *   (4) the last full run of the 23 audits, read from its log, with the commit it ran on
 * Run: node --env-file=.env.demo-ui scripts/dev/security-proof.mjs --log scripts/dev/<run>-audits.log [--handle <his handle>]
 * Refuses any database but a local mcsa_demo… one. Prints no secret, no key, no passphrase, and no ciphertext length
 * (the length is 28 bytes + the word's length, so it would give the mood away).
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import pg from 'pg';

const AUDIT_COUNT = (fs.readFileSync('scripts/audit/run-all.mjs', 'utf8').match(/const AUDITS = \[([^\]]*)\]/)?.[1].match(/'[^']+'/g) ?? []).length;
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const out = [];
const say = (ok, what, detail) => { out.push({ ok, what, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${what}${detail ? ' — ' + detail : ''}`); };

/** Only a local demo database: mcsa_demo or mcsa_demo_<word>, on this machine. */
function demoOnly(key) {
  let u;
  try { u = new URL(process.env[key] ?? ''); } catch { u = null; }
  const name = u?.pathname.slice(1) ?? '';
  if (!u || !/^mcsa_demo(_[a-z0-9]+)?$/.test(name) || !['127.0.0.1', 'localhost'].includes(u.hostname)) {
    console.error(`refused: ${key} is not a local mcsa_demo database (${name || '?'} on ${u?.hostname ?? '?'})`);
    process.exit(2);
  }
  return name;
}
const dbs = ['PG_URL_OPERATIONAL', 'PG_URL_CLINICAL', 'PG_URL_MONITOR'].map(demoOnly);
if (new Set(dbs).size !== 1) { console.error('refused: the three logins name different databases'); process.exit(2); }

const client = async (key) => { const c = new pg.Client({ connectionString: process.env[key] }); await c.connect(); return c; };

// (1) his check-in: found by his handle through the operational login, read through the clinical login
{
  const handle = arg('--handle');
  if (!handle) say(false, '(1) check-in ciphertext', 'give --handle <the demo man> (his newest check-in in the last 10 minutes is shown)');
  else {
    const op = await client('PG_URL_OPERATIONAL');
    const { rows: acc } = await op.query('SELECT id FROM operational.accounts WHERE lower(handle) = lower($1)', [handle]);
    await op.end();
    if (!acc.length) say(false, '(1) check-in ciphertext', `no account ${handle}`);
    else {
      const cl = await client('PG_URL_CLINICAL');
      const { rows } = await cl.query(`SELECT id, mood_enc, at FROM clinical.checkins WHERE account_ref = $1 AND at > now() - interval '10 minutes' ORDER BY at DESC LIMIT 1`, [acc[0].id]);
      await cl.end();
      if (!rows.length) say(false, '(1) check-in ciphertext', `no check-in by ${handle} in the last 10 minutes: tap a mood first`);
      else {
        const b = rows[0].mood_enc;
        // MCS2: marker (4) + key id (1) + IV (12, random, public) + tag (16) + ciphertext: show a few ciphertext bytes, never the length
        say(Buffer.isBuffer(b) && b.length > 33 && b.subarray(0, 4).toString('latin1') === 'MCS2', '(1) check-in ciphertext', `his row at ${rows[0].at.toISOString()}: mood_enc = ${b.subarray(33, 37).toString('hex')}… (AES-256-GCM; the server holds the key)`);
      }
    }
  }
}

// (2) the monitoring login: prove WHICH role it is, that it is refused content, and that it is not refused everything
{
  const m = await client('PG_URL_MONITOR');
  try {
    const { rows } = await m.query(`SELECT current_user AS u, pg_has_role(current_user, 'mcsa_mon_role', 'member') AS mon`);
    say(rows[0].mon === true, '(2) the login under test is the monitoring role', `connected as ${rows[0].u}`);
    for (const [what, sql] of [['a post', 'SELECT body FROM operational.posts LIMIT 1'], ['a check-in', 'SELECT mood_enc FROM clinical.checkins LIMIT 1']]) {
      try { await m.query(sql); say(false, `(2) monitoring login reading ${what}`, 'it was ALLOWED'); }
      catch (e) { say(e.code === '42501', `(2) monitoring login reading ${what}`, `refused by the database: ${e.code} ${e.message}`); }
    }
    try { await m.query('SELECT status FROM clinical.crisis_tickets LIMIT 1'); say(true, '(2) control: the same login may read ticket status (counts, no content)', 'allowed, as granted'); }
    catch (e) { say(false, '(2) control: ticket status', `unexpectedly refused: ${e.code}`); }
  } finally { await m.end(); }
}

// (3pre) the staff-delay test must not lock the demo moderator: he must have a second factor
{
  const op = await client('PG_URL_OPERATIONAL');
  const { rows } = await op.query(`SELECT (mfa_totp_enc IS NOT NULL) AS mfa FROM operational.accounts WHERE handle = 'Mod_demo'`);
  await op.end();
  say(rows[0]?.mfa === true, '(3pre) Mod_demo has a second factor (staff are delayed, never locked)', rows.length ? '' : 'no Mod_demo account');
}

// (4) the last full audit run, read from its log (never typed); it must be all of them
{
  const file = arg('--log');
  if (!file || !fs.existsSync(file)) say(false, '(4) audit run', `no log given or found: ${file || '(none)'}`);
  else {
    const text = fs.readFileSync(file, 'utf8');
    const summary = text.slice(text.lastIndexOf('=== audit summary ==='));
    const pass = (summary.match(/^PASS  /gm) ?? []).length, fail = (summary.match(/^FAIL  /gm) ?? []).length, skip = (summary.match(/^SKIP  /gm) ?? []).length;
    let commit = '?';
    try { commit = execFileSync('git', ['log', '-1', '--format=%h'], { encoding: 'utf8' }).trim(); } catch { /* no git */ }
    say(pass === AUDIT_COUNT && fail === 0 && skip === 0, '(4) audit run', `${pass} of ${pass + fail + skip} PASS (the suite has ${AUDIT_COUNT}), ${fail} FAIL, ${skip} SKIP — ${file}, written ${fs.statSync(file).mtime.toISOString()}; the repo is now at ${commit} (not necessarily the commit the run was on)`);
  }
}

fs.mkdirSync('test-results', { recursive: true });
fs.writeFileSync('test-results/security-proof.json', JSON.stringify(out, null, 2));
process.exit(out.every((r) => r.ok) ? 0 : 1);
