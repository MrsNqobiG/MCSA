#!/usr/bin/env node
/**
 * mutation-changed — workflow v2 §5: mutation-test only the source files a unit changed, using the curated
 * module → tests map in tools/mutation-run.mjs (StrykerJS, command runner, baseline ratchet). Zero tokens:
 * a script proves the unit's tests can fail, instead of a reviewer judging it.
 *
 * Usage:
 *   node tools/mutation-changed.mjs                 changes since merge-base with origin/build/evidence, plus uncommitted
 *   node tools/mutation-changed.mjs --base <ref>    changes since merge-base with <ref>, plus uncommitted
 *   node tools/mutation-changed.mjs --dry-run       print the plan only, run nothing
 * Needs the same database env as the Tier-1 suite (mutation-run.mjs runs them per mutant).
 *
 * Honest limits: a changed source file with no entry in MODULES is listed as NOT mutation-tested (exit 0 with
 * that list printed; add a module entry to cover it). Exit 1 if any module run falls below its baseline.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const SRC = /^src\/.+\.(ts|js|mjs|svelte)$/;
const NOT_SRC = /\.(test|spec)\.(ts|js)$|\.d\.ts$/;

/**
 * changed paths + module map → { modules: keys to run (sorted, unique), untested: changed source files with no module }
 * @param {string[]} changed
 * @param {Record<string, { file: string, tests: string[] }>} modules
 * @returns {{ modules: string[], untested: string[] }}
 */
export function plan(changed, modules) {
  const byFile = new Map(Object.entries(modules).map(([k, m]) => [m.file, k]));
  const keys = new Set();
  const untested = new Set();
  for (const raw of changed) {
    const f = raw.replace(/\\/g, '/').trim();
    if (!SRC.test(f) || NOT_SRC.test(f)) continue;
    const k = byFile.get(f);
    if (k) keys.add(k); else untested.add(f);
  }
  return { modules: [...keys].sort(), untested: [...untested].sort() };
}

/** @param {string[]} args */
function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).split('\n').filter(Boolean);
}

async function main() {
  const argv = process.argv.slice(2);
  const bi = argv.indexOf('--base');
  const base = bi >= 0 ? argv[bi + 1] : 'origin/build/evidence';
  if (!base || base.startsWith('--')) { console.error('usage: node tools/mutation-changed.mjs [--base <ref>] [--dry-run]'); process.exit(2); }
  const mb = git(['merge-base', base, 'HEAD'])[0];
  const changed = [...git(['diff', '--name-only', `${mb}...HEAD`]), ...git(['diff', '--name-only', 'HEAD'])];
  const runner = './mutation-run.mjs'; // a variable specifier keeps the untyped runner out of the type check
  const { MODULES } = await import(runner);
  const p = plan(changed, MODULES);
  console.log(`mutation-changed: base ${base} (${mb.slice(0, 7)}); modules to run: ${p.modules.join(', ') || 'none'}`);
  for (const f of p.untested) console.log(`  NOT mutation-tested (no module in tools/mutation-run.mjs): ${f}`);
  if (argv.includes('--dry-run') || p.modules.length === 0) return;
  let ok = true;
  for (const k of p.modules) {
    try { execFileSync(process.execPath, ['tools/mutation-run.mjs', k], { stdio: 'inherit' }); }
    catch { ok = false; }
  }
  process.exit(ok ? 0 : 1);
}

const self = path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (process.argv[1] && path.resolve(process.argv[1]) === self) main();
