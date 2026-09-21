#!/usr/bin/env node
/**
 * crisis-override — the label-correction path can NEVER change a helpline number
 * (operator addendum CRISIS_LABEL v1, C1).
 *   1. the real override file touches only `name` / `what`, and every entry has provenance;
 *   2. the generator, fed an override that touches `number` (and one that touches `href`),
 *      exits non-zero and writes nothing;
 *   3. the generated card carries every override's value and no overridden old label.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const GEN = path.join(ROOT, 'tools', 'gen-crisis-card.mjs');
const REAL = path.join(ROOT, 'docs', 'extracted', 'overrides', 'crisis-lines.override.json');
const CARD = path.join(ROOT, 'src', 'lib', 'generated', 'crisis-card.html');
const failures = [];

const real = JSON.parse(fs.readFileSync(REAL, 'utf8')).overrides;
for (const o of real) {
  if (!['name', 'what'].includes(o.field)) failures.push(`real override touches "${o.field}"`);
  for (const k of ['source', 'verifiedOn', 'verifiedBy']) if (!o[k]) failures.push(`real override for ${o.match?.href} lacks ${k}`);
}

const before = fs.existsSync(CARD) ? fs.readFileSync(CARD, 'utf8') : null;
for (const field of ['number', 'href']) {
  const tmp = path.join(os.tmpdir(), `mcsa-bad-override-${field}-${process.pid}.json`);
  fs.writeFileSync(tmp, JSON.stringify({ overrides: [{ match: { href: real[0].match.href }, field, value: 'x', source: 's', verifiedOn: 'd', verifiedBy: 'b' }] }));
  const run = spawnSync(process.execPath, [GEN], { env: { ...process.env, CRISIS_OVERRIDES_PATH: tmp }, encoding: 'utf8' });
  fs.unlinkSync(tmp);
  if (run.status === 0) failures.push(`generator ACCEPTED an override touching "${field}" (must exit non-zero)`);
}
if (before !== null && fs.readFileSync(CARD, 'utf8') !== before) failures.push('a refused override still changed the generated card');

// regenerate for real and check the words landed
const ok = spawnSync(process.execPath, [GEN], { encoding: 'utf8' });
if (ok.status !== 0) failures.push('generator failed with the real override file: ' + ok.stderr.slice(0, 200));
const card = fs.readFileSync(CARD, 'utf8');
const extracted = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'crisis-lines.json'), 'utf8'));
for (const o of real) {
  if (!card.includes(o.value)) failures.push(`card is missing the corrected ${o.field}: "${o.value}"`);
  const old = extracted.find((l) => l.href === o.match.href)?.[o.field];
  if (o.field === 'name' && old && card.includes(`>${old}<`)) failures.push(`card still shows the old label "${old}"`);
}

if (failures.length) {
  console.error('crisis-override FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log(`crisis-override OK (${real.length} label corrections applied; number/href overrides refused)`);
