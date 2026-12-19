#!/usr/bin/env node
/**
 * ratchet — the rule from the resilience addendum (RT1/RT2), enforced: no defect, incident or
 * near-miss closes in the ledger without a named guard — a test, audit or detector that would
 * have caught it. Any ledger entry that records a **DEFECT** or **FINDING** (a bold label, any
 * case, e.g. "**DEFECT:**", "**FINDING (a11y):**", "**DEFECTS FOUND:**") must carry at least one
 * `GUARD:` line, and every path named in backticks on a GUARD line must exist. A defect with no
 * possible automated guard is written `GUARD: none possible — <reason>` (the operator reviews those).
 * Prints the counts the honesty report publishes (RT3): entries with defects, entries guarded.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const ledger = fs.readFileSync(path.join(ROOT, 'BUILD_LEDGER.md'), 'utf8');
// CI-F11/F12 (corrector A, 19 Dec 2026): an entry is any `##` or `###` heading (a `### K5` sub-entry, or a defect
// written under a `###` before the first `## L`, is judged too); an unbolded "DEFECT:" line counts; a GUARD inside a
// code fence does not; and "none possible —" needs a reason after the dash.
const entries = ledger.split(/^(?=#{2,3} \S)/m).filter((e) => /^#{2,3} \S/.test(e));
const LABEL = /\*\*[^*\n]*\b(DEFECT|FINDING)S?\b[^*\n]*\*\*/i;
const PLAIN_LABEL = /^\s*(?:[-*]\s*)?(?:DEFECT|FINDING)S?\b[^\n:]{0,80}:/im; // "DEFECT:", "- DEFECT (product):"
const GUARD = /^\s*(?:[-*]\s*)?(?:\*\*)?GUARD(?:\s*\([^)\n]*\))?:(?:\*\*)?\s*(.*)$/gim; // "GUARD:" or "GUARD (note):"
const unfenced = (t) => t.replace(/^(\s*)(```|~~~)[^\n]*\n[\s\S]*?^\1\2[^\n]*$/gm, '');

const fails = [];
let withDefect = 0, guarded = 0, nonePossible = 0;
for (const e of entries) {
  const id = e.match(/^#{2,3} (\S+(?: [^\n]{0,40})?)/)[1].trim();
  if (!LABEL.test(e) && !PLAIN_LABEL.test(e)) continue;
  withDefect++;
  const guards = [...unfenced(e).matchAll(GUARD)].map((m) => m[1].trim());
  if (!guards.length) { fails.push(`${id}: records a DEFECT/FINDING but has no GUARD: line`); continue; }
  let ok = true;
  for (const g of guards) {
    if (/^none possible\s*—/i.test(g)) {
      if (!/^none possible\s*—\s*\S.{2,}/i.test(g)) { fails.push(`${id}: "GUARD: none possible —" gives no reason`); ok = false; continue; }
      nonePossible++; continue;
    }
    const paths = [...g.matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter((p) => /[\/.]/.test(p) && !/\s/.test(p));
    if (!paths.length) { fails.push(`${id}: GUARD line names no file (backtick a test/audit/detector path, or write "none possible — <reason>")`); ok = false; continue; }
    for (const p of paths) if (!fs.existsSync(path.join(ROOT, p.replace(/:\d+$/, '')))) { fails.push(`${id}: GUARD points at a file that does not exist: ${p}`); ok = false; }
  }
  if (ok) guarded++;
}
console.log(`ratchet: ${entries.length} ledger entries; ${withDefect} record a defect/finding; ${guarded} carry a guard that exists; ${nonePossible} declared "none possible" (operator-reviewed).`);
if (fails.length) { console.error('FAIL ratchet\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('PASS ratchet');
