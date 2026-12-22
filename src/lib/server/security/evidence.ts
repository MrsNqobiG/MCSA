import { getPool } from '../db';
import { auditEvent } from '../audit';
import { staffRef } from './ref';

/**
 * S6 — evidence for a police report (Amendment 01 §4b; approved 10 Nov). An admin exports the hash-chained audit
 * entries for a time range, with a typed reason (logged: CLAUDE.md §2's justification checkpoint on any export).
 * The file carries each entry exactly as the database chained it (meta and time in the database's own text form, the
 * previous hash and the hash), so tools/verify-evidence.mjs can recompute every link without the app.
 *
 * What it holds: audit EVENTS — never health content, by the audit log's own rule — but they do carry pseudonymous
 * account ids and staff's typed reasons. Handing the file to the police is a disclosure of personal information:
 * the lawful basis, and what to redact first, are the lawyer's (docs/legal/s22-breach-notice-template.md, open).
 * We preserve and report evidence; we never trace or reach into an attacker's systems (Amendment 01 §4c).
 */
const MAX_DAYS = 31;
const MAX_ENTRIES = 50_000;

export type EvidenceEntry = { id: string; chainSeq: number; at: string; actor: string; eventType: string; meta: string; prevHash: string; hash: string };
export type EvidencePack = {
  format: 'mcsa-audit-evidence/v1'; generatedAt: string; generatedBy: string; reason: string;
  range: { from: string; to: string }; count: number; truncated: boolean; notice: string; entries: EvidenceEntry[];
};

export async function exportEvidence(admin: { accountId: string; role: string }, q: { from: Date; to: Date; why: string }): Promise<EvidencePack> {
  if (admin.role !== 'admin') throw new Error('Only an admin may export evidence.');
  const why = (q.why ?? '').trim();
  if (!why) throw new Error('A reason is required to export evidence (logged).');
  if (!(q.from instanceof Date) || !(q.to instanceof Date) || isNaN(+q.from) || isNaN(+q.to) || q.to <= q.from || +q.to - +q.from > MAX_DAYS * 864e5) throw new Error(`The range must be a real span of at most ${MAX_DAYS} days.`);
  const { rows } = await getPool('audit').query(
    `SELECT id::text AS id, chain_seq, audit.chain_at_text(at) AS at_text, actor, event_type, meta::text AS meta_text,
            encode(prev_hash, 'hex') AS prev_hash, encode(hash, 'hex') AS hash
       FROM audit.log
      -- review fix: the range is found by time, then taken as one unbroken stretch of the chain, so an entry whose time
      -- is a little out of order (a long transaction) never leaves a false gap in the middle of the file
      WHERE chain_seq BETWEEN (SELECT min(chain_seq) FROM audit.log WHERE at >= $1 AND at < $2)
                          AND (SELECT max(chain_seq) FROM audit.log WHERE at >= $1 AND at < $2)
      ORDER BY chain_seq LIMIT $3`,
    [q.from, q.to, MAX_ENTRIES + 1]);
  const truncated = rows.length > MAX_ENTRIES;
  const entries = rows.slice(0, MAX_ENTRIES).map((r) => ({
    id: r.id, chainSeq: Number(r.chain_seq), at: r.at_text, actor: r.actor, eventType: r.event_type, meta: r.meta_text, prevHash: r.prev_hash, hash: r.hash
  }));
  await auditEvent(admin.accountId, 'evidence.exported', { entries: entries.length, from: q.from.toISOString(), to: q.to.toISOString(), truncated, reason: why.slice(0, 200), role: admin.role });
  return {
    format: 'mcsa-audit-evidence/v1', generatedAt: new Date().toISOString(), generatedBy: staffRef(admin.accountId), reason: why.slice(0, 200),
    range: { from: q.from.toISOString(), to: q.to.toISOString() }, count: entries.length, truncated,
    notice: 'Audit events only, never health content. Contains pseudonymous account ids and staff\'s typed reasons: a disclosure of personal information if handed on (lawyer decides; see the s22 template). Verify with: node tools/verify-evidence.mjs <this file>.',
    entries
  };
}
