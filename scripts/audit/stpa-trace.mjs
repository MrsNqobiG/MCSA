#!/usr/bin/env node
/**
 * stpa-trace — L82. Reads the unsafe-control-action table in docs/safety/stpa-crisis-path.md (MIT STPA) and
 * FAILS unless every row names either a GUARD — at least one test/audit/tool file that exists — or an OPEN
 * item pointing at an existing proposal/finding file. Same idea as the ratchet (RT1): no hazard sits in the
 * analysis without a named guard or a named open decision. It checks that the files exist, not that they
 * catch everything (that is each guard's own job), and it says so.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const DOC = path.join(ROOT, 'docs', 'safety', 'stpa-crisis-path.md');
if (!fs.existsSync(DOC)) { console.log('FAIL stpa-trace — docs/safety/stpa-crisis-path.md is missing'); process.exit(1); }
const docText = fs.readFileSync(DOC, 'utf8');
const rows = docText.split('\n').filter((l) => /^\|\s*UCA-\d+\s*\|/.test(l));
// L395 (gate CRISIS-5): each row's type is made of letters the legend defines (N, P, T, D, joined by '/'); whether the
// letter is RIGHT for the hazard is the reviewer's judgement, not this script's
const LEGEND = new Set([...docText.matchAll(/^- \*\*([A-Z])\*\* = /gm)].map((m) => m[1]));
if (LEGEND.size < 4) { console.log('FAIL stpa-trace — the UCA type legend did not parse'); process.exit(1); }
const fails = [];
let guarded = 0;
const open = [];
const ids = new Set();
for (const row of rows) {
  const cells = row.split('|').map((c) => c.trim());
  const id = cells[1];
  const last = cells[cells.length - 2] ?? '';
  if (ids.has(id)) fails.push(`${id}: listed twice`);
  const type = (cells[4] ?? '').match(/^([A-Z](?:\/[A-Z])*)(?::|\s|$)/);
  if (!type) fails.push(`${id}: the type cell does not start with a type letter`);
  else for (const t of type[1].split('/')) if (!LEGEND.has(t)) fails.push(`${id}: type ${t} is not in the legend`);
  ids.add(id);
  const paths = (last.match(/[\w./-]+\.(?:ts|mjs|js|json|md)\b/g) ?? []);
  const missing = paths.filter((p) => !fs.existsSync(path.join(ROOT, p)));
  if (/^GUARD:/.test(last)) {
    if (!paths.length) fails.push(`${id}: GUARD names no file`);
    else if (missing.length) fails.push(`${id}: GUARD file(s) missing: ${missing.join(', ')}`);
    else guarded++;
  } else if (/^OPEN:/.test(last)) {
    if (!paths.length || missing.length) fails.push(`${id}: OPEN must point at an existing proposal or finding file`);
    else open.push(`${id} (${paths[0]})`);
  } else {
    fails.push(`${id}: no GUARD: and no OPEN: — every unsafe control action needs one`);
  }
}
if (rows.length < 10) fails.push(`only ${rows.length} unsafe control actions found — the table did not parse`);
if (fails.length) { console.log('FAIL stpa-trace\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`PASS stpa-trace — ${rows.length} unsafe control actions: ${guarded} guarded by existing tests/audits, ${open.length} OPEN with a named decision (${open.join('; ')})`);
