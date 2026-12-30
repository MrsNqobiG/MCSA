#!/usr/bin/env node
/**
 * demo-start.mjs — L144: start the demo server the way the day needs it, and prepare the two men the script opens with.
 *
 *   node tools/demo-start.mjs
 *
 * It refuses to start unless the preflight passes. Man A and man B join through the app's own API, so their consent is
 * recorded with the same wording and hash as anyone's: A has Crisis features on and one ordinary post for the report
 * section. Synthetic only. Their passphrases are added to the git-ignored seed log. Ctrl-C stops the server.
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { cleanEnv, parseEnv, seedLogPath } from './demo-db.mjs';

export const MEN = { A: 'ManA_demo', B: 'ManB_demo' };
export const A_POST = 'An ordinary synthetic post: a hard week, but the majita helped.';

/** @param {string} origin @param {number} [ms] */
export async function waitForServer(origin, ms = 45_000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    try {
      const h = await (await fetch(`${origin}/api/health`, { signal: AbortSignal.timeout(3000) })).json();
      if (h.accounts) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`the server did not answer at ${origin}/api/health with its stores up`);
}

/** Idempotent: a man who already exists is left as he is. Returns the handles it created. */
/** @param {string} origin @param {string} logFile @param {string} [base] @param {Record<string, string>} [extraHeaders] @returns {Promise<string[]>} */
export async function ensureMen(origin, logFile, base = origin, extraHeaders = {}) {
  /** @type {string[]} */
  const made = [];
  for (const handle of Object.values(MEN)) {
    const passphrase = randomBytes(12).toString('base64url');
    const res = await fetch(`${base}/api/auth/signup`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin, ...extraHeaders },
      body: JSON.stringify({ handle, passphrase, role: 'member', acks: [true, true, true], consents: [true, true, false, false] })
    });
    if (res.status === 200) {
      appendFileSync(logFile, `${handle} (member): passphrase ${passphrase}\n`);
      made.push(handle);
      if (handle === MEN.A) {
        const cookie = (res.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ');
        const p = await fetch(`${base}/api/posts`, { method: 'POST', headers: { 'content-type': 'application/json', origin, cookie, ...extraHeaders }, body: JSON.stringify({ roomId: 'father', body: A_POST }) });
        if (p.status !== 200) throw new Error(`man A's post was refused (HTTP ${p.status})`);
      }
    } else if (res.status !== 409 && res.status !== 400) {
      throw new Error(`could not prepare ${handle} (HTTP ${res.status})`);
    }
  }
  return made;
}

/** L942: the demo database is written in the new sealed form; a build from before it can't read that. '' = this build can. @param {string} dir @param {Record<string, string | undefined>} vars */
export const staleBuild = (dir, vars) => (vars.FIELD_WRITE_FORMAT === 'mcs2' && !existsSync(path.join(dir, 'build/tools/field-reseal.mjs')) ? 'This build is older than the demo database, so staff could not sign in. Run: npm run build' : '');

async function main() {
  const i = process.argv.indexOf('--env');
  const envFile = i >= 0 ? process.argv[i + 1] : '.env.demo';
  if (!existsSync(envFile)) throw new Error(`${envFile} is missing. Run: node tools/demo-db.mjs --reset`);
  if (!existsSync('build/index.js')) throw new Error('No build found. Run: npm run build');
  const vars = parseEnv(readFileSync(envFile, 'utf8'));
  const stale = staleBuild('.', vars); if (stale) throw new Error(stale);
  const env = cleanEnv(vars);
  const pre = spawnSync(process.execPath, [`--env-file=${envFile}`, 'tools/demo-preflight.mjs'], { env, stdio: 'inherit' });
  if (pre.status !== 0) throw new Error('The preflight failed, so the server was not started. Run: node tools/demo-db.mjs --reset');
  const server = spawn(process.execPath, [`--env-file=${envFile}`, 'build/index.js'], { env, stdio: 'inherit' });
  process.on('SIGINT', () => server.kill());
  server.on('exit', (c) => process.exit(c ?? 0));
  await waitForServer(vars.ORIGIN);
  const db = new URL(vars.PG_URL_OWNER).pathname.slice(1);
  const made = await ensureMen(vars.ORIGIN, seedLogPath(db));
  console.log(`READY at ${vars.ORIGIN}. Open that exact address; 127.0.0.1 will refuse every form.`);
  console.log(made.length ? `Prepared ${made.join(', ')}. Passphrases: ${seedLogPath(db)}` : `Men already prepared. Passphrases: ${seedLogPath(db)}`);
}

const isMain = process.argv[1] && path.basename(process.argv[1]) === 'demo-start.mjs';
if (isMain) await main().catch((e) => { console.error(e.message); process.exit(1); });
