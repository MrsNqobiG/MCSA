import cfg from '../../../config/supervision.v0.json';
import { getPool, inOne } from './db';
import { auditEvent } from './audit';
import { careHeldBy, mayBeSupervised, readSupervised, type CareMessage } from './care';
import { beforeDecrypt } from './decrypt-guard';
import { leadsOut } from './experts';
import { lines, notify, notifyIn } from './notifications';

/**
 * F267 (N48) — the one person who supervises the professionals (the operator, 26 Dec: "The clinical lead"). Two admins give the job
 * (approvals.ts), any one admin takes it away. He opens only a conversation its professional flagged himself, one at a time, after
 * writing why; the flag is checked again in the clinical store in the same step as the words are read. While nobody holds the job, nothing opens.
 */
export type Topic = keyof typeof cfg.topics;
type Me = { accountId: string; role: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, op = () => getPool('operational'), cl = () => getPool('clinical');
export const HOW_MOST = 120, WHY_MOST = 200;

export async function whoSupervises(): Promise<{ id: string; handle: string; since: string } | null> {
  const r = (await op().query(`SELECT a.id, a.handle, s.given_at FROM operational.supervisors s JOIN operational.accounts a ON a.id = s.account_id
     WHERE a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL`)).rows[0];
  return r ? { id: r.id, handle: r.handle, since: r.given_at.toISOString() } : null;
}
export const supervises = async (id: string): Promise<boolean> => (await whoSupervises())?.id === id;
const only = async (me: Me) => { if (me.role !== 'expert' || !(await supervises(me.accountId))) throw new Error('forbidden'); };
const tell = (id: string | undefined, line: keyof Pick<typeof lines, 'supervisionFlag' | 'supervisionTime'>) => { if (id) void notify(id, 'System', lines[line](), null, line).catch(() => {}); };

export async function takeSupervision(me: Me, reason: string): Promise<'ok' | 'forbidden' | 'bad_reason' | 'gone'> {
  const why = reason.trim(); if (me.role !== 'admin') return 'forbidden'; if (!why || why.length > 300) return 'bad_reason';
  // L847: the job, his sessions and the lines to those it touches, in one step
  const gone = await inOne(async (c) => {
    const booked = (await c.query('SELECT DISTINCT booked_by FROM operational.supervision_times WHERE booked_by IS NOT NULL AND starts_at > now()')).rows;
    const r = (await c.query(`DELETE FROM operational.supervisors WHERE EXISTS (SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL) RETURNING account_id`, [me.accountId])).rows[0];
    if (!r) return null;
    await c.query('DELETE FROM operational.sessions WHERE account_id = $1', [r.account_id]);
    await notifyIn(c, [r.account_id, ...booked.map((b) => b.booked_by)], 'System', lines.supervisionEnded(), null, 'supervisionEnded'); return r.account_id as string;
  });
  if (!gone) return 'gone';
  await auditEvent(me.accountId, 'supervision.taken_away', { accountId: gone, reason: why.slice(0, 200) });
  return 'ok';
}

/** Only the one who holds the conversation now. Flagging it again changes what he asks for. */
export async function flag(me: Me, ticketId: string, topic: string): Promise<'ok' | 'not_yours' | 'bad_topic'> {
  if (me.role !== 'expert' || !UUID.test(ticketId) || !(await careHeldBy(ticketId, me.accountId))) return 'not_yours';
  if (!Object.hasOwn(cfg.topics, topic)) return 'bad_topic';
  const r = await cl().query(`INSERT INTO clinical.supervision_flags AS f (ticket_id, flagged_by, topic) SELECT t.id, $2, $3 FROM clinical.crisis_tickets t WHERE t.id = $1 AND t.claimed_by = $2 AND t.status = 'claimed'
     ON CONFLICT (ticket_id) DO UPDATE SET topic = EXCLUDED.topic, flagged_by = EXCLUDED.flagged_by, flagged_at = CASE WHEN f.flagged_by = EXCLUDED.flagged_by THEN f.flagged_at ELSE now() END, opened_at = CASE WHEN f.flagged_by = EXCLUDED.flagged_by THEN f.opened_at END`, [ticketId, me.accountId, topic]);
  if (!r.rowCount) return 'not_yours';
  await auditEvent(me.accountId, 'supervision.flagged', { ticketId, topic });
  const lead = await whoSupervises(); if (lead && lead.id !== me.accountId) tell(lead.id, 'supervisionFlag');
  return 'ok';
}
export async function unflag(me: Me, ticketId: string): Promise<boolean> {
  if (!UUID.test(ticketId) || !(await cl().query('DELETE FROM clinical.supervision_flags WHERE ticket_id = $1 AND flagged_by = $2', [ticketId, me.accountId])).rowCount) return false;
  await auditEvent(me.accountId, 'supervision.unflagged', { ticketId }); return true;
}
export interface Flag { ticketId: string; topic: Topic; at: string; openedAt: string | null }
/** `f` is the flag, `t` its ticket: what the clinical lead may open now. The same rule stands in care.ts, where the words are read. */
const row = (r: { ticket_id: string; topic: Topic; flagged_at: Date; opened_at: Date | null }): Flag => ({ ticketId: r.ticket_id, topic: r.topic, at: r.flagged_at.toISOString(), openedAt: r.opened_at?.toISOString() ?? null });
export async function myFlags(me: Me): Promise<Flag[]> {
  return (await cl().query('SELECT f.* FROM clinical.supervision_flags f JOIN clinical.crisis_tickets t ON t.id = f.ticket_id WHERE f.flagged_by = $1 AND t.claimed_by = $1 ORDER BY f.flagged_at DESC LIMIT 50', [me.accountId])).rows.map(row);
}
/** For the clinical lead: which are open to him, whose professional it is, and nothing about the man. */
export async function flagged(me: Me): Promise<(Flag & { pro: string })[]> {
  await only(me);
  const rows = (await cl().query(`SELECT f.* FROM clinical.supervision_flags f JOIN clinical.crisis_tickets t ON t.id = f.ticket_id WHERE ${mayBeSupervised('$1')} ORDER BY f.flagged_at LIMIT 50`, [me.accountId])).rows;
  const who = new Map((await op().query('SELECT id, handle FROM operational.accounts WHERE id = ANY($1)', [rows.map((r) => r.flagged_by)])).rows.map((r) => [r.id, r.handle as string]));
  return rows.map((r) => ({ ...row(r), pro: who.get(r.flagged_by) ?? 'A professional' }));
}
export type Opened = { ok: true; messages: CareMessage[] } | { ok: false; reason: 'reason_required' | 'not_open' | 'held' | 'lockdown' | 'paused' | 'try_later' };
/** One reading. Asked about first, so a refused one is never logged as a reading; asked again after the guard, in the same query as the words. */
export async function readFlagged(me: Me, ticketId: string, reason: string): Promise<Opened> {
  const why = reason.trim().slice(0, WHY_MOST); if (!why) return { ok: false, reason: 'reason_required' };
  const may = async () => me.role === 'expert' && UUID.test(ticketId) && (await supervises(me.accountId));
  if (!(await may()) || !(await cl().query(`SELECT 1 FROM clinical.supervision_flags f JOIN clinical.crisis_tickets t ON t.id = f.ticket_id WHERE f.ticket_id = $2 AND ${mayBeSupervised('$1')}`, [me.accountId, ticketId])).rowCount) return { ok: false, reason: 'not_open' };
  const d = await beforeDecrypt(me, { kind: 'supervision', subject: ticketId, reason: why });
  if (!d.ok) return { ok: false, reason: d.held ? 'held' : d.lockdown ? 'lockdown' : d.paused ? 'paused' : 'try_later' };
  const messages = (await may()) ? await readSupervised(ticketId, me.accountId) : null;
  return messages ? { ok: true, messages } : { ok: false, reason: 'not_open' };
}

export interface Time { id: string; at: string; minutes: number; how: string; free: boolean; mine: boolean; by: string | null }
/** The clinical lead sees all of his; a professional sees the free ones and his own, never who has the others. */
export async function times(me: Me): Promise<Time[]> {
  const lead = await supervises(me.accountId);
  return (await op().query(`SELECT s.*, a.handle FROM operational.supervision_times s LEFT JOIN operational.accounts a ON a.id = s.booked_by WHERE s.starts_at > now() AND ($2 OR s.booked_by IS NULL OR s.booked_by = $1) ORDER BY s.starts_at LIMIT 60`, [me.accountId, lead])).rows
    .map((r) => ({ id: r.id, at: r.starts_at.toISOString(), minutes: r.minutes, how: r.how, free: !r.booked_by, mine: r.booked_by === me.accountId, by: lead ? r.handle : null }));
}
export async function offerTime(me: Me, at: Date, minutes: number, how: string): Promise<'ok' | 'forbidden' | 'past' | 'number' | 'twice'> {
  if (me.role !== 'expert' || !(await supervises(me.accountId))) return 'forbidden'; if (at.getTime() <= Date.now()) return 'past'; if (leadsOut(how)) return 'number';
  const r = await op().query('INSERT INTO operational.supervision_times (supervisor_id, starts_at, minutes, how) SELECT account_id, $2, $3, $4 FROM operational.supervisors WHERE account_id = $1 ON CONFLICT DO NOTHING RETURNING id', [me.accountId, at, minutes, how.trim().slice(0, HOW_MOST)]);
  if (!r.rowCount) return 'twice'; await auditEvent(me.accountId, 'supervision.time_offered', { time: r.rows[0].id }); return 'ok';
}
export async function book(me: Me, id: string): Promise<boolean> {
  if (me.role !== 'expert' || !UUID.test(id)) return false;
  const r = (await op().query('UPDATE operational.supervision_times SET booked_by = $2, booked_at = now() WHERE id = $1 AND booked_by IS NULL AND supervisor_id <> $2 AND starts_at > now() RETURNING supervisor_id', [id, me.accountId])).rows[0];
  if (!r) return false; await auditEvent(me.accountId, 'supervision.booked', { time: id }); tell(r.supervisor_id, 'supervisionTime'); return true;
}
/** The one who booked it frees it for somebody else; the clinical lead takes the time away. The other one is told. */
export async function letGo(me: Me, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const his = (await op().query('UPDATE operational.supervision_times SET booked_by = NULL, booked_at = NULL WHERE id = $1 AND booked_by = $2 AND starts_at > now() RETURNING supervisor_id AS other', [id, me.accountId])).rows[0];
  const gone = his ?? (await op().query('DELETE FROM operational.supervision_times WHERE id = $1 AND supervisor_id = $2 RETURNING booked_by AS other', [id, me.accountId])).rows[0];
  if (!gone) return false; await auditEvent(me.accountId, 'supervision.time_let_go', { time: id }); tell(gone.other, 'supervisionTime'); return true;
}

/** His own choice, with no reason asked. The clinical lead sees that he asked, and nothing else. */
export async function askSupport(me: Me, want: boolean): Promise<void> {
  if (me.role !== 'expert') throw new Error('forbidden');
  if (want) { if ((await op().query('INSERT INTO operational.supervision_support (account_id) VALUES ($1) ON CONFLICT DO NOTHING', [me.accountId])).rowCount) tell((await whoSupervises())?.id, 'supervisionTime'); }
  else await op().query('DELETE FROM operational.supervision_support WHERE account_id = $1', [me.accountId]);
}
export const supportAsked = async (id: string): Promise<boolean> => !!(await op().query('SELECT 1 FROM operational.supervision_support WHERE account_id = $1', [id])).rowCount;
export async function supportList(me: Me): Promise<{ id: string; handle: string; at: string }[]> {
  await only(me);
  return (await op().query('SELECT a.id, a.handle, s.asked_at FROM operational.supervision_support s JOIN operational.accounts a ON a.id = s.account_id WHERE a.id <> $1 AND a.deletion_requested_at IS NULL ORDER BY s.asked_at LIMIT 100', [me.accountId])).rows.map((r) => ({ id: r.id, handle: r.handle, at: r.asked_at.toISOString() }));
}
export async function supportDone(me: Me, id: string): Promise<boolean> { await only(me); return UUID.test(id) && !!(await op().query('DELETE FROM operational.supervision_support WHERE account_id = $1', [id])).rowCount; }

/** s24: his flags go with his account. Everything else here goes by itself. */
export const forgetFlags = async (id: string): Promise<void> => { await cl().query('DELETE FROM clinical.supervision_flags f USING clinical.crisis_tickets t WHERE t.id = f.ticket_id AND $1 IN (f.flagged_by, t.raised_by)', [id]); };
/** s23: his own part in it */
export async function supervisionExport(id: string) {
  const [lead, booked, support, flags] = await Promise.all([
    op().query('SELECT given_at FROM operational.supervisors WHERE account_id = $1', [id]), op().query('SELECT starts_at, minutes, how, supervisor_id = $1 AS offered_by_you, booked_by = $1 AS booked_by_you FROM operational.supervision_times WHERE $1 IN (supervisor_id, booked_by) ORDER BY starts_at', [id]),
    op().query('SELECT asked_at FROM operational.supervision_support WHERE account_id = $1', [id]), cl().query('SELECT topic, flagged_at, opened_at FROM clinical.supervision_flags WHERE flagged_by = $1 ORDER BY flagged_at', [id])]);
  return { youSuperviseSince: lead.rows[0]?.given_at ?? null, supervisionTimes: booked.rows, youAskedForSupport: support.rows[0]?.asked_at ?? null, conversationsYouFlagged: flags.rows };
}
/** The conversations he holds now, newest first, and which of them he flagged. No words and nothing about the man. */
export async function held(me: Me): Promise<{ ticketId: string; since: string; flag: Flag | null }[]> {
  const rows = (await cl().query(`SELECT id, claimed_at FROM clinical.crisis_tickets WHERE claimed_by = $1 AND status = 'claimed' ORDER BY claimed_at DESC LIMIT 20`, [me.accountId])).rows, his = new Map((await myFlags(me)).map((f) => [f.ticketId, f]));
  const has = await Promise.all(rows.map((r) => careHeldBy(r.id, me.accountId)));
  return rows.filter((_, i) => has[i]).map((r) => ({ ticketId: r.id, since: r.claimed_at.toISOString(), flag: his.get(r.id) ?? null }));
}
