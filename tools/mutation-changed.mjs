#!/usr/bin/env node
/**
 * mutation-changed — workflow v2 §5 (L902, L902b): mutation-test the source files a unit changed, using the curated
 * module → tests map in tools/mutation-modules.mjs and tools/mutation-run.mjs (StrykerJS, command runner).
 *
 * Usage:
 *   node tools/mutation-changed.mjs --base <ref>             run (the unit's first commit's parent, e.g. abc123~1)
 *   node tools/mutation-changed.mjs --base <ref> --dry-run   print the plan only, run nothing (exit 0)
 * --base is REQUIRED (L902b): a default like origin/<branch> silently tests nothing once the unit is pushed.
 * Counts commits since merge-base(<ref>, HEAD), uncommitted edits and new untracked files; deleted files are ignored.
 * Needs the same database env as the Tier-1 suite (mutation-run.mjs runs them per mutant).
 *
 * Exit codes (tools/mutation-modules.mjs verdict()):
 *   0  every changed source file was mutation-tested against a measured baseline, none below it; or no source changed
 *   1  a module scored below its baseline, or its run failed
 *   3  NOT PROVEN: a changed source file has no module, or a module has no measured baseline yet (UNRATED)
 * Honest limit: a module's score is module-wide. Passing does not prove that the changed lines' own mutants were killed.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { MODULES, plan, collectChanged, verdict } from './mutation-modules.mjs';

const argv = process.argv.slice(2);
const bi = argv.indexOf('--base');
const base = bi >= 0 ? argv[bi + 1] : undefined;
if (!base || base.startsWith('--')) { console.error('usage: node tools/mutation-changed.mjs --base <ref> [--dry-run]'); process.exit(2); }

const git = (/** @type {string[]} */ args) => execFileSync('git', args, { encoding: 'utf8' });
const { mergeBase, changed } = collectChanged(git, base);
const head = git(['rev-parse', 'HEAD']).trim();
const p = plan(changed, MODULES);
console.log(`mutation-changed: base ${base} (${mergeBase.slice(0, 7)}..${head.slice(0, 7)}, plus uncommitted and untracked); ${changed.length} changed path(s); modules to run: ${p.modules.join(', ') || 'none'}`);
if (!p.sawSrc) console.log('  no source file changed: nothing to mutation-test');
for (const f of p.untested) console.log(`  NOT mutation-tested (no module in tools/mutation-modules.mjs): ${f}`);

/** @type {Record<string, { score?: number | null }>} */
const baselines = JSON.parse(fs.readFileSync('config/mutation-baseline.v0.json', 'utf8')).modules ?? {};
const unrated = p.modules.filter((k) => typeof baselines[k]?.score !== 'number');
for (const k of unrated) console.log(`  UNRATED (no measured baseline yet, so a run measures but cannot pass): ${k}`);
if (argv.includes('--dry-run')) process.exit(0);

let runOk = true;
for (const k of p.modules) {
  // one module at a time; MUTATION_NO_REPORT keeps the tracked docs/demo/stryker-report.md untouched
  try { execFileSync(process.execPath, ['tools/mutation-run.mjs', k], { stdio: 'inherit', env: { ...process.env, MUTATION_NO_REPORT: '1' } }); }
  catch { runOk = false; }
}
const code = verdict(p, { runOk, unrated });
console.log(`mutation-changed: ${code === 0 ? 'PROVEN' : code === 1 ? 'BELOW BASELINE or run failed' : 'NOT PROVEN (untested or unrated, listed above)'} (exit ${code})`);
process.exit(code);
