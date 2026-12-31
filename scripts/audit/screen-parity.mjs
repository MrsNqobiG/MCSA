#!/usr/bin/env node
/**
 * screen-parity (CLAUDE.md §6): every reconciled mock-up screen key has (1) a route — its stateId is
 * deep-linkable through the converted mock-up's own INDEX, (2) a test that visits it, (3) a ledger
 * entry naming it. Ground truth: docs/extracted/screen-index.json. Route or test missing = FAIL.
 * L1014: the list must hold its 40 screens, and a comment is not a visit.
 * A missing ledger mention is reported (it means the screen is still the design's demo state) — that
 * is a fact for the honesty report, not a build failure.
 */
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { readLedger } from '../../tools/ledger.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const code = (t) => ts.transpileModule(t, { compilerOptions: { removeComments: true, target: ts.ScriptTarget.ESNext } }).outputText;
const SCREENS = 40; // CLAUDE.md §3: the labelled blocks of the mock-up
const index = JSON.parse(read('docs/extracted/screen-index.json'));
const logic = read('src/lib/mockup/logic.js');
const routeIds = new Set([...logic.matchAll(/\[['"]([A-Z]\d+[a-z]?)['"],\s*['"]([a-zA-Z0-9]+)['"],/g)].map((m) => m[2]));
const tests = fs.readdirSync(path.join(ROOT, 'tests', 'e2e')).map((f) => code(read('tests/e2e/' + f))).join('\n');
const ledger = readLedger(ROOT).entries.map((e) => e.text).join('\n');
const overlays = new Set(['checkin', 'sticker']);

const rows = [], fails = [];
let wired = 0;
if (index.screens?.length !== SCREENS) fails.push(`the list holds ${index.screens?.length ?? 'no'} screens, not ${SCREENS}: a shorter list is not a pass`);
for (const s of index.screens) {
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
console.log(`\n${index.screens.length} reconciled screens: route ${index.screens.length - fails.filter((f) => f.includes('route')).length}, tested ${index.screens.length - fails.filter((f) => f.includes('test')).length}, named in the ledger ${wired} (the rest are still the design's demo state).`);
if (fails.length) { console.error('FAIL screen-parity\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('PASS screen-parity');
