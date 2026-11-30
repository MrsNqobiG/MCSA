#!/usr/bin/env node
/**
 * alloy-check — L83: runs the Alloy 6 model of the crisis ticket (docs/safety/models/crisis-ticket-gen.als,
 * generated from config/crisis-ticket-lifecycle.v0.json by tools/gen-alloy.mjs) with the Alloy 6.2.0 command line,
 * and FAILS unless every `check` finds no counterexample (UNSAT) and every `run` finds a behaviour (SAT — the
 * model is not vacuous). Output it does not recognise is a failure, printed raw: this wrapper never guesses.
 *
 * Usage: node tools/alloy-check.mjs <path/to/org.alloytools.alloy.dist-6.2.0.jar>
 * CI downloads the jar from Maven Central and checks it against a pinned SHA-256 before running this (ci.yml).
 * Bounded: Alloy explores every behaviour up to the scopes in the model, not beyond — reported as such.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const MODEL = path.join(ROOT, 'docs', 'safety', 'models', 'crisis-ticket-gen.als');
const jar = process.argv[2];
if (!jar || !fs.existsSync(jar)) { console.error('usage: node tools/alloy-check.mjs <alloy jar>'); process.exit(2); }

const source = fs.readFileSync(MODEL, 'utf8');
// L391: a command may span lines (a run's body); [^\n]* missed claimThenLapseThenReclaim, so it was never checked
const declared = [...source.matchAll(/^(check|run)\s+(\w+)[\s\S]*?\bexpect\s+([01])/gm)].map((m) => ({ kind: m[1], name: m[2], expect: Number(m[3]) }));
const written = (source.match(/^(check|run)\s+\w+/gm) ?? []).length;
if (declared.length !== written) { console.log(`FAIL alloy-check — ${written} commands in the model, ${declared.length} with an expect`); process.exit(1); }
if (declared.length < 2) { console.error('FAIL alloy-check — no commands with `expect` found in the model'); process.exit(1); }

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'alloy-'));
const r = spawnSync('java', ['-jar', jar, 'exec', '-f', '-t', 'none', '-o', out, MODEL], { encoding: 'utf8', timeout: 20 * 60 * 1000 });
const text = `${r.stdout ?? ''}\n${r.stderr ?? ''}`;
const fails = [];
const results = [];
for (const c of declared) {
  // the CLI's trace line: "NN. check name   …   UNSAT" or "… n/m SAT"
  const line = text.split('\n').find((l) => new RegExp(`^\\s*\\d+\\.\\s+${c.kind}\\s+${c.name}\\b`).test(l));
  if (!line) { fails.push(`${c.kind} ${c.name}: no result line in Alloy's output`); continue; }
  const verdict = /\bUNSAT\b/.test(line) ? 'UNSAT' : /\bSAT\b/.test(line) ? 'SAT' : null;
  if (!verdict) { fails.push(`${c.kind} ${c.name}: unrecognised result "${line.trim()}"`); continue; }
  const wanted = c.expect === 0 ? 'UNSAT' : 'SAT';
  results.push(`${c.kind.padEnd(5)} ${c.name.padEnd(28)} ${verdict}${verdict === wanted ? '' : `  ← expected ${wanted}`}`);
  if (verdict !== wanted) fails.push(`${c.kind} ${c.name}: ${verdict}, expected ${wanted}${c.kind === 'check' ? ' — Alloy found a COUNTEREXAMPLE (see the output directory)' : ' — the model cannot do this, so it may be vacuous'}`);
}
if (r.status !== 0 && !fails.length) fails.push(`the Alloy CLI exited ${r.status}`);
console.log(results.join('\n'));
if (fails.length) {
  console.log(`FAIL alloy-check\n  ${fails.join('\n  ')}\n--- raw Alloy output ---\n${text.slice(-4000)}`);
  process.exit(1);
}
const checks = declared.filter((c) => c.kind === 'check').length;
console.log(`PASS alloy-check — ${checks} safety properties hold for every behaviour within the model's scopes; ${declared.length - checks} sanity runs show the model is not vacuous (bounded, not a proof for unbounded sizes)`);
