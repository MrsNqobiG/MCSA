/**
 * F283 — closing a request for help that nobody can reach (operator, 6 and 8 Dec): it came without a name, or he deleted his account.
 * An admin does it, by hand, with a typed reason. Never while a professional holds it or once one has recorded contact; only after its alerts
 * have all gone out with no claim, and a wait after the last thing that happened to it (config/crisis-desk.v0.json adminClose, switched off).
 * Limits: with nobody on the backup roster an urgent one never gets its backup round, so it stays open; the page says so. The reason is
 * sealed like every closing note, and there is no page that shows it again yet.
 */
import { randomUUID } from 'node:crypto';
import cfg from '../../../config/crisis-desk.v0.json';
import { getPool } from './db';
import { seal } from './crypto';
import { auditEvent } from './audit';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type NotYet = 'held' | 'contact' | 'alerts' | 'wait';
const went = (steps: string) => `EXISTS (SELECT 1 FROM clinical.alert_outbox o WHERE o.ticket_id = t.id AND o.round = t.alert_round AND o.status = 'sent' AND o.step IN (${steps}))`;
/** why it may not be closed yet; NULL = it may. $1 = the wait in hours */
const WHY = `CASE
  WHEN t.status = 'claimed' THEN 'held'
  WHEN EXISTS (SELECT 1 FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'progress') THEN 'contact'
  WHEN NOT (CASE WHEN t.severity_tier = 1 THEN t.status = 'fallback' AND ${went(`'push', 'sms'`)} AND ${went(`'backup'`)} ELSE t.phones_took_at IS NOT NULL END) THEN 'alerts'
  WHEN GREATEST(t.created_at, t.round_started_at, t.owner_gone_at, t.phones_took_at, (SELECT max(e.at) FROM clinical.ticket_events e WHERE e.ticket_id = t.id),
    (SELECT max(o.sent_at) FROM clinical.alert_outbox o WHERE o.ticket_id = t.id)) > now() - make_interval(hours => $1) THEN 'wait' END`;
const NOBODY = `t.raised_by IS NULL AND t.status <> 'closed'`;

/** Oldest first: when it came, whether he deleted his account, and what stands in the way. Nothing of what he said, and not how urgent it is. */
export async function unreachable(limit = 50): Promise<{ total: number; rows: { id: string; at: Date; gone: boolean; why: NotYet | null }[] }> {
  const { rows } = await getPool('clinical').query(
    `SELECT t.id, t.created_at AS at, t.owner_gone_at IS NOT NULL AS gone, ${WHY} AS why, count(*) OVER ()::int AS total FROM clinical.crisis_tickets t WHERE ${NOBODY} ORDER BY t.created_at, t.id LIMIT $2`, [cfg.adminClose.waitHours, limit]);
  return { total: rows[0]?.total ?? 0, rows: rows.map(({ id, at, gone, why }) => ({ id, at, gone, why })) };
}

export type Closed = { ok: true } | { ok: false; reason: NotYet | 'off' | 'not_found' | 'note_required' | 'too_long' };
export async function closeUnreachable(input: { id: string; adminId: string; reason: string }): Promise<Closed> {
  if (!cfg.adminClose.on) return { ok: false, reason: 'off' };
  const words = input.reason.trim();
  if (!words) return { ok: false, reason: 'note_required' };
  if (words.length > cfg.maxLetters) return { ok: false, reason: 'too_long' };
  if (!UUID.test(input.id)) return { ok: false, reason: 'not_found' };
  const c = await getPool('clinical').connect();
  try {
    await c.query('BEGIN');
    // the lock first, then the rules: a claim that lands now is either seen here, or finds the request closed
    const there = (await c.query(`SELECT 1 FROM clinical.crisis_tickets t WHERE t.id = $1 AND ${NOBODY} FOR UPDATE`, [input.id])).rowCount;
    const r = there ? (await c.query(`SELECT ${WHY} AS why FROM clinical.crisis_tickets t WHERE t.id = $2`, [cfg.adminClose.waitHours, input.id])).rows[0] : null;
    if (!r || r.why) { await c.query('ROLLBACK'); return { ok: false, reason: r?.why ?? 'not_found' }; }
    const noteId = randomUUID();
    await c.query(`INSERT INTO clinical.ticket_notes (id, ticket_id, kind, by_ref, outcome, note_enc) VALUES ($1, $2, 'close', $3, $4, $5)`,
      [noteId, input.id, input.adminId, cfg.adminClose.outcome, seal('ticket.close.content', noteId, words)]);
    await c.query(`UPDATE clinical.crisis_tickets SET status = 'closed', claimed_by = NULL, claimed_at = NULL, lease_until = NULL, phones_again_at = NULL WHERE id = $1`, [input.id]);
    await c.query(`INSERT INTO clinical.ticket_events (ticket_id, kind) VALUES ($1, 'closed')`, [input.id]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(input.adminId, 'ticket.closed_not_reachable', { ticketId: input.id });
  return { ok: true };
}
