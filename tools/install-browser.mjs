#!/usr/bin/env node
/**
 * install-browser — L748. `playwright install` had no time limit in CI: on 23 Dec (run 51369041975) the WebKit install
 * stopped answering and held its job for 23 minutes, until a person cancelled it. Here each try has a limit; a try that
 * runs out or fails is stopped with everything it started, and tried once more. Two bad tries fail the step.
 * Only the download is ever tried twice, never a test.
 * Limit: `--with-deps` runs apt through sudo, and this cannot stop a root process. If one is left holding apt's lock, the
 * second try fails or runs out too, so the step still ends, red.
 * Usage: node tools/install-browser.mjs <engine> [--with-deps]
 */
import { spawn } from 'node:child_process';
import path from 'node:path';

export const LIMIT_MS = 5 * 60_000; // normally well under a minute
export const TRIES = 2;

/**
 * @param {string} cmd @param {string[]} args @param {number} ms
 * @returns {Promise<string>} '' when it worked, else what went wrong
 */
const once = (cmd, args, ms) => new Promise((done) => {
  const child = spawn(cmd, args, { stdio: 'inherit', detached: true }); // its own group, so its children stop with it
  const stop = () => { try { process.kill(-(child.pid ?? NaN), 'SIGKILL'); } catch { /* already gone */ } };
  const timer = setTimeout(() => { stop(); done(`no answer after ${ms / 1000} s`); }, ms);
  child.on('error', (e) => { clearTimeout(timer); done(e.message); });
  child.on('exit', (code, signal) => { clearTimeout(timer); done(code === 0 ? '' : `stopped with ${signal ?? `code ${code}`}`); });
});

/** @param {string} cmd @param {string[]} args @param {number} [ms] @param {(line: string) => void} [say] */
export async function runLimited(cmd, args, ms = LIMIT_MS, say = console.error) {
  for (let n = 1; n <= TRIES; n++) {
    const wrong = await once(cmd, args, ms);
    if (!wrong) return true;
    say(`install-browser: try ${n} of ${TRIES}: ${wrong}`);
  }
  return false;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const [engine, ...rest] = process.argv.slice(2);
  if (!/^(chromium|firefox|webkit)$/.test(engine ?? '') || rest.some((a) => a !== '--with-deps')) { console.error('FAIL install-browser: usage: <chromium|firefox|webkit> [--with-deps]'); process.exit(1); }
  if (!(await runLimited('npx', ['playwright', 'install', ...rest, engine]))) { console.error(`FAIL install-browser: ${engine} could not be installed`); process.exit(1); }
  process.exit(0); // even if something it could not stop still holds this output open
}
