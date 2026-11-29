#!/usr/bin/env node
/**
 * mutation-changed — workflow v2 §5 (L902, L902b, L902c): mutation-test what a unit changed, using the curated
 * module → tests map in tools/mutation-modules.mjs and tools/mutation-run.mjs (StrykerJS, command runner).
 *
 * Usage (from anywhere in the repo):
 *   node tools/mutation-changed.mjs --base <ref>             run (e.g. the unit's first commit's parent, abc123~1)
 *   node tools/mutation-changed.mjs --base <ref> --dry-run   print the plan only, run nothing (exit 0)
 * --base is REQUIRED: a default like origin/<branch> silently tests nothing once the unit is pushed.
 * Counts commits since merge-base(<ref>, HEAD), uncommitted edits and new untracked files; deleted files are ignored.
 *
 * What runs: every module whose file changed, and every module that lists a changed test file. Every other changed file
 * that can carry behaviour (code outside the modules, config, static, db, tools, scripts, workflows) is listed as NOT
 * mutation-tested; only docs, *.md, handoff/, operator/ and reports/ count as non-behavioural.
 *
 * A real run (not --dry-run) resets what its database URLs point at, hundreds of times: it refuses (exit 2) unless the
 * Tier-1 env is complete and PG_URL_OWNER names a database containing "test" (the scripts/dev/env.sh db_guard rule).
 * Baselines are read as they stood at the merge-base, so a unit cannot lower its own bar.
 *
 * Exit codes (tools/mutation-modules.mjs verdict()):
 *   0  nothing behavioural changed; or every changed path is covered by a module at or above its baseline (module-wide:
 *      the changed lines' own mutants are not isolated, so this is never called "proven")
 *   1  a module scored below its merge-base baseline, its run failed, or a "kill" was an infrastructure crash
 *   2  usage or setup error (bad --base, missing env, a database that is not a test database)
 *   3  NOT PROVEN: behaviour no module covers, a unit/Tier-1 test no module lists, or an UNRATED module
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODULES, plan, collectChanged, score, verdict, summary } from './mutation-modules.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** @param {string} msg */
const setupError = (msg) => { console.error(`mutation-changed: ${msg}`); process.exit(2); };

const argv = process.argv.slice(2);
const bi = argv.indexOf('--base');
const base = bi >= 0 ? argv[bi + 1] : undefined;
if (!base || base.startsWith('--')) { console.error('usage: node tools/mutation-changed.mjs --base <ref> [--dry-run]'); process.exit(2); }
const dryRun = argv.includes('--dry-run');

const git = (/** @type {string[]} */ args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
/** @type {string} */ let mergeBase;
/** @type {string[]} */ let changed;
/** @type {string} */ let head;
try {
  ({ mergeBase, changed } = collectChanged(git, base, (f) => fs.existsSync(path.join(ROOT, f))));
  head = git(['rev-parse', 'HEAD']).trim();
} catch (e) { setupError(`cannot resolve --base ${base}: ${String(/** @type {Error} */ (e).message).split('\n')[0]}`); }

const p = plan(changed, MODULES);
console.log(`mutation-changed: base ${base} (${mergeBase.slice(0, 7)}..${head.slice(0, 7)}, plus uncommitted and untracked); ${changed.length} changed path(s); modules to run: ${p.modules.join(', ') || 'none'}`);
for (const f of p.untested) console.log(`  NOT mutation-tested (behaviour no module covers): ${f}`);
for (const f of p.unmappedTests) console.log(`  NOT mutation-tested (a unit/Tier-1 test no module lists, so its strength is never measured): ${f}`);
for (const f of p.browserTests) console.log(`  not mutation-testable (browser or fixture file): ${f}`);

// baselines as they stood at the merge-base: a unit that lowers or nulls a baseline gains nothing from it
/** @type {Record<string, { score?: number | null }>} */
let baselines = {};
try { baselines = JSON.parse(git(['show', `${mergeBase}:config/mutation-baseline.v0.json`])).modules ?? {}; }
catch { console.log('  (no config/mutation-baseline.v0.json at the merge-base: every module is UNRATED)'); }
const unrated = p.modules.filter((k) => typeof baselines[k]?.score !== 'number');
for (const k of unrated) console.log(`  UNRATED (no measured baseline at the merge-base, so a run measures but cannot pass): ${k}`);
if (dryRun) process.exit(0);

let runOk = true;
if (p.modules.length) {
  const NEED = ['PG_URL_OWNER', 'PG_URL_OPERATIONAL', 'PG_URL_CLINICAL', 'PG_URL_AUDIT', 'PG_URL_MONITOR', 'CLINICAL_FIELD_KEY'];
  const missing = NEED.filter((k) => !process.env[k]);
  // the Tier-1 suites SKIP (exit 0) without their env, and Stryker would read every mutant as surviving or killed by a skip
  if (missing.length) setupError(`refused: the Tier-1 env is incomplete (${missing.join(', ')}); source scripts/dev/env.sh first`);
  let dbName = '';
  try { dbName = decodeURIComponent(new URL(/** @type {string} */ (process.env.PG_URL_OWNER)).pathname.slice(1)); } catch { /* checked below */ }
  if (!dbName.includes('test')) setupError(`refused: PG_URL_OWNER names '${dbName || '?'}', not a test database (a run resets it hundreds of times; use a name containing 'test')`);
  for (const k of p.modules) {
    // L902d: a report left by an EARLIER run must never be scored as this run's (a failed run writes nothing)
    fs.rmSync(path.join(ROOT, 'reports', 'mutation', `${k}.json`), { force: true });
    // one module at a time; MUTATION_NO_REPORT keeps the tracked docs/demo/stryker-report.md untouched
    try { execFileSync(process.execPath, [path.join(ROOT, 'tools', 'mutation-run.mjs'), k], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, MUTATION_NO_REPORT: '1' } }); }
    catch { /* below baseline per the working tree's file, or failed: judged again below against the merge-base */ }
    const rep = path.join(ROOT, 'reports', 'mutation', `${k}.json`);
    if (!fs.existsSync(rep)) { console.log(`  ${k}: no report written (the run failed)`); runOk = false; continue; }
    const s = score(JSON.parse(fs.readFileSync(rep, 'utf8')));
    const b = baselines[k]?.score;
    if (s.infra) { console.log(`  ${k}: ${s.infra} "kill(s)" were infrastructure crashes, not caught bugs`); runOk = false; }
    if (s.score === null) { console.log(`  ${k}: no valid mutants`); runOk = false; }
    else if (typeof b === 'number' && s.score < b) { console.log(`  ${k}: ${s.score}% is BELOW the merge-base baseline ${b}%`); runOk = false; }
  }
}
const code = verdict(p, { runOk, unrated });
console.log(`mutation-changed: ${summary(p, code)}`);
process.exit(code);
