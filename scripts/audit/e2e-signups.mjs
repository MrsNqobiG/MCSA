#!/usr/bin/env node
/**
 * e2e-signups — L765. How many sign-ups one test server counted, and how near that is to a refusal at random.
 * All sign-ups in a browser-test part come from one address, so they share one hourly count. When the shared count is slow
 * to answer (over 300 ms) the server counts alone and halves the limit (src/lib/server/ratelimit.ts, L98): past that half,
 * one slow answer refuses one sign-up and one test fails for no reason of its own. This stops the job before it gets there.
 * Reads the server's own count from the job's database, right after the tests. FAILS above 80% of the halved limit, or
 * when it cannot find a count at all.
 * Usage: node scripts/audit/e2e-signups.mjs   (SESSION_SECRET, PG_URL_OPERATIONAL and RATE_LIMIT_MULTIPLIER set)
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHmac } from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');

/** The limit in the sign-up route itself, so the two cannot drift apart. */
export function signupLimit() {
  const src = fs.readFileSync(path.join(ROOT, 'src/routes/api/auth/signup/+server.ts'), 'utf8');
  const m = src.match(/limited\(`signup:\$\{getClientAddress\(\)\}`, (\d+), 60 \* 60 \* 1000\)/);
  if (!m) throw new Error('the sign-up limit is not where this check looks for it');
  return Number(m[1]);
}

/**
 * @param {number | null} count
 * @param {number} multiplier
 * @param {number} [limit]
 */
export function room(count, multiplier, limit = signupLimit()) {
  const halved = Math.floor(limit / 2) * multiplier;
  const stop = Math.floor(halved * 0.8);
  if (count === null) return { ok: false, line: 'FAIL e2e-signups — no sign-up was counted: the check looked in the wrong place, or no test signed anyone up' };
  const line = `${count} sign-ups on this server; from ${halved} on, one slow answer can refuse one at random (the full limit is ${limit * multiplier})`;
  return count > stop ? { ok: false, line: `FAIL e2e-signups — ${line}. Over ${stop}: split the part again or sign up fewer men` } : { ok: true, line: `PASS e2e-signups — ${line}. Stops at ${stop}` };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const { default: pg } = await import('pg');
  const secret = process.env.SESSION_SECRET ?? '';
  const keys = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].map((ip) => createHmac('sha256', secret).update(`mcsa-rate:signup:${ip}`).digest());
  const db = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL });
  await db.connect();
  const { rows } = await db.query('SELECT max(n)::int AS n FROM operational.rate_buckets WHERE key_hash = ANY($1)', [keys]);
  await db.end();
  const { ok, line } = room(rows[0].n, Number(process.env.RATE_LIMIT_MULTIPLIER ?? 1));
  console.log(line);
  process.exit(ok ? 0 : 1);
}
