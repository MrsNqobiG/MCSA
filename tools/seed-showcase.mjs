#!/usr/bin/env node
/**
 * seed-showcase.mjs — L422 (SHOWCASE_PROMPT 10 Nov). Rich SYNTHETIC activity for the showcase build, on top of
 * tools/demo-db.mjs's roster (two verified on-call experts, Mod_demo, Thabo_demo). Runs against the app's own API on a
 * running demo server, so consent, audit and every rule are the real ones; only staff-only facts are written directly
 * (an admin account, a moderator holding the Firesides). Refuses any database whose name lacks "demo".
 *
 *   node tools/seed-showcase.mjs --env .env.showcase-demo --origin http://localhost:4182
 *
 * Passphrases go to the git-ignored seed log only. No real names, no real people, no helpline number anywhere.
 */
import { readFileSync, appendFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { sealField } from './lib/seal-field.mjs';
import pg from 'pg';
import argon2 from 'argon2';
import { parseEnv, seedLogPath } from './demo-db.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const envFile = arg('--env', '.env.showcase-demo');
const origin = arg('--origin', 'http://localhost:4182');
const vars = parseEnv(readFileSync(envFile, 'utf8'));
const db = vars.PG_URL_OWNER.split('/').pop();
if (!/^mcsa_[a-z0-9_]*demo[a-z0-9_]*$/.test(db)) throw new Error(`REFUSED: ${db} is not a demo database`);
// L426 review: the API calls and the direct writes must be the same local demo: only this laptop is ever seeded
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) throw new Error(`REFUSED: ${origin} is not this laptop`);
const dbHost = (() => { try { return new URL(vars.PG_URL_OWNER).hostname; } catch { return ''; } })();
if (!['localhost', '127.0.0.1'].includes(dbHost)) throw new Error('REFUSED: the database is not on this laptop');
const log = (line) => appendFileSync(seedLogPath(db), line + '\n');

