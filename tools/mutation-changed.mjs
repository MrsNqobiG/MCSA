#!/usr/bin/env node
/**
 * mutation-changed — workflow v2 §5 (L902): mutation-test only the source files a unit changed, using the curated
 * module → tests map in tools/mutation-modules.mjs and tools/mutation-run.mjs (StrykerJS, command runner, baseline
 * ratchet). Zero tokens: a script proves the unit's tests can fail, instead of a reviewer judging it.
 *
 * Usage:
 *   node tools/mutation-changed.mjs                 changes since merge-base with origin/build/evidence, plus uncommitted and new files
 *   node tools/mutation-changed.mjs --base <ref>    the same, against <ref>
 *   node tools/mutation-changed.mjs --dry-run       print the plan only, run nothing
 * Needs the same database env as the Tier-1 suite (mutation-run.mjs runs them per mutant).
 *
 * Honest limits: a changed source file with no entry in MODULES is listed as NOT mutation-tested (add a module entry
 * to cover it); deleted files are ignored. Exit 1 if any module run falls below its baseline.
 */
import { execFileSync } from 'node:child_process';
import { MODULES, plan } from './mutation-modules.mjs';

/** @param {string[]} args */
function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).split('\n').filter(Boolean);
}

const argv = process.argv.slice(2);
const bi = argv.indexOf('--base');
const base = bi >= 0 ? argv[bi + 1] : 'origin/build/evidence';
if (!base || base.startsWith('--')) { console.error('usage: node tools/mutation-changed.mjs [--base <ref>] [--dry-run]'); process.exit(2); }
const mb = git(['merge-base', base, 'HEAD'])[0];
const changed = [
  ...git(['diff', '--name-only', '--diff-filter=d', `${mb}...HEAD`]), // committed since the merge-base
  ...git(['diff', '--name-only', '--diff-filter=d', 'HEAD']), // uncommitted edits
  ...git(['ls-files', '--others', '--exclude-standard']) // new files not yet added
];
const p = plan(changed, MODULES);
console.log(`mutation-changed: base ${base} (${mb.slice(0, 7)}); modules to run: ${p.modules.join(', ') || 'none'}`);
for (const f of p.untested) console.log(`  NOT mutation-tested (no module in tools/mutation-modules.mjs): ${f}`);
if (!argv.includes('--dry-run') && p.modules.length) {
  let ok = true;
  for (const k of p.modules) {
    try { execFileSync(process.execPath, ['tools/mutation-run.mjs', k], { stdio: 'inherit' }); }
    catch { ok = false; }
  }
  process.exit(ok ? 0 : 1);
}
