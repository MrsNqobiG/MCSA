#!/usr/bin/env node
/**
 * mutation-worker — the command each Stryker test run uses (tools/mutation-run.mjs).
 * mutation-run keeps one untouched copy of the seeded test database (<db>_mwt) and runs N mutants at a time.
 * Each run takes a free slot by an exclusive lock file (O_EXCL), makes that slot's database (<db>_mw<slot>) anew from the
 * untouched copy (L789), runs the module's tests against it with its own audit fallback file, and gives the slot back. Slots, not Stryker's worker number: Stryker numbers a restarted worker anew
 * (its id only grows), so a number-to-database mapping could put two runs on one database.
 * A lock whose process is gone (a run Stryker killed on timeout) is taken back. Never exits non-zero for a setup
 * reason it could wait out: the command runner reads ANY non-zero exit as "mutant killed", so a setup failure would
 * inflate the score. If a clean database cannot be made, it writes why to <broken file> and mutation-run gives no score. Fixed misconfiguration (bad arguments) exits 2 at once, which fails Stryker's dry run and stops it.
 * Usage (from mutation-run only): node tools/mutation-worker.mjs <db> <slots> <broken file> <test files...>
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { TEST_NAME } from './disposable-database.mjs';
import pg from 'pg';

const [db, slotsArg, broken, ...tests] = process.argv.slice(2);
const slots = Number(slotsArg);
if (!db || !TEST_NAME.test(db) || !Number.isInteger(slots) || slots < 1 || tests.length === 0) {
  console.error(`mutation-worker: refused (db "${db}", slots ${slotsArg}, ${tests.length} test files)`);
  process.exit(2);
}
const LOCKS = path.join(process.cwd(), '.mutation-slots');
fs.mkdirSync(LOCKS, { recursive: true });
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

function take() {
  for (let i = 0; i < slots; i++) {
    const f = path.join(LOCKS, `${db}_mw${i}.lock`);
    try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); return i; }
    catch {
      const pid = Number(fs.readFileSync(f, 'utf8') || 0);
      if (pid && !alive(pid)) { try { fs.unlinkSync(f); } catch {} }
    }
  }
  return -1;
}
let slot = take();
while (slot < 0) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200); slot = take(); }
const lock = path.join(LOCKS, `${db}_mw${slot}.lock`);

const env = { ...process.env, AUDIT_QUEUE_PATH: path.join(process.cwd(), 'data', `audit-queue.mw${slot}.jsonl`) };
for (const k of Object.keys(env)) if (k.startsWith('PG_URL_')) {
  const u = new URL(env[k]);
  if (u.pathname === `/${db}`) { u.pathname = `/${db}_mw${slot}`; env[k] = u.toString(); }
}
/** This slot's database, as the seed left it. */
async function clean() {
  const owner = new URL(process.env.PG_URL_OWNER); owner.pathname = '/postgres';
  const c = new pg.Client({ connectionString: owner.toString() });
  await c.connect();
  try {
    await c.query(`DROP DATABASE IF EXISTS "${db}_mw${slot}" WITH (FORCE)`);
    await c.query(`CREATE DATABASE "${db}_mw${slot}" TEMPLATE "${db}_mwt" OWNER mcsa_owner`);
  } finally { await c.end(); }
}
let status = 1;
try {
  for (const f of ['', '.draining', '.damaged']) fs.rmSync(env.AUDIT_QUEUE_PATH + f, { force: true });
  for (let i = 1; ; i++) {
    try { await clean(); break; }
    catch (e) {
      if (i === 5) { fs.appendFileSync(broken, `slot ${slot}: ${e.message}\n`); throw e; }
      await new Promise((r) => setTimeout(r, 1000 * i));
    }
  }
  // --bail: one failing test is enough to say "caught"
  status = spawnSync('npx', ['vitest', 'run', '--bail', '1', ...tests], { env, stdio: 'inherit' }).status ?? 1;
}
finally { try { fs.unlinkSync(lock); } catch {} }
process.exit(status);
