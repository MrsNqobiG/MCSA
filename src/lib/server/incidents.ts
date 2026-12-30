import { getPool } from './db';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { lines, notify } from './notifications';

/**
 * N63 (F237) — the incident record. Admins only. What went wrong, who leads and who mends, each step with its time, whether men's data may
 * be touched, and the guard that now stops it (no guard, no closing: CLAUDE.md §6). No man's words and no names of men go in; the page says so.
 */
export const TITLE = 120, WORDS = 600;
type Me = { accountId: string; role: string };
export type Kind = 'opened' | 'note' | 'lead' | 'ops' | 'data_maybe' | 'data_no' | 'closed' | 'reopened' | 'breach_facts' | 'breach_yes' | 'breach_no' | 'regulator_told' | 'men_told' | 'breach_delay';
export type Touched = 'unknown' | 'maybe' | 'no';
export type Out = 'ok' | 'gone' | 'bad_words' | 'bad_time' | 'no_such' | 'say_data' | 'decide' | 'tell' | 'same';
export interface Incident { id: string; title: string; started: string; opened: string; by: string | null; lead: string | null; ops: string | null; data: Touched; closed: string | null; guard: string | null }
export interface Step { id: string; at: string; by: string | null; kind: Kind; words: string | null }
const admin = (me: Me) => { if (me.role !== 'admin') throw new Error('forbidden'); };
const text = (s: string, most: number) => { const t = s.replace(/\r\n/g, '\n').trim(); return t && t.length <= most ? t : null; };
const read = (b: Buffer | null): string | null => { if (!b) return null; try { return decryptField(b); } catch { return 'These words can not be read.'; } };
// F460: while it is open, only somebody who is an admin now leads or mends it; a closed one keeps who did
const STILL = (a: 'l' | 'o') => `(i.closed_at IS NOT NULL OR (${a}.role = 'admin' AND ${a}.deletion_requested_at IS NULL))`;
const COLS = `i.*, b.handle AS by, l.handle AS lead, o.handle AS ops FROM operational.incidents i LEFT JOIN operational.accounts b ON b.id = i.opened_by LEFT JOIN operational.accounts l ON l.id = i.lead_id AND ${STILL('l')} LEFT JOIN operational.accounts o ON o.id = i.ops_id AND ${STILL('o')}`;
const row = (r: Record<string, any>): Incident => ({ id: r.id, title: read(r.title_enc)!, started: r.started_at.toISOString(), opened: r.opened_at.toISOString(), by: r.by, lead: r.lead, ops: r.ops, data: r.personal_data, closed: r.closed_at?.toISOString() ?? null, guard: read(r.guard_enc) });

export const incidentsOpen = async (): Promise<number> => (await getPool('operational').query('SELECT count(*)::int AS n FROM operational.incidents WHERE closed_at IS NULL')).rows[0].n;
export const INCIDENTS_PAGE = 50;
/** open ones first */
export async function incidents(me: Me, most = INCIDENTS_PAGE): Promise<Incident[]> { admin(me); return (await getPool('operational').query(`SELECT ${COLS} ORDER BY i.closed_at IS NOT NULL, i.opened_at DESC, i.id LIMIT $1`, [most])).rows.map(row); }
export async function incident(me: Me, id: string): Promise<{ it: Incident; steps: Step[] } | null> {
  admin(me); const op = getPool('operational'), r = (await op.query(`SELECT ${COLS} WHERE i.id = $1`, [id])).rows[0]; if (!r) return null;
  const s = (await op.query('SELECT s.id, s.at, s.kind, s.words_enc, a.handle AS by FROM operational.incident_steps s LEFT JOIN operational.accounts a ON a.id = s.by_id WHERE s.incident_id = $1 ORDER BY s.id', [id])).rows;
  return { it: row(r), steps: s.map((x) => ({ id: x.id, at: x.at.toISOString(), by: x.by, kind: x.kind, words: read(x.words_enc) })) };
}
export async function admins(): Promise<string[]> { return (await getPool('operational').query(`SELECT handle FROM operational.accounts WHERE role = 'admin' AND deletion_requested_at IS NULL ORDER BY lower(handle)`)).rows.map((r) => r.handle); }

