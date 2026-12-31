#!/usr/bin/env node
/**
 * i18n-coverage (operator language addendum v1.3, G5).
 *   - reports coverage per locale, as counts with their denominator;
 *   - FAILS on any translation with no recorded source;
 *   - FAILS on a crisis-surface string that is translated-but-unreviewed and shown WITHOUT
 *     its marker — in the generated language data the app displays, and on the help card;
 *   - FAILS if a string shows other words than the ones supplied, or counts as reviewed without a person and a day;
 *   - FAILS if an incomplete language is not flagged as incomplete (no silent fallback).
 * It checks words it is given; it cannot tell whether a translation is any good. That is
 * a native speaker's job and is listed, not claimed.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const dataPath = path.join(ROOT, 'src', 'lib', 'generated', 'i18n.data.json');
if (!fs.existsSync(dataPath)) { console.error('i18n-coverage FAIL: run `npm run gen` first'); process.exit(1); }
const d = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const card = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'generated', 'crisis-card.html'), 'utf8');
const failures = [];
const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? '') && !Number.isNaN(Date.parse(d)) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;

for (const { id } of d.locales) {
  if (id === 'EN') continue;
  const table = d.strings[id] ?? {};
  const have = d.keys.filter((k) => table[k]);
  const unreviewed = have.filter((k) => table[k].review !== 'REVIEWED');
  console.log(`${id.padEnd(10)} ${have.length} of ${d.keys.length} switchable strings translated; ${unreviewed.length} of ${have.length} unreviewed; ${d.keys.length - have.length} of ${d.keys.length} still English`);
  if (id !== 'EN' && d.a11yKeys) { const a = d.a11yKeys.filter((k) => d.strings[id]?.[k]); console.log(`${''.padEnd(10)} accessible names (A2): ${a.length} of ${d.a11yKeys.length} supplied; ${d.a11yKeys.length - a.length} spoken in English`); }
  if (have.length < d.keys.length && !d.incomplete.includes(id)) failures.push(`${id} has missing strings but is not flagged incomplete (silent fallback)`);
  for (const k of have) {
    const s = table[k];
    if (!s.source) failures.push(`${id}.${k} claims a translation with no recorded source`);
    // L1012: a person reviews, on a day, and the words shown are the words supplied, with the marker until then
    const reviewed = s.review === 'REVIEWED' && Boolean(s.reviewedBy?.trim()) && isDay(s.reviewedOn);
    if (s.review === 'REVIEWED' && !reviewed) failures.push(`${id}.${k} is marked REVIEWED without the name of a person and a real day`);
    const shown = d.crisisKeys.includes(k) && !reviewed ? s.value + d.unreviewedMark : s.value;
    if (s.display !== shown) failures.push(`${id}.${k} shows other words than the ones supplied${shown === s.value ? '' : ', or shows them without the marker'}`);
  }
  // the help card
  const help = table.help;
  if (help) {
    if (!card.includes(help.display)) failures.push(`help card is missing the ${id} line as displayed ("${help.display}")`);
    if (help.review !== 'REVIEWED' && !card.includes(d.unreviewedFootnote)) failures.push('help card shows unreviewed translations without the footnote');
  }
}
if (failures.length) {
  console.error('i18n-coverage FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('i18n-coverage OK');
