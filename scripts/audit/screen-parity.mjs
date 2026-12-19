#!/usr/bin/env node
/**
 * screen-parity (CLAUDE.md §6): every reconciled mock-up screen key has (1) a route — its stateId is
 * deep-linkable through the converted mock-up's own INDEX, (2) a test that visits it, (3) a ledger
 * entry naming it. Ground truth: docs/extracted/screen-index.json. Route or test missing = FAIL.
 * A missing ledger mention is reported (it means the screen is still the design's demo state) — that
 * is a fact for the honesty report, not a build failure.
 *
 * CI-N3/N4 (corrector A, 19 Dec 2026): an empty or short screen list is never a pass (CLAUDE.md §3 reconciles 40
 * labelled blocks; tools/extract-mockup.mjs emits them); and a screen named only in a COMMENT is not visited — comments
 * are removed from the e2e text (quote-aware) before any match.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const index = JSON.parse(read('docs/extracted/screen-index.json'));
const logic = read('src/lib/mockup/logic.js');
const routeIds = new Set([...logic.matchAll(/\[['"]([A-Z]\d+[a-z]?)['"],\s*['"]([a-zA-Z0-9]+)['"],/g)].map((m) => m[2]));
/** Remove line and block comments, leaving strings (', ", `) intact. */
function stripComments(t) {
  let out = '', q = null;
  for (let i = 0; i < t.length; i++) {
    const c = t[i], n = t[i + 1];
    if (q) { out += c; if (c === '\\') { out += n ?? ''; i++; } else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; out += c; continue; }
    if (c === '/' && n === '/') { while (i < t.length && t[i] !== '\n') i++; out += '\n'; continue; }
    if (c === '/' && n === '*') { const e = t.indexOf('*/', i + 2); i = e < 0 ? t.length : e + 1; out += ' '; continue; }
    out += c;
  }
  return out;
}
const tests = fs.readdirSync(path.join(ROOT, 'tests', 'e2e')).map((f) => stripComments(read('tests/e2e/' + f))).join('\n');
const EXPECTED_SCREENS = 40; // CLAUDE.md §3: the 40 labelled markup blocks (docs/extracted/screen-index.json)
const ledger = read('BUILD_LEDGER.md');
const overlays = new Set(['checkin', 'sticker']);

const rows = [], fails = [];
if (!Array.isArray(index.screens) || index.screens.length !== EXPECTED_SCREENS)
  fails.push(`screen index lists ${Array.isArray(index.screens) ? index.screens.length : 'no'} screens; CLAUDE.md §3 reconciles ${EXPECTED_SCREENS} (an empty or short list is never a pass)`);
let wired = 0;
for (const s of index.screens ?? []) {
  const id = s.stateId;
  const markupOnly = !id; // A21 DM locked = dmUnlocked=false variant of A20
  const route = markupOnly ? tests.includes('dm=locked') : routeIds.has(id);
  const tested = markupOnly ? tests.includes('dm=locked') : overlays.has(id) ? tests.includes(`overlay=${id}`) : new RegExp("['\"]" + id + "['\"]|screen=" + id + "\\b").test(tests);
  const inLedger = new RegExp(`\\b${s.code}\\b`).test(ledger);
  if (inLedger) wired++;
  if (!route) fails.push(`${s.code}: no route`);
  if (!tested) fails.push(`${s.code}: no e2e test visits it`);
  rows.push(`${s.code.padEnd(4)} ${(id ?? '(markup-only)').padEnd(14)} route ${route ? 'yes' : 'NO '}  test ${tested ? 'yes' : 'NO '}  ledger ${inLedger ? 'yes' : 'no '}`);
}
console.log(rows.join('\n'));
console.log(`\n${(index.screens ?? []).length} reconciled screens: route ${(index.screens ?? []).length - fails.filter((f) => f.includes('route')).length}, tested ${(index.screens ?? []).length - fails.filter((f) => f.includes('test')).length}, named in the ledger ${wired} (the rest are still the design's demo state).`);
if (fails.length) { console.error('FAIL screen-parity\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('PASS screen-parity');