const tellOthers = async (but: string): Promise<void> => { for (const a of (await getPool('operational').query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND id <> $1 AND deletion_requested_at IS NULL`, [but])).rows) void notify(a.id, 'System', lines.incidentOpened(), null, 'incidentOpened').catch(() => {}); };
/** `started`: when it went wrong, as far as we know. It can't be later than now. The other admins are told, without the words. */
export async function openIncident(me: Me, title: string, started: Date): Promise<{ ok: true; id: string } | { ok: false; reason: 'bad_words' | 'bad_time' }> {
  admin(me); const t = text(title, TITLE); if (!t) return { ok: false, reason: 'bad_words' };
  if (Number.isNaN(started.getTime()) || started.getTime() > Date.now() || started.getTime() < Date.now() - 366 * 86_400_000) return { ok: false, reason: 'bad_time' };
  const id = (await getPool('operational').query(`WITH i AS (INSERT INTO operational.incidents (title_enc, started_at, opened_by, lead_id) VALUES ($1, $2, $3, $3) RETURNING id), s AS (INSERT INTO operational.incident_steps (incident_id, by_id, kind) SELECT id, $3, 'opened' FROM i) SELECT id FROM i`, [encryptField(t), started, me.accountId])).rows[0].id as string;
  await auditEvent(me.accountId, 'incident.opened', { incident: id });
  await tellOthers(me.accountId);
  return { ok: true, id };
}

/** Men's data may be touched: somebody must decide if it was a breach; if it was, the Regulator is told, and the men are told or it says why not (N64, breach.ts). */
const unfinished = (r: { decision: string | null; regulator_at: Date | null; men_at: Date | null; delay_enc: Buffer | null }): Out | null => (!r.decision ? 'decide' : r.decision === 'breach' && (!r.regulator_at || (!r.men_at && !r.delay_enc)) ? 'tell' : null);
/** One change and its step together, on an incident that is still open (or closed, for `reopened`). */
async function change(me: Me, id: string, kind: Kind, words: string | null, set: string, values: unknown[] = []): Promise<Out> {
  admin(me); const c = await getPool('operational').connect();
  try {
    await c.query('BEGIN');
    const r = (await c.query(`SELECT i.personal_data, b.decision, b.regulator_at, b.men_at, b.delay_enc FROM operational.incidents i LEFT JOIN operational.breach_files b ON b.incident_id = i.id WHERE i.id = $1 AND i.closed_at IS ${kind === 'reopened' ? 'NOT NULL' : 'NULL'} FOR UPDATE OF i`, [id])).rows[0];
    const no: Out | null = !r ? 'gone' : kind === 'closed' && r.personal_data === 'unknown' ? 'say_data' : kind === 'closed' && r.personal_data === 'maybe' ? unfinished(r) : kind === 'data_no' && r.decision === 'breach' ? 'tell' : (kind === 'data_no' && r.personal_data === 'no') || (kind === 'data_maybe' && r.personal_data === 'maybe') ? 'same' : null;
    if (no) { await c.query('ROLLBACK'); return no; }
    if (set) await c.query(`UPDATE operational.incidents SET ${set} WHERE id = $1`, [id, ...values]);
    await c.query('INSERT INTO operational.incident_steps (incident_id, by_id, kind, words_enc) VALUES ($1, $2, $3, $4)', [id, me.accountId, kind, words ? encryptField(words) : null]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(me.accountId, kind === 'closed' ? 'incident.closed' : 'incident.step', { incident: id, kind }); return 'ok'; // never the words
}
export async function addNote(me: Me, id: string, words: string): Promise<Out> { const t = text(words, WORDS); return t ? change(me, id, 'note', t, '') : 'bad_words'; }
/** who speaks for it (`lead`), and who mends it (`ops`) */
export async function giveRole(me: Me, id: string, role: 'lead' | 'ops', handle: string): Promise<Out> {
  admin(me); const who = (await getPool('operational').query(`SELECT id, handle FROM operational.accounts WHERE lower(handle) = lower($1) AND role = 'admin' AND deletion_requested_at IS NULL`, [handle])).rows[0];
  if (!who) return 'no_such';
  const r = await change(me, id, role, who.handle, role === 'lead' ? 'lead_id = $2' : 'ops_id = $2', [who.id]);
  if (r === 'ok' && who.id !== me.accountId) void notify(who.id, 'System', lines.incidentYours(), id, 'incidentYours').catch(() => {}); // F481
  return r;
}
/** A person decides; the app never does. */
export const sayData = (me: Me, id: string, maybe: boolean): Promise<Out> => change(me, id, maybe ? 'data_maybe' : 'data_no', null, 'personal_data = $2', [maybe ? 'maybe' : 'no']);
export async function closeIncident(me: Me, id: string, guard: string): Promise<Out> { const t = text(guard, WORDS); return t ? change(me, id, 'closed', t, 'closed_at = now(), guard_enc = $2', [encryptField(t)]) : 'bad_words'; }
export async function reopenIncident(me: Me, id: string, why: string): Promise<Out> { const t = text(why, WORDS); if (!t) return 'bad_words'; const r = await change(me, id, 'reopened', t, 'closed_at = NULL'); if (r === 'ok') await tellOthers(me.accountId); return r; }
/** his data copy: what he wrote himself, and when he led or mended */
export const incidentExport = async (me: string) => (await getPool('operational').query('SELECT s.at, s.kind, s.words_enc FROM operational.incident_steps s WHERE s.by_id = $1 ORDER BY s.id', [me])).rows.map((r) => ({ at: r.at, kind: r.kind, words: read(r.words_enc) }));
