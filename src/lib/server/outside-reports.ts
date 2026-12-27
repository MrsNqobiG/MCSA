import type { PoolClient } from 'pg';
import { getPool } from './db';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { decryptRate } from './decrypt-guard';
import { limited } from './ratelimit';
import { activeLockdown } from './security/lockdown';
import { lines, notifyIn } from './notifications';

/**
 * N55 (L980) — "Outside help": facts that a law may ask a person to report. OPERATIONAL store, every word a person typed encrypted.
 * MCSA sends nothing to anybody. It keeps the facts, asks a person to decide, and writes down who did. Nothing here touches the man, his
 * post, or the report it came from, and he is not told. Who must report, by when, what he may be told and how long this is kept: OPEN (lawyer).
 */
export const KINDS = ['child', 'vulnerable', 'sexual', 'child_images'] as const;
export type Kind = (typeof KINDS)[number];
export const FACTS_MOST = 2000, WHY_MOST = 600, BY_MOST = 120;
type Me = { accountId: string; role: string };
type No<R extends string> = { ok: false; reason: R };
const no = <R extends string>(reason: R): No<R> => ({ ok: false, reason });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const op = () => getPool('operational');
/** his role as it is at this moment, not as it was when his page opened */
const staffNow = async (me: Me, on: Pick<PoolClient, 'query'> = op()) => ['moderator', 'admin'].includes(me.role)
  && !!(await on.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role IN ('moderator', 'admin') AND deletion_requested_at IS NULL`, [me.accountId])).rowCount;
const text = (s: string, most: number) => { const t = s.trim(); return t && t.length <= most ? t : null; };

export async function noteOutside(me: Me, input: { kind: string; facts: string; reportId: string | null }): Promise<{ ok: true; id: string } | No<'forbidden' | 'bad_request'>> {
  if (!(await staffNow(me))) return no('forbidden');
  const facts = text(input.facts, FACTS_MOST);
  if (!facts || !(KINDS as readonly string[]).includes(input.kind) || (input.reportId && !UUID.test(input.reportId))) return no('bad_request');
  const c = await op().connect(); let id = '';
  try {
    await c.query('BEGIN');
    const r = await c.query(`INSERT INTO operational.outside_reports (kind, facts_enc, report_id, noted_by) SELECT $1, $2, $3::uuid, $4 WHERE $3::uuid IS NULL OR EXISTS (SELECT 1 FROM operational.reports WHERE id = $3::uuid) RETURNING id`, [input.kind, encryptField(facts), input.reportId, me.accountId]);
    if (!r.rowCount) { await c.query('ROLLBACK'); return no('bad_request'); }
    id = r.rows[0].id;
    const team = (await c.query(`SELECT id FROM operational.accounts WHERE role IN ('moderator', 'admin') AND deletion_requested_at IS NULL AND id <> $1`, [me.accountId])).rows.map((a) => a.id);
    await notifyIn(c, team, 'System', lines.outsideNoted(), null, 'outsideNoted');
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(me.accountId, 'outside.noted', { id }); // never the facts, never what kind
  return { ok: true, id };
}

export interface OutsideLine { id: string; at: string; by: string | null; decision: 'report' | 'no_report' | null; decidedAt: string | null; decidedBy: string | null }
/** Who and when. Neither the facts nor the kind: those are on its own page, behind a reason. */
export async function outsideList(me: Me): Promise<OutsideLine[]> {
  if (!(await staffNow(me))) throw new Error('forbidden');
  return (await op().query(`SELECT o.id, o.noted_at, n.handle AS by, o.decision, o.decided_at, d.handle AS decider FROM operational.outside_reports o LEFT JOIN operational.accounts n ON n.id = o.noted_by LEFT JOIN operational.accounts d ON d.id = o.decided_by
    ORDER BY (o.decision IS NULL) DESC, COALESCE(o.decided_at, o.noted_at) DESC LIMIT 100`)).rows.map((r) => ({ id: r.id, at: r.noted_at.toISOString(), by: r.by, decision: r.decision, decidedAt: r.decided_at?.toISOString() ?? null, decidedBy: r.decider }));
}

export interface Outside extends OutsideLine { kind: Kind; facts: string; why: string | null; who: string | null; reportId: string | null }
export async function openOutside(me: Me, id: string, reason: string): Promise<{ ok: true; one: Outside } | No<'forbidden' | 'bad_request' | 'not_found' | 'too_many' | 'locked'>> {
  if (!(await staffNow(me))) return no('forbidden');
  const why = text(reason, 200); if (!why) return no('bad_request');
  const r = UUID.test(id) && (await op().query(`SELECT o.*, n.handle AS by, d.handle AS decider FROM operational.outside_reports o LEFT JOIN operational.accounts n ON n.id = o.noted_by LEFT JOIN operational.accounts d ON d.id = o.decided_by WHERE o.id = $1`, [id])).rows[0];
  if (!r) return no('not_found');
  if (await activeLockdown()) return no('locked'); // like a registration number: not the road to help, so it waits
  const rate = decryptRate(); if (await limited(`outside:${me.accountId}`, rate.perWindow, rate.windowSeconds * 1000)) return no('too_many');
  await auditEvent(me.accountId, 'outside.decrypt', { id, reason: why }); // written down first: no record, no facts
  const open = (b: Buffer | null) => (b ? decryptField(b) : null);
  return { ok: true, one: { id: r.id, at: r.noted_at.toISOString(), by: r.by, decision: r.decision, decidedAt: r.decided_at?.toISOString() ?? null, decidedBy: r.decider, kind: r.kind, facts: decryptField(r.facts_enc), why: open(r.why_enc), who: open(r.by_enc), reportId: r.report_id } };
}

/** One person decides, once. A yes names the person who reports it, outside this app. */
export async function decideOutside(me: Me, id: string, input: { decision: string; why: string; by: string }): Promise<{ ok: true } | No<'forbidden' | 'bad_request' | 'decided'>> {
  if (!(await staffNow(me))) return no('forbidden');
  const why = text(input.why, WHY_MOST), by = text(input.by, BY_MOST), yes = input.decision === 'report';
  if (!UUID.test(id) || !why || !['report', 'no_report'].includes(input.decision) || (yes && !by)) return no('bad_request');
  const r = await op().query(`UPDATE operational.outside_reports SET decision = $2, why_enc = $3, by_enc = $4, decided_by = $5, decided_at = now() WHERE id = $1 AND decision IS NULL`, [id, input.decision, encryptField(why), yes ? encryptField(by!) : null, me.accountId]);
  if (!r.rowCount) return no('decided');
  await auditEvent(me.accountId, 'outside.decided', { id, decision: input.decision });
  return { ok: true };
}
