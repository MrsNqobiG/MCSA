#!/usr/bin/env node
/**
 * dead-code — K2 (operator 16 Dec: "Yes, all six" free tools; "remove anything that's not actually helping us").
 * Runs Knip (knip.json) and counts each kind of finding — unused files, dependencies, exports, types, duplicates,
 * unlisted packages — against config/dead-code-baseline.json. Each count may only go DOWN: new dead code fails, and a
 * drop is reported so the baseline is lowered in the same loop. Static: Knip follows imports; a file loaded only by
 * name at run time would look unused — list it in knip.json with a reason rather than deleting it.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const BASE = path.join(ROOT, 'config', 'dead-code-baseline.json');
const bin = path.join(ROOT, 'node_modules', 'knip', 'bin', 'knip.js');
const r = spawnSync(process.execPath, [bin, '--reporter', 'json', '--no-exit-code'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
let report;
try { report = JSON.parse(r.stdout); } catch { console.log('FAIL dead-code — Knip gave no JSON\n' + (r.stderr || r.stdout || '').slice(-800)); process.exit(1); }

const KINDS = ['files', 'dependencies', 'devDependencies', 'unlisted', 'binaries', 'unresolved', 'exports', 'types', 'duplicates'];
const counts = Object.fromEntries(KINDS.map((k) => [k, 0]));
const where = Object.fromEntries(KINDS.map((k) => [k, []]));
const unused = new Set((report.files ?? []).map((f) => f.name ?? f));
for (const issue of report.issues ?? []) {
  for (const f of issue.files ?? []) unused.add(f.name ?? f); // L1014: Knip 6 lists an unused file here; nobody read it, so every one passed
  for (const k of KINDS) {
    if (k === 'files') continue;
    const v = issue[k];
    const n = Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0;
    if (n) { counts[k] += n; where[k].push(`${issue.file}: ${(Array.isArray(v) ? v : Object.values(v)).map((x) => x.name ?? x).join(', ')}`); }
  }
}
counts.files = unused.size;
where.files = [...unused];

if (process.argv.includes('--write-baseline')) {
  fs.writeFileSync(BASE, JSON.stringify({ note: 'Knip counts; each may only go down (scripts/audit/dead-code.mjs)', counts }, null, 2) + '\n');
  console.log('dead-code: baseline written', JSON.stringify(counts));
  process.exit(0);
}
const base = JSON.parse(fs.readFileSync(BASE, 'utf8')).counts;
const up = KINDS.filter((k) => counts[k] > (base[k] ?? 0));
const down = KINDS.filter((k) => counts[k] < (base[k] ?? 0));
if (up.length) {
  console.log('FAIL dead-code — new dead code:');
  for (const k of up) console.log(`  ${k}: ${base[k] ?? 0} → ${counts[k]}\n    ${where[k].join('\n    ')}`);
  process.exit(1);
}
console.log(`PASS dead-code — ${KINDS.map((k) => `${k} ${counts[k]}`).join(', ')}${down.length ? `; DOWN in ${down.join(', ')}: lower config/dead-code-baseline.json` : ''}`);
