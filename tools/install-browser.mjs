#!/usr/bin/env node
/**
 * install-browser — L748. `playwright install` had no time limit in CI: on 23 Dec (run 51369041975) the WebKit install
 * stopped answering and held its job for 23 minutes, until a person cancelled it. Here each try has a limit; a try that
 * runs out or fails is stopped with everything it started, and tried once more. Two bad tries fail the step.
 * Only the download is ever tried twice, never a test.
 * L757: `--with-deps` runs apt through sudo, as root and outside our process group. Stopping only the group left it holding
 * apt's lock, so the second try failed at once. Now everything the try started is stopped, through sudo where it is
 * root's, and dpkg finishes what it was in the middle of before the second try.
 * L760: on 25 Dec both tries ran out while GitHub's copy of the Ubuntu packages was being downloaded. apt asks again when a server
 * goes silent, but waits for ever on one that crawls. So the second try asks Ubuntu's own server instead.
 * Usage: node tools/install-browser.mjs <engine> [--with-deps]
 */
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';

export const LIMIT_MS = 5 * 60_000; // normally well under a minute
export const TRIES = 2;
/** a shell line: in the apt folder it is given, GitHub's package server becomes Ubuntu's own */
export const OTHER_SERVER = `grep -rlZF azure.archive.ubuntu.com "$1" | xargs -0r sed -i 's/azure\\.archive\\.ubuntu\\.com/archive.ubuntu.com/g'`;

/** everything `pid` started, and what those started, whoever owns it @param {number} pid @returns {number[]} */
const startedBy = (pid) => {
  const rows = (spawnSync('ps', ['-eo', 'pid=,ppid='], { encoding: 'utf8', timeout: 5_000 }).stdout ?? '').trim().split('\n').map((r) => r.trim().split(/\s+/).map(Number));
  const found = [pid];
  for (const p of found) for (const [child, parent] of rows) if (parent === p && !found.includes(child)) found.push(child);
  return found.slice(1);
};
/** @param {number} pid */
const stopAll = (pid) => {
  const theirs = [];
  for (const p of startedBy(pid)) try { process.kill(p, 'SIGKILL'); } catch (e) { if (/** @type {NodeJS.ErrnoException} */ (e).code === 'EPERM') theirs.push(String(p)); }
  if (theirs.length) spawnSync('sudo', ['-n', 'kill', '-KILL', ...theirs], { stdio: 'inherit', timeout: 10_000 });
  try { process.kill(-pid, 'SIGKILL'); } catch { /* already gone */ }
};

/**
 * @param {string} cmd @param {string[]} args @param {number} ms
 * @returns {Promise<string>} '' when it worked, else what went wrong
 */
const once = (cmd, args, ms) => new Promise((done) => {
  const child = spawn(cmd, args, { stdio: 'inherit', detached: true }); // its own group, so its children stop with it
  const timer = setTimeout(() => { if (child.pid) stopAll(child.pid); done(`no answer after ${ms / 1000} s`); }, ms);
  child.on('error', (e) => { clearTimeout(timer); done(e.message); });
  child.on('exit', (code, signal) => { clearTimeout(timer); done(code === 0 ? '' : `stopped with ${signal ?? `code ${code}`}`); });
});

/** @param {string} cmd @param {string[]} args @param {number} [ms] @param {(line: string) => void} [say] @param {() => void} [between] before the second try */
export async function runLimited(cmd, args, ms = LIMIT_MS, say = console.error, between = () => {}) {
  for (let n = 1; n <= TRIES; n++) {
    const wrong = await once(cmd, args, ms);
    if (!wrong) return true;
    say(`install-browser: try ${n} of ${TRIES}: ${wrong}`);
    if (n < TRIES) between();
  }
  return false;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const [engine, ...rest] = process.argv.slice(2);
  if (!/^(chromium|firefox|webkit)$/.test(engine ?? '') || rest.some((a) => a !== '--with-deps')) { console.error('FAIL install-browser: usage: <chromium|firefox|webkit> [--with-deps]'); process.exit(1); }
  const tidy = () => {
    if (!rest.length) return;
    spawnSync('sudo', ['-n', 'dpkg', '--configure', '-a'], { stdio: 'inherit', timeout: 60_000 }); // apt stopped half-way refuses to run again until dpkg has finished
    spawnSync('sudo', ['-n', 'sh', '-c', OTHER_SERVER, 'sh', '/etc/apt'], { stdio: 'inherit', timeout: 10_000 });
  };
  if (!(await runLimited('npx', ['playwright', 'install', ...rest, engine], LIMIT_MS, console.error, tidy))) { console.error(`FAIL install-browser: ${engine} could not be installed`); process.exit(1); }
  process.exit(0); // even if something it could not stop still holds this output open
}
