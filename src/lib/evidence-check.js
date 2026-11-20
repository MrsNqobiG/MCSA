/**
 * S6 / L370 — the rules for checking an audit evidence file (mcsa-audit-evidence/v1), shared by the command-line tool
 * (tools/verify-evidence.mjs, Node's own crypto) and the admin's "Check an evidence file" page (the browser's own Web
 * Crypto; the file never leaves the admin's computer). Plain JavaScript, no dependency, no hashing of its own: each
 * caller hashes with its platform's SHA-256 (CLAUDE.md §4, never our own crypto). The two loops are held to the same
 * answers by tests/unit/evidence-check.test.ts.
 *
 * Each entry's hash is sha256(previous hash bytes ‖ UTF-8 of "actor|event_type|meta|at"), exactly as the database
 * computes it (db/migrations/0002, 0029, 0038). VERIFIED means: no entry changed or reordered, none missing between the
 * first and last, and the file holds as many entries as it says. It cannot show entries cut from its start or end, and
 * it does not prove where the file came from: compare both ends with the live chain.
 */

/** @typedef {{ ok: boolean, checked: number, brokenAt: number | string | null, why?: string, truncated?: boolean, first?: { chainSeq: string, hash: string }, last?: { chainSeq: string, hash: string } }} EvidenceResult */

/** The checks before any hashing. @param {any} pack @returns {EvidenceResult | null} a refusal, or null to go on */
export function preCheck(pack) {
  if (!pack || pack.format !== 'mcsa-audit-evidence/v1' || !Array.isArray(pack.entries)) return { ok: false, checked: 0, brokenAt: null, why: 'not an mcsa-audit-evidence/v1 file' };
  if (pack.entries.length === 0) return { ok: false, checked: 0, brokenAt: null, why: 'the file holds no entries, so there is nothing to verify' };
  // L365: the stated count must match the entries, so cutting entries means editing the count too
  if (typeof pack.count !== 'number' || pack.count !== pack.entries.length) return { ok: false, checked: 0, brokenAt: null, why: `the stated count (${pack.count ?? 'none'}) does not match the ${pack.entries.length} entries in the file: entries were cut or added` };
  return null;
}

/** The link from the entry before. @param {any} prev @param {any} e @param {number} checked @returns {EvidenceResult | null} */
export function linkCheck(prev, e, checked) {
  if (!prev) return null;
  if (e.prevHash !== prev.hash) return { ok: false, checked, brokenAt: e.chainSeq, why: 'this entry does not name the hash of the entry before it' };
  if (Number(e.chainSeq) !== Number(prev.chainSeq) + 1) return { ok: false, checked, brokenAt: e.chainSeq, why: 'a chain position is missing or out of order' };
  return null;
}

/** The text hashed after the previous hash's bytes. @param {any} e @returns {string} */
export const entryText = (e) => `${e.actor}|${e.eventType}|${e.meta}|${e.at}`;

/** @param {any} e @param {number} checked @returns {EvidenceResult} */
export const changed = (e, checked) => ({ ok: false, checked, brokenAt: e.chainSeq, why: 'this entry was changed after it was chained' });

/** @param {any} pack @param {number} checked @returns {EvidenceResult} */
export function verified(pack, checked) {
  const end = (/** @type {any} */ e) => ({ chainSeq: String(e.chainSeq), hash: String(e.hash) });
  return { ok: true, checked, brokenAt: null, truncated: pack.truncated === true, first: end(pack.entries[0]), last: end(pack.entries[pack.entries.length - 1]) };
}

/** Hex to bytes; a malformed hex string gives bytes that will not match, never an exception. @param {string} hex */
export function hexBytes(hex) {
  const s = String(hex);
  const out = new Uint8Array(Math.floor(s.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16) || 0;
  return out;
}

/**
 * The browser's check: Web Crypto's SHA-256 (async). The same rules, in the same order, as the command line's.
 * @param {any} pack @param {SubtleCrypto} subtle @returns {Promise<EvidenceResult>}
 */
export async function checkEvidenceInBrowser(pack, subtle) {
  const refused = preCheck(pack);
  if (refused) return refused;
  const enc = new TextEncoder();
  let prev = null;
  let checked = 0;
  for (const e of pack.entries) {
    const broken = linkCheck(prev, e, checked);
    if (broken) return broken;
    const a = hexBytes(e.prevHash), b = enc.encode(entryText(e));
    const buf = new Uint8Array(a.length + b.length);
    buf.set(a); buf.set(b, a.length);
    const h = [...new Uint8Array(await subtle.digest('SHA-256', buf))].map((x) => x.toString(16).padStart(2, '0')).join('');
    if (h !== e.hash) return changed(e, checked);
    prev = e;
    checked++;
  }
  return verified(pack, checked);
}
