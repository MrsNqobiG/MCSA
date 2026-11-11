#!/usr/bin/env node
/**
 * S6 — verify an audit evidence file (mcsa-audit-evidence/v1) WITHOUT the app or its database.
 * Usage: node tools/verify-evidence.mjs <file.json>   → prints VERIFIED <n> entries, or BROKEN at <chain position> (exit 1).
 *
 * Each entry's hash is recomputed exactly as the database computes it (db/migrations/0002_audit_chain.sql and
 * 0029_audit_chain_seq.sql): sha256(previous hash bytes ‖ UTF-8 of "actor|event_type|meta|at"), with meta and at as
 * the database's own text forms, which the export carries verbatim. Every link is checked: each entry names the hash
 * of the one before it, and the chain positions are consecutive. Node's own crypto; no dependency.
 *
 * What VERIFIED means: no entry in the file was changed, removed or reordered since the database chained it. It does
 * not prove the file covers everything (an entry the app never managed to write is not in the chain at all), and the
 * first entry's link to what came before is shown, not checked: compare it with a second export that overlaps.
 * Nor does it prove the file came from us: a whole file invented with self-consistent hashes also verifies. Its
 * worth is that it can be checked against the live database (audit.verify_chain) or against another export.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';

/** @param {any} pack @returns {{ ok: boolean, checked: number, brokenAt: number | null, why?: string }} */
export function verifyEvidence(pack) {
  if (!pack || pack.format !== 'mcsa-audit-evidence/v1' || !Array.isArray(pack.entries)) return { ok: false, checked: 0, brokenAt: null, why: 'not an mcsa-audit-evidence/v1 file' };
  if (pack.entries.length === 0) return { ok: false, checked: 0, brokenAt: null, why: 'the file holds no entries, so there is nothing to verify' };
  let prev = null;
  let checked = 0;
  for (const e of pack.entries) {
    const at = e.chainSeq;
    if (prev) {
      if (e.prevHash !== prev.hash) return { ok: false, checked, brokenAt: at, why: 'this entry does not name the hash of the entry before it' };
      if (Number(e.chainSeq) !== Number(prev.chainSeq) + 1) return { ok: false, checked, brokenAt: at, why: 'a chain position is missing or out of order' };
    }
    const h = createHash('sha256')
      .update(Buffer.from(String(e.prevHash), 'hex'))
      .update(Buffer.from(`${e.actor}|${e.eventType}|${e.meta}|${e.at}`, 'utf8'))
      .digest('hex');
    if (h !== e.hash) return { ok: false, checked, brokenAt: at, why: 'this entry was changed after it was chained' };
    prev = e;
    checked++;
  }
  return { ok: true, checked, brokenAt: null };
}

const self = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop() ?? '\0');
if (self) {
  const file = process.argv[2];
  if (!file) { console.error('usage: node tools/verify-evidence.mjs <file.json>'); process.exit(2); }
  let pack;
  try { pack = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.log(`NOT VERIFIED: the file could not be read as JSON (${e instanceof Error ? e.message.split('\n')[0] : 'unknown error'}).`); process.exit(2); }
  const r = verifyEvidence(pack);
  if (!r.ok && r.brokenAt == null) { console.log(`NOT VERIFIED: ${r.why}.`); process.exit(1); }
  if (r.ok) { console.log(`VERIFIED ${r.checked} entries: the file is consistent with itself (no entry changed, removed or reordered since chaining). This does not prove where it came from: check the first and last hash against the live chain.`); process.exit(0); }
  console.log(`BROKEN at chain position ${r.brokenAt}: ${r.why} (${r.checked} entries verified before it).`);
  process.exit(1);
}
