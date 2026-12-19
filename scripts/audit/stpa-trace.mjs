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
const rows = fs.readFileSync(DOC, 'utf8').split('\n').filter((l) => /^\|\s*UCA-\d+\s*\|/.test(l));
const fails = [];
let guarded = 0;
const open = [];
const ids = new Set();
for (const row of rows) {
  const cells = row.split('|').map((c) => c.trim());
  const id = cells[1];
  const last = cells[cells.length - 2] ?? '';
  if (ids.has(id)) fails.push(`${id}: listed twice`);
  ids.add(id);
  const paths = (last.match(/[\w./-]+\.(?:ts|mjs|js|json|md)\b/g) ?? []);
  const missing = paths.filter((p) => !fs.existsSync(path.join(ROOT, p)));
  if (/^GUARD:/.test(last)) {
    if (!paths.length) fails.push(`${id}: GUARD names no file`);
    else if (missing.length) fails.push(`${id}: GUARD file(s) missing: ${missing.join(', ')}`);
    // CI-R2 (corrector A, 19 Dec 2026): a hazard cannot be guarded by the table that lists it, and a guard must be a
    // check that runs (a test, an audit or a tool), not only a document.
    else if (paths.includes('docs/safety/stpa-crisis-path.md')) fails.push(`${id}: GUARD names the STPA document itself — a hazard cannot be guarded by the table that lists it`);
    else if (!paths.some((p) => /^(tests|scripts|tools)\//.test(p))) fails.push(`${id}: GUARD names no test, audit or tool (tests/, scripts/, tools/) — only ${paths.join(', ')}`);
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
