#!/usr/bin/env node
/**
 * S6 — verify an audit evidence file (mcsa-audit-evidence/v1) WITHOUT the app or its database.
 * Usage: node tools/verify-evidence.mjs <file.json>   → prints VERIFIED <n> entries, or BROKEN at <chain position> (exit 1).
 *
 * Each entry's hash is recomputed exactly as the database computes it (db/migrations/0002_audit_chain.sql and
 * 0029_audit_chain_seq.sql): sha256(previous hash bytes ‖ UTF-8 of "actor|event_type|meta|at"), with meta and at as
 * the database's own text forms, which the export carries verbatim. Every link is checked: each entry names the hash
 * of the one before it, and the chain positions are consecutive. Node's own crypto, no npm dependency; the check RULES
 * live in src/lib/evidence-check.js and are shared with the admin page's in-browser checker (tests/unit/evidence-check.test.ts
 * holds the two to the same answer). It still runs with no server and no database.
 *
 * What VERIFIED means: no entry in the file was changed, reordered or removed from between its first and last entry
 * since the database chained it, and the file holds as many entries as it says. It does not prove the file covers
 * everything: entries cut from its START or END leave a consistent file (L365, security review F5), so the first and
 * last chain position and hash are printed to compare with the live chain (audit.verify_chain) or another export; an
 * export the app capped says so (PARTIAL). Nor does it cover (an entry the app never managed to write is not in the chain at all), and the
 * first entry's link to what came before is shown, not checked: compare it with a second export that overlaps.
 * Nor does it prove the file came from us: a whole file invented with self-consistent hashes also verifies. Its
 * worth is that it can be checked against the live database (audit.verify_chain) or against another export.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { preCheck, linkCheck, entryText, changed, verified } from '../src/lib/evidence-check.js';

/** @param {any} pack @returns {import('../src/lib/evidence-check.js').EvidenceResult} */
export function verifyEvidence(pack) {
  // L370: the rules are shared with the admin page's in-browser check (src/lib/evidence-check.js); only the hashing differs
  const refused = preCheck(pack);
  if (refused) return refused;
  let prev = null;
  let checked = 0;
  for (const e of pack.entries) {
    const broken = linkCheck(prev, e, checked);
    if (broken) return broken;
    const h = createHash('sha256').update(Buffer.from(String(e.prevHash), 'hex')).update(Buffer.from(entryText(e), 'utf8')).digest('hex');
    if (h !== e.hash) return changed(e, checked);
    prev = e;
    checked++;
  }
  return verified(pack, checked);
}

const self = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop() ?? '\0');
if (self) {
  const file = process.argv[2];
  if (!file) { console.error('usage: node tools/verify-evidence.mjs <file.json>'); process.exit(2); }
  let pack;
  try { pack = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.log(`NOT VERIFIED: the file could not be read as JSON (${e instanceof Error ? e.message.split('\n')[0] : 'unknown error'}).`); process.exit(2); }
  const r = verifyEvidence(pack);
  if (!r.ok && r.brokenAt == null) { console.log(`NOT VERIFIED: ${r.why}.`); process.exit(1); }
  if (r.ok && r.first && r.last) {
    console.log(`VERIFIED ${r.checked} entries${r.truncated ? ' (PARTIAL: the app capped this export; later entries in the range are not in the file)' : ''}: the file is consistent with itself (no entry changed or reordered, none missing between the first and last). Entries cut from its start or end cannot be seen from the file alone, and it does not prove where it came from: compare both ends with the live chain.`);
    console.log(`first: chain position ${r.first.chainSeq}, hash ${r.first.hash}`);
    console.log(`last:  chain position ${r.last.chainSeq}, hash ${r.last.hash}`);
    process.exit(0);
  }
  console.log(`BROKEN at chain position ${r.brokenAt}: ${r.why} (${r.checked} entries verified before it).`);
  process.exit(1);
}
