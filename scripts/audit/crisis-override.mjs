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
  // L132 (S-153): a withdrawal removes one row after a recorded failed check by a person; it never changes a number
  if (o.withdraw === true) {
    if ('field' in o || 'value' in o) failures.push(`withdrawal of ${o.match?.href} also carries a field/value — a withdrawal changes nothing but whether the row is shown`);
    for (const k of ['failedCheckBy', 'failedCheckOn', 'source', 'reason']) if (!o[k]) failures.push(`withdrawal of ${o.match?.href} lacks ${k}`);
    continue;
  }
  if (!['name', 'what'].includes(o.field)) failures.push(`real override touches "${o.field}"`);
  for (const k of ['source', 'verifiedOn', 'verifiedBy']) if (!o[k]) failures.push(`real override for ${o.match?.href} lacks ${k}`);
}

const labels = real.filter((o) => o.withdraw !== true);
const childEnv = (extra = {}) => { const e = { ...process.env }; delete e.CRISIS_OUT_DIR; return { ...e, ...extra }; }; // never inherit an output dir; set it only on purpose
const before = fs.existsSync(CARD) ? fs.readFileSync(CARD, 'utf8') : null;
// L304: every row an override reaches (the GBV row included, now that it can be overridden), and words that smuggle a
// number or markup into the card, must all be refused
const bad = [];
for (const href of [...new Set(labels.map((o) => o.match.href))]) {
  for (const field of ['number', 'href']) bad.push({ href, field, value: 'x', why: `touching "${field}"` });
  bad.push({ href, field: 'what', value: 'Call 12345 instead.', why: 'a number written into the words' });
  bad.push({ href, field: 'what', value: 'Call ' + '1.2.3.4.5' + ' instead.', why: 'a number written into the words with dots' }); // CI-R2
  bad.push({ href, field: 'what', value: 'Call (1)2/34-5 instead.', why: 'a number written into the words with mixed separators' });
  bad.push({ href, field: 'name', value: '<b>Line</b>', why: 'markup in the words' });
}
for (const b of bad) {
  const tmp = path.join(os.tmpdir(), `mcsa-bad-override-${process.pid}.json`);
  fs.writeFileSync(tmp, JSON.stringify({ overrides: [{ match: { href: b.href }, field: b.field, value: b.value, source: 's', verifiedOn: 'd', verifiedBy: 'b' }] }));
  const run = spawnSync(process.execPath, [GEN], { env: childEnv({ CRISIS_OVERRIDES_PATH: tmp }), encoding: 'utf8' });
  fs.unlinkSync(tmp);
  if (run.status === 0) failures.push(`generator ACCEPTED an override ${b.why} for ${b.href} (must exit non-zero)`);
}
if (before !== null && fs.readFileSync(CARD, 'utf8') !== before) failures.push('a refused override still changed the generated card');

// regenerate for real and check the words landed
// L132: a withdrawal (into a temporary directory) removes exactly its row and nothing else
{
  const extracted = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'crisis-lines.json'), 'utf8'));
  const pick = extracted.find((l) => l.href.startsWith('tel:') && !real.some((o) => o.withdraw === true && o.match.href === l.href));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-withdraw-audit-'));
  const tmp = path.join(dir, 'o.json');
  fs.writeFileSync(tmp, JSON.stringify({ overrides: [...real, { match: { href: pick.href }, withdraw: true, failedCheckBy: 'audit', failedCheckOn: '2026-01-01', source: 'audit fixture', reason: 'audit' }] }));
  const w = spawnSync(process.execPath, [GEN], { env: childEnv({ CRISIS_OVERRIDES_PATH: tmp, CRISIS_OUT_DIR: path.join(dir, 'out') }), encoding: 'utf8' });
  const wpath = path.join(dir, 'out', 'src', 'lib', 'generated', 'crisis-card.html');
  const wcard = w.status === 0 && fs.existsSync(wpath) ? fs.readFileSync(wpath, 'utf8') : '';
  if (w.status === 0 && !wcard) failures.push('the withdrawal check wrote no card into its temporary directory (CRISIS_OUT_DIR not honoured)');
  if (w.status !== 0) failures.push('a valid withdrawal was refused: ' + (w.stderr || '').slice(0, 200));
  else if (wcard) {
    if (wcard.includes(`href="${pick.href}"`)) failures.push('a withdrawn row is still on the card');
    for (const l of extracted) if (l.href !== pick.href && !real.some((o) => o.withdraw === true && o.match.href === l.href) && !wcard.includes(`href="${l.href}"`)) failures.push(`a withdrawal removed another row too: ${l.href}`);
  }
  fs.rmSync(dir, { recursive: true, force: true });
  // L132 near-miss: a first draft of this check dropped CRISIS_OUT_DIR and wrote the test withdrawal to the REAL card
  if (before !== null && fs.readFileSync(CARD, 'utf8') !== before) failures.push('the withdrawal check wrote to the real card (CRISIS_OUT_DIR not honoured)');
}

const ok = spawnSync(process.execPath, [GEN], { env: childEnv(), encoding: 'utf8' });
if (ok.status !== 0) failures.push('generator failed with the real override file: ' + ok.stderr.slice(0, 200));
const card = fs.readFileSync(CARD, 'utf8');
const extracted = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'crisis-lines.json'), 'utf8'));
for (const o of labels) {
  if (!card.includes(o.value)) failures.push(`card is missing the corrected ${o.field}: "${o.value}"`);
  const old = extracted.find((l) => l.href === o.match.href)?.[o.field];
  if (o.field === 'name' && old && card.includes(`>${old}<`)) failures.push(`card still shows the old label "${old}"`);
}

if (failures.length) {
  console.error('crisis-override FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log(`crisis-override OK (${labels.length} label corrections applied, ${real.length - labels.length} withdrawal(s); number/href overrides refused; a withdrawal removes exactly its row)`);
