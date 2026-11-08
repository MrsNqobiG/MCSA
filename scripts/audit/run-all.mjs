#!/usr/bin/env node
/**
 * run-all — every audit, standalone-capable, aggregated honestly:
 * PASS / FAIL / SKIP(2) — a SKIP is surfaced, never counted as green.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const AUDITS = ['crisis-override', 'i18n-coverage', 'secret-scan', 'token-diff', 'no-raw-html', 'log-scan', 'bundle-budget', 'monitor-boundary', 'extraction-accuracy', 'screen-parity', 'two-queues', 'staff-authz', 'ratchet', 'prefs-local', 'handover-drift', 'ci-pins', 'store-isolation', 'db-grants', 'ai-boundary', 'stpa-trace', 'plan-tracker', 'no-typed-numbers', 'type-ratchet'];

const results = [];
for (const name of AUDITS) {
  const r = spawnSync(process.execPath, [path.join(HERE, `${name}.mjs`)], { stdio: 'inherit' });
  results.push([name, r.status === 0 ? 'PASS' : r.status === 2 ? 'SKIP' : 'FAIL']);
}
console.log('\n=== audit summary ===');
for (const [n, s] of results) console.log(`${s.padEnd(5)} ${n}`);
const fails = results.filter(([, s]) => s === 'FAIL').length;
const skips = results.filter(([, s]) => s === 'SKIP').length;
if (skips) console.log(`${skips} SKIPPED — those audits did NOT run; do not report them as green.`);
process.exit(fails ? 1 : 0);