/** A man with his own cookie jar, through the app's real API. */
function man(handle) {
  let cookie = '';
  const call = async (path, body, method = body === undefined ? 'GET' : 'POST') => {
    const r = await fetch(origin + path, { method, headers: { 'content-type': 'application/json', origin, cookie }, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
    const set = r.headers.getSetCookie?.() ?? [];
    for (const c of set) { const kv = c.split(';')[0]; const k = kv.split('=')[0]; cookie = [...cookie.split('; ').filter((x) => x && !x.startsWith(k + '=')), kv].join('; '); }
    const json = await r.json().catch(() => null);
    if (r.status >= 400) throw new Error(`${handle} ${method} ${path} → ${r.status} ${JSON.stringify(json)}`);
    return json;
  };
  return { handle, call };
}

async function join(handle, consents) {
  const m = man(handle);
  const passphrase = randomBytes(9).toString('base64url');
  await m.call('/api/auth/signup', { handle, passphrase, role: 'member', acks: [true, true, true], consents });
  log(`${handle} (member, showcase): passphrase ${passphrase}`);
  return m;
}
const post = async (m, roomId, body, extra = {}) => (await m.call('/api/posts', { roomId, body, ...extra })).postId;

const op = new pg.Client({ connectionString: vars.PG_URL_OWNER });
await op.connect();
try {
  // staff-only facts: an admin (second factor: the demo staff's synthetic test secret) and the Firesides held
  const pass = randomBytes(9).toString('base64url');
  await op.query(
    `INSERT INTO operational.accounts (handle, pass_hash, role, source) VALUES ('Admin_demo', $1, 'admin', 'seed-showcase')
     ON CONFLICT (lower(handle)) DO UPDATE SET pass_hash = EXCLUDED.pass_hash`, [await argon2.hash(pass)]);
  if (vars.SEED_MFA_SECRET) { // sealed to his own account: a copy of another man's value would not open
    const { id } = (await op.query(`SELECT id FROM operational.accounts WHERE handle = 'Admin_demo'`)).rows[0];
    await op.query(`UPDATE operational.accounts SET mfa_totp_enc = $2, mfa_enrolled_at = now(), mfa_last_step = NULL WHERE id = $1`, [id, sealField('auth.totp_secret', id, vars.SEED_MFA_SECRET, vars)]);
  }
  log(`Admin_demo (admin, showcase): passphrase ${pass} (authenticator: the demo staff key above)`);

  // three members (Thabo_demo is the fourth); A has Crisis features on
  const a = await join('Sipho_showcase', [true, true, false, false]);
  // L429 review: the server at --origin must write to THIS demo database, or every later write lands somewhere else
  const same = await op.query(`SELECT 1 FROM operational.accounts WHERE handle = 'Sipho_showcase'`);
  if (same.rowCount !== 1) throw new Error(`REFUSED: the server at ${origin} does not use ${db}; stopped after one signup there`);
  const b = await join('Kagiso_showcase', [true, false, true, false]);
  const c = await join('Lwazi_showcase', [true, false, false, false]);

  // the open rooms: a few plain posts, a reply, Respect, and a rally request (a moderator decides it)
  const p1 = await post(a, 'father', 'Showcase: first week back after the night shifts. Tired but here.');
  await post(b, 'father', 'Showcase: sharp. Same here, the small ones keep me going.');
  await post(b, 'father', 'Showcase: anyone else doing the Saturday walk?', {});
  await post(a, 'money', 'Showcase: made a budget for the month. First time.', { rally: true });
  await post(c, 'father', 'Showcase: new here. Howzit.');
  await b.call('/api/posts', { roomId: 'father', body: 'Showcase: welcome, brother.', parentId: p1 });
  await b.call(`/api/posts/${p1}/react`, { kind: 'respect', on: true });
  await post(c, 'bmj', 'Showcase: I want to do better at home. Starting here.');

  // the private Firesides: Mod_demo holds all four; the LGBTQ+ one is open to join (the three others stay closed until
  // the accessibility work is signed off: config accessibilityReady)
  await a.call('/api/firesides'); // the Fireside rooms are created on first use: before the hold below
  const held = await op.query(`UPDATE operational.rooms SET held_by = (SELECT id FROM operational.accounts WHERE handle = 'Mod_demo') WHERE tier = 'private'`);
  if (held.rowCount !== 4) throw new Error(`expected 4 private Firesides to hold, held ${held.rowCount}`);
  for (const m of [a, b]) await m.call('/api/firesides/join', { roomId: 'fs-lgbtq', consented: true });
  await post(a, 'fs-lgbtq', 'Showcase: glad this space exists.');
  await post(b, 'fs-lgbtq', 'Showcase: same. Howzit everyone.');

  // a DM thread (both earned the unlock and talked in the same room)
  const t = await a.call('/api/dm', { handle: b.handle });
  await a.call(`/api/dm/${t.threadId}`, { body: 'Showcase: good to meet you in the room. Saturday walk?' });
  await b.call(`/api/dm/${t.threadId}`, { body: 'Showcase: count me in.' });

  // a booking with the on-call expert
  await c.call('/api/bookings', { expertHandle: 'Dr_Mokoena_demo', mode: 'Call', day: 'Thu', time: '10:00' });

  // a Tier-1 crisis ticket in the expert queue (A has Crisis features on); the numbers came first on his screen
  await a.call('/api/crisis/tickets', { source: 'help', hint: 'not_safe', consented: true, clientRef: randomBytes(8).toString('hex') });

  // L433: a synthetic mentorship so the grootman screens are populated (the real roster is an operations task). Kagiso
  // is Sipho's grootman: sign in as Kagiso → /grootman shows Sipho; sign in as Sipho → /goals → share a goal → co-sign.
  const idOf = async (h) => (await op.query(`SELECT id FROM operational.accounts WHERE handle = $1`, [h])).rows[0]?.id;
  const [siphoId, kagisoId] = [await idOf('Sipho_showcase'), await idOf('Kagiso_showcase')];
  if (siphoId && kagisoId) await op.query(
    `INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'seed-showcase') ON CONFLICT (member_id, grootman_id) DO NOTHING`, [siphoId, kagisoId]);

  console.log('showcase seeded: Admin_demo; 3 members; posts in father, money, bmj, fs-lgbtq; a reply, Respect, a rally request; a DM thread; a booking; a Tier-1 ticket; Kagiso is Sipho\'s grootman');
} finally {
  await op.end();
}
