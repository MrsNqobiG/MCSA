#!/usr/bin/env node
/**
 * i18n-coverage (operator language addendum v1.3, G5).
 *   - reports coverage per locale, as counts with their denominator;
 *   - FAILS on any translation with no recorded source;
 *   - FAILS on a crisis-surface string that is translated-but-unreviewed and shown WITHOUT
 *     its marker — in the generated language data the app displays, and on the help card;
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
    // CI-N6 (corrector A, 19 Dec 2026): "REVIEWED" counts only with a named reviewer and a real date (the rule
    // tools/gen-i18n.mjs:35 applies to the config, now checked on the generated data the app actually displays).
    const reviewed = s.review === 'REVIEWED' && typeof s.reviewedBy === 'string' && s.reviewedBy.trim() !== '' &&
      typeof s.reviewedOn === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s.reviewedOn) && !Number.isNaN(Date.parse(s.reviewedOn));
    if (s.review === 'REVIEWED' && !reviewed) failures.push(`${id}.${k} is marked REVIEWED with no reviewedBy / reviewedOn (only a named person reviews)`);
    const crisisUnreviewed = d.crisisKeys.includes(k) && !reviewed;
    // CI-N5: the displayed crisis line must be EXACTLY the supplied words (+ the marker while unreviewed); a different
    // sentence carrying the marker is not the translation anyone supplied.
    if (crisisUnreviewed && !String(s.display ?? '').endsWith(d.unreviewedMark)) failures.push(`${id}.${k} is an unreviewed CRISIS string displayed without its marker`);
    else if (crisisUnreviewed && s.display !== s.value + d.unreviewedMark) failures.push(`${id}.${k}: the displayed CRISIS string is not the supplied words + marker`);
    if (!crisisUnreviewed && d.crisisKeys.includes(k) && s.display !== s.value) failures.push(`${id}.${k} is reviewed but its display is not exactly the supplied words`);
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
