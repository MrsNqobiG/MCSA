#!/usr/bin/env node
/**
 * ratchet — the rule from the resilience addendum (RT1/RT2), enforced: no defect, incident or
 * near-miss closes in the ledger without a named guard — a test, audit or detector that would
 * have caught it. Any ledger entry that records a **DEFECT** or **FINDING** (a bold label, any
 * case, e.g. "**DEFECT:**", "**FINDING (a11y):**", "**DEFECTS FOUND:**"; in ledger/ (L870) also the plain word in
 * capitals, at the start of a line or in the title: 70 old entries wrote it so and were never counted) must carry at least one
 * `GUARD:` line, and every path named in backticks on a GUARD line must exist. A defect with no
 * possible automated guard is written `GUARD: none possible — <reason>` (the operator reviews those); the reason must be
 * there, and a GUARD line quoted inside a ``` block is an example, not a guard (L1013).
 * Prints the counts the honesty report publishes (RT3): entries with defects, entries guarded.
 */
import fs from 'node:fs';
import path from 'node:path';
import { readLedger } from '../../tools/ledger.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const { entries, problems } = readLedger(ROOT); // BUILD_LEDGER.md and ledger/<number>.md
const LABEL = /\*\*[^*\n]*\b(DEFECT|FINDING)S?\b[^*\n]*\*\*/i;
const PLAIN = /^(?:## .*\b(?:DEFECT|FINDING)S?\b|\s*(?:[-*]\s*)?(?:DEFECT|FINDING)S?\b)/m;
const GUARD = /^\s*(?:[-*]\s*)?(?:\*\*)?GUARD(?:\s*\([^)\n]*\))?:(?:\*\*)?\s*(.*)$/gim; // "GUARD:" or "GUARD (note):"

const fails = [...problems];
let withDefect = 0, guarded = 0, nonePossible = 0;
for (const { id, text: e, file } of entries) {
  if (!LABEL.test(e) && !(file.startsWith('ledger/') && PLAIN.test(e))) continue;
  withDefect++;
  const guards = [...e.replace(/^\s*(```|~~~)[\s\S]*?^\s*\1.*$/gm, '').matchAll(GUARD)].map((m) => m[1].trim());
  if (!guards.length) { fails.push(`${id}: records a DEFECT/FINDING but has no GUARD: line`); continue; }
  let ok = true;
  for (const g of guards) {
    if (/^none possible/i.test(g)) {
      if (!/^none possible\s*[—:-]\s*\S+(\s+\S+){2,}/i.test(g)) { fails.push(`${id}: "GUARD: none possible" without a reason in a few words`); ok = false; continue; }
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
